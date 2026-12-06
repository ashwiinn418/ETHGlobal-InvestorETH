import { TransferTransaction } from "@hiero-ledger/sdk";
import {
  type Deal,
  type DecisionMessage,
  type InvestorReply,
  type Offer,
  clientFor,
  deploySplit,
  env,
  getTokenBalance,
  latestScore,
  readAccounts,
  resolveAgent,
  setFundingStatus,
  setRating,
  TRANCHE_SHARES,
} from "@agent-investor/shared";
import { verifiedApproval } from "./approver.ts";
import { guardrails } from "./config.ts";
import { logDecision } from "./log.ts";

const accounts = readAccounts();
const investor = accounts.investor;
const client = clientFor(investor);
const tokenId = env("USDC_TOKEN_ID");
const tusdc = (units: number) => `${units / 1_000_000} tUSDC`;

const fundedStatus = (deal: Deal, tranche: number) =>
  `funded · tier ${deal.tier} · ${deal.sharePct}% · cap ${deal.cap}x · tranche ${tranche}/${TRANCHE_SHARES.length}`;

// Step 1 of a deal: a revenue-split contract for exactly the signed terms.
export async function openDeal(offer: Offer, tier: "A" | "B"): Promise<string> {
  const worker = await resolveAgent(offer.ensName);
  if (!worker.hederaAccount) throw new Error(`${offer.ensName} has no Hedera account record`);
  const capAmount = Math.round(offer.amount * offer.cap);
  const split = await deploySplit(client, {
    tokenId,
    investorId: investor.id,
    workerId: worker.hederaAccount,
    shareBps: Math.round(offer.sharePct * 100),
    capAmount,
  });
  const { offerId, ensName, amount, sharePct, cap } = offer;
  await logDecision({ type: "DEAL_OPENED", ensName, offerId, tier, amount, sharePct, cap, capAmount, contractId: split.contractId, txId: split.txId });
  return split.contractId;
}

export async function stopFunding(deal: Deal, messages: DecisionMessage[], reason: string, flag: string): Promise<InvestorReply> {
  await logDecision({ type: "FUNDING_STOPPED", ensName: deal.ensName, offerId: deal.offerId, reason });
  await setFundingStatus(deal.ensName, "stopped");
  await setRating(deal.ensName, `${deal.tier} ${latestScore(messages, deal.ensName) ?? "?"}/100 · ${flag}`);
  return { status: "REJECTED", reason };
}

// Pays the next tranche to the compute vendor as prepaid credit for the worker. Guardrails are checked here,
// right before the transfer, whatever the LLM or the negotiation decided earlier.
export async function releaseTranche(deal: Deal, messages: DecisionMessage[], reason: string): Promise<InvestorReply> {
  const tranche = deal.tranches.length + 1;
  const isLast = tranche === TRANCHE_SHARES.length;
  const amount = isLast
    ? deal.amount - deal.tranches.reduce((sum, a) => sum + a, 0)
    : Math.round(deal.amount * (TRANCHE_SHARES[tranche - 1] ?? 0));

  if (deal.amount > guardrails.maxPerDeal) {
    return stopFunding(deal, messages, `Deal of ${tusdc(deal.amount)} is above MAX_PER_DEAL ${tusdc(guardrails.maxPerDeal)}`, "guardrail");
  }
  if (deal.amount > guardrails.approvalThreshold && !(await verifiedApproval(deal, messages))) {
    const why = `${tusdc(deal.amount)} is above the ${tusdc(guardrails.approvalThreshold)} approval threshold; the approver in investor's ENS record must sign approve ${deal.offerId}`;
    if (!deal.pendingApproval) {
      await logDecision({ type: "PENDING_APPROVAL", ensName: deal.ensName, offerId: deal.offerId, amount: deal.amount, threshold: guardrails.approvalThreshold, reason: why });
      await setFundingStatus(deal.ensName, "pending approval");
    }
    return { status: "PENDING_APPROVAL", reason: why };
  }
  const exposure = messages
    .filter((m) => m.type === "TRANCHE_RELEASED" && m.ensName === deal.ensName)
    .reduce((sum, m) => sum + (m.type === "TRANCHE_RELEASED" ? m.amount : 0), 0);
  const balance = await getTokenBalance(investor.id, tokenId);
  if (exposure + amount > balance * guardrails.maxBalanceShare) {
    const why = `${tusdc(exposure + amount)} to ${deal.ensName} would exceed ${guardrails.maxBalanceShare * 100}% of the investor's ${tusdc(balance)}`;
    return stopFunding(deal, messages, why, "guardrail");
  }

  const vendor = accounts.computeVendor.id;
  const response = await new TransferTransaction()
    .addTokenTransfer(tokenId, investor.id, -amount)
    .addTokenTransfer(tokenId, vendor, amount)
    .setTransactionMemo(`prepaid compute credit for ${deal.ensName}, tranche ${tranche}/${TRANCHE_SHARES.length}`)
    .execute(client);
  await response.getReceipt(client);
  const txId = response.transactionId.toString();
  await logDecision({
    type: "TRANCHE_RELEASED",
    ensName: deal.ensName,
    offerId: deal.offerId,
    tranche,
    of: TRANCHE_SHARES.length,
    amount,
    to: vendor,
    txId,
    reason,
  });
  await setFundingStatus(deal.ensName, fundedStatus(deal, tranche));
  return { status: "FUNDED", offerId: deal.offerId, tranche, txId };
}
