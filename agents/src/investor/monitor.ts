import {
  type Deal,
  type DecisionMessage,
  LedgerEntry,
  agentTextKeys,
  clientFor,
  distribute,
  env,
  getTokenBalance,
  periodOf,
  readAccounts,
  readTopic,
  resolveAgent,
  resolveText,
  setFundingStatus,
  TRANCHE_SHARES,
} from "@agent-investor/shared";
import { readDeals, serially } from "./book.ts";
import { milestoneGrowth, stopDrop } from "./config.ts";
import { releaseTranche, stopFunding } from "./fund.ts";
import { logDecision } from "./log.ts";

const client = clientFor(readAccounts().investor);
const tokenId = env("USDC_TOKEN_ID");
const pct = (x: number) => `${Math.round(x * 100)}%`;

// Revenue of the worker's latest complete period with sales since the deal opened, against its previous
// period with sales. Periods without any sales are skipped: demo periods are minutes, not days.
async function revenueChange(deal: Deal): Promise<{ period: number; revenue: number; previous: number; change: number } | null> {
  const worker = await resolveAgent(deal.ensName);
  if (!worker.hederaLedger) throw new Error(`${deal.ensName} has no ledger topic record`);
  const current = periodOf(Date.now());
  const revenue = new Map<number, number>();
  for (const m of await readTopic(worker.hederaLedger)) {
    const entry = LedgerEntry.safeParse(m.payload);
    if (entry.success && entry.data.type === "revenue" && entry.data.period < current) {
      revenue.set(entry.data.period, (revenue.get(entry.data.period) ?? 0) + entry.data.amount);
    }
  }
  const periods = [...revenue.keys()].sort((a, b) => a - b);
  const [before, latest] = periods.slice(-2);
  if (latest === undefined || before === undefined || latest < periodOf(deal.openedAt)) return null;
  const previous = revenue.get(before) ?? 0;
  const now = revenue.get(latest) ?? 0;
  return { period: latest, revenue: now, previous, change: previous > 0 ? now / previous - 1 : 0 };
}

async function checkDeal(deal: Deal, messages: DecisionMessage[]): Promise<void> {
  const { ensName, offerId, contractId } = deal;

  if ((await getTokenBalance(contractId, tokenId)) > 0) {
    const d = await distribute(client, contractId);
    await logDecision({ type: "REPAYMENT", ensName, offerId, contractId, ...d });
    deal.totalRepaid = d.totalRepaid;
  }
  if (deal.totalRepaid >= deal.capAmount) {
    await logDecision({ type: "DEAL_CLOSED", ensName, offerId, totalRepaid: deal.totalRepaid, capAmount: deal.capAmount });
    await setFundingStatus(ensName, `repaid ${deal.cap}x`);
    return;
  }
  if (deal.stopped) return;

  const payTo = (await resolveText(ensName, agentTextKeys().payTo)) ?? "";
  if (!deal.tranches.length) {
    if (payTo === contractId) await releaseTranche(deal, messages, "Deal signed and revenue now flows to the split contract");
    return;
  }
  if (payTo !== contractId) {
    const reason = `${ensName}'s payTo record is "${payTo}", not its split contract ${contractId}`;
    await logDecision({ type: "DEFAULT_SUSPECTED", ensName, offerId, expected: contractId, found: payTo, reason });
    await stopFunding(deal, messages, reason, "default suspected");
    return;
  }
  if (deal.tranches.length >= TRANCHE_SHARES.length) return;

  const perf = await revenueChange(deal);
  if (!perf) return;
  const summary = `revenue ${perf.revenue / 1e6} tUSDC in period ${perf.period} vs ${perf.previous / 1e6} before (${perf.change >= 0 ? "+" : ""}${pct(perf.change)})`;
  if (perf.change <= -stopDrop) {
    await stopFunding(deal, messages, `Stop rule: ${summary}, a drop of ${pct(stopDrop)} or more`, "funding stopped");
  } else if (perf.change >= milestoneGrowth) {
    await releaseTranche(deal, messages, `Milestone: ${summary}, growth of ${pct(milestoneGrowth)} or more`);
  }
}

export function monitorOnce(): Promise<void> {
  return serially(async () => {
    const { deals, messages } = await readDeals();
    for (const deal of deals.filter((d) => !d.closed && !d.declined)) {
      try {
        await checkDeal(deal, messages);
      } catch (error) {
        console.error(`monitor: ${deal.ensName} (${deal.offerId}): ${(error as Error).message}`);
      }
    }
  });
}
