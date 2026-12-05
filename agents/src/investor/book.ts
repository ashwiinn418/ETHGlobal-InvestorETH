import type { DecisionMessage } from "@agent-investor/shared";
import { readDecisions } from "./log.ts";

export type Deal = {
  offerId: string;
  ensName: string;
  tier: "A" | "B";
  amount: number;
  sharePct: number;
  cap: number;
  capAmount: number;
  contractId: string;
  openedAt: number;
  tranches: number[]; // amounts released so far, in order
  pendingApproval: boolean;
  approved: boolean;
  stopped: boolean;
  closed: boolean;
  totalRepaid: number;
};

// Rebuilds every deal from the decisions topic, so the investor's state is what anyone can read on chain.
export function dealsFrom(messages: DecisionMessage[]): Deal[] {
  const deals = new Map<string, Deal>();
  for (const m of messages) {
    if (m.type === "DEAL_OPENED") {
      deals.set(m.offerId, {
        offerId: m.offerId,
        ensName: m.ensName,
        tier: m.tier,
        amount: m.amount,
        sharePct: m.sharePct,
        cap: m.cap,
        capAmount: m.capAmount,
        contractId: m.contractId,
        openedAt: Date.parse(m.ts),
        tranches: [],
        pendingApproval: false,
        approved: false,
        stopped: false,
        closed: false,
        totalRepaid: 0,
      });
      continue;
    }
    const deal = "offerId" in m && m.offerId ? deals.get(m.offerId) : undefined;
    if (!deal) continue;
    if (m.type === "TRANCHE_RELEASED") deal.tranches.push(m.amount);
    if (m.type === "PENDING_APPROVAL") deal.pendingApproval = true;
    if (m.type === "APPROVED") deal.approved = true;
    if (m.type === "FUNDING_STOPPED") deal.stopped = true;
    if (m.type === "REPAYMENT") deal.totalRepaid = m.totalRepaid;
    if (m.type === "DEAL_CLOSED") deal.closed = true;
  }
  return [...deals.values()];
}

export async function readDeals(): Promise<{ deals: Deal[]; messages: DecisionMessage[] }> {
  const messages = await readDecisions();
  return { deals: dealsFrom(messages), messages };
}

export function latestScore(messages: DecisionMessage[], ensName: string): number | undefined {
  type Scored = Extract<DecisionMessage, { type: "SCORED" }>;
  return messages.findLast((m): m is Scored => m.type === "SCORED" && m.ensName === ensName)?.score;
}

// Deal steps run one at a time: the monitor and a worker's "ready" call must not release the same tranche twice.
let queue: Promise<unknown> = Promise.resolve();
export function serially<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}
