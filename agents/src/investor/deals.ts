import { randomUUID } from "node:crypto";
import { verifyMessage } from "viem";
import {
  AuditReport,
  type InvestorReply,
  LedgerEntry,
  type Limits,
  MAX_ROUNDS,
  Offer,
  type Pitch,
  TIERS,
  type Tier,
  type WorkerReply,
  agentTextKeys,
  ensRootName,
  env,
  getTokenBalance,
  hardRejectReasons,
  ledgerMetrics,
  offerHash,
  paidPost,
  periodOf,
  readAccounts,
  readTopic,
  resolveAgent,
  resolveText,
  score,
  setRating,
  termLimits,
  tierFor,
} from "@agent-investor/shared";
import { readDeals, serially } from "./book.ts";
import { MAX_AUDIT_PRICE, guardrails, offerTtlMs } from "./config.ts";
import { decide } from "./decide.ts";
import { openDeal, releaseTranche } from "./fund.ts";
import { logDecision, logRating } from "./log.ts";

type Terms = { amount: number; sharePct: number; cap: number };

const investor = readAccounts().investor;
const openOffers = new Map<string, { offer: Offer; limits: Limits; tier: "A" | "B" }>();

async function reject(ensName: string, reason: string, offerId?: string): Promise<InvestorReply> {
  await logDecision({ type: "REJECTED", ensName, by: "investor", offerId, reason });
  return { status: "REJECTED", reason };
}

async function rate(ensName: string, points: number, tier: Tier, flags: string[]): Promise<void> {
  await logRating({ ensName, score: points, tier, flags });
  await setRating(ensName, `${tier} ${points}/100`);
}

// Offers above APPROVAL_THRESHOLD are still made; the guardrail holds the money, before any transfer.
async function makeOffer(ensName: string, round: number, terms: Terms, limits: Limits, tier: "A" | "B"): Promise<InvestorReply> {
  const offer = Offer.parse({
    offerId: randomUUID(),
    ensName,
    round,
    ...terms,
    expiresAt: new Date(Date.now() + offerTtlMs).toISOString(),
  });
  openOffers.set(offer.offerId, { offer, limits, tier });
  await logDecision({ type: "OFFER", ...offer });
  return { status: "OFFER", offer };
}

async function paidAudit(ensName: string): Promise<AuditReport> {
  const auditor = await resolveAgent(`auditor.${ensRootName()}`);
  if (!auditor.x402Endpoint) throw new Error(`${auditor.name} has no x402 endpoint record`);
  const { body, amount, txId } = await paidPost(investor, auditor.x402Endpoint, { ensName }, MAX_AUDIT_PRICE);
  await logDecision({ type: "AUDIT_PAID", ensName, auditor: auditor.name, price: amount, txId });
  return AuditReport.parse(body);
}

export async function handlePitch(pitch: Pitch): Promise<InvestorReply> {
  const agent = await resolveAgent(pitch.ensName);
  const ensName = agent.name;
  if (!agent.hederaLedger) throw new Error(`${ensName} has no ledger topic record`);
  await logDecision({ type: "PITCH_RECEIVED", ensName, requestedAmount: pitch.requestedAmount });

  // One deal per agent until it is repaid or a human rejects it: a second split would take over the first's payTo.
  const open = (await readDeals()).deals.find((d) => d.ensName === ensName && !d.closed && !d.declined);
  if (open) return reject(ensName, `${ensName} already has an open deal (${open.offerId}, split ${open.contractId}) until it is repaid`);

  const audit = await paidAudit(ensName);
  const entries = (await readTopic(agent.hederaLedger)).flatMap((m) => {
    const entry = LedgerEntry.safeParse(m.payload);
    return entry.success ? [entry.data] : [];
  });
  const metrics = ledgerMetrics(entries, periodOf(Date.now()));
  const hardReject = hardRejectReasons(metrics, audit);
  const { score: points } = score(metrics, audit);
  const tier = tierFor(points, hardReject);
  await logDecision({
    type: "SCORED",
    ensName,
    score: points,
    tier,
    hardReject,
    revenue: metrics.revenue,
    cost: metrics.cost,
    margin: metrics.margin,
    growth: metrics.growth,
    periods: metrics.periods.length,
  });
  await rate(ensName, points, tier, audit.flags);

  const none = { amount: 0, sharePct: 0, cap: 0, clamped: [] };
  if (tier === "REJECT") {
    const reason = hardReject.length ? hardReject.join("; ") : `Score ${points} is below ${TIERS.B.minScore}`;
    await logDecision({ type: "DECISION", ensName, by: "rules", decision: "reject", ...none, reason });
    return reject(ensName, reason);
  }

  const balance = await getTokenBalance(investor.id, env("USDC_TOKEN_ID"));
  const limits = termLimits(tier, metrics, guardrails, pitch.requestedAmount, balance);
  const terms = await decide({ tier, score: points, requestedAmount: pitch.requestedAmount, metrics, audit, limits });
  await logDecision({ type: "DECISION", ensName, by: "llm", ...terms });
  if (terms.decision === "reject") return reject(ensName, terms.reason);
  return makeOffer(ensName, 1, terms, limits, tier);
}

// Returns null for an offer that is unknown or already answered.
export async function handleReply(reply: WorkerReply): Promise<InvestorReply | null> {
  const open = openOffers.get(reply.offerId);
  if (!open) return null;
  openOffers.delete(reply.offerId);
  const { offer, limits, tier } = open;
  const { ensName, offerId } = offer;

  if (Date.parse(offer.expiresAt) < Date.now()) return reject(ensName, "Offer expired", offerId);

  switch (reply.action) {
    case "REJECT":
      await logDecision({ type: "REJECTED", ensName, by: "worker", offerId, reason: reply.reason });
      return { status: "REJECTED", reason: reply.reason };

    case "COUNTER": {
      await logDecision({ type: "COUNTER", ensName, offerId, amount: reply.amount, sharePct: reply.sharePct });
      if (offer.round >= MAX_ROUNDS) return reject(ensName, `No counter allowed after round ${MAX_ROUNDS}`, offerId);
      const terms = {
        amount: Math.min(reply.amount, limits.maxAmount),
        sharePct: Math.min(limits.shareMax, Math.max(limits.shareMin, reply.sharePct)),
        cap: offer.cap,
      };
      return makeOffer(ensName, offer.round + 1, terms, limits, tier);
    }

    case "ACCEPT": {
      const signer = (await resolveAgent(ensName)).address;
      const signature = reply.signature as `0x${string}`;
      const valid = signer !== null && (await verifyMessage({ address: signer, message: { raw: offerHash(offer) }, signature }));
      if (!valid) return reject(ensName, `Signature does not match the address in ${ensName}'s ENS record`, offerId);
      const { amount, sharePct, cap } = offer;
      await logDecision({ type: "ACCEPTED", ensName, offerId, amount, sharePct, cap, signer, signature });
      const splitContract = await serially(() => openDeal(offer, tier));
      return { status: "ACCEPTED", offer, splitContract };
    }
  }
}

// The worker says its payTo now points at the split contract; tranche 1 goes out once ENS confirms it.
export function handleReady(offerId: string): Promise<InvestorReply | null> {
  return serially(async () => {
    const { deals, messages } = await readDeals();
    const deal = deals.find((d) => d.offerId === offerId);
    if (!deal || deal.tranches.length || deal.stopped) return null;
    const payTo = await resolveText(deal.ensName, agentTextKeys().payTo);
    if (payTo !== deal.contractId) {
      return { status: "REJECTED", reason: `${deal.ensName}'s payTo record is "${payTo}", not ${deal.contractId}` };
    }
    return releaseTranche(deal, messages, "Deal signed and revenue now flows to the split contract");
  });
}
