import type { AuditReport, LedgerEntry } from "./types.ts";

export const RULES = { minPayers: 5, maxTop2Share: 0.5, minPeriods: 2, maxHistoryPeriods: 100 };

export const TIERS = {
  A: { minScore: 75, revenuePeriods: 2, shareMin: 10, shareMax: 15, cap: 1.3 },
  B: { minScore: 50, revenuePeriods: 1, shareMin: 15, shareMax: 20, cap: 1.5 },
} as const;

// Tranche 1 is paid on signing; tranche 2 only once revenue grows by the milestone.
export const TRANCHE_SHARES = [0.4, 0.6];
export type Tier = keyof typeof TIERS | "REJECT";

const REASON_MAX_CHARS = 280;

export type PeriodTotals = { period: number; revenue: number; cost: number };

export type Metrics = {
  periods: PeriodTotals[];
  revenue: number;
  cost: number;
  margin: number;
  growth: number;
  avgRevenue: number;
};

export type Guardrails = { maxPerDeal: number; maxBalanceShare: number; approvalThreshold: number };
export type Limits = { maxAmount: number; shareMin: number; shareMax: number; maxCap: number };

export type Proposal = { decision: "fund" | "reject"; amount: number; sharePct: number; cap: number; reason: string };
export type Terms = Proposal & { clamped: string[] };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const round2 = (x: number) => Math.round(x * 100) / 100;
const pct = (x: number) => `${Math.round(x * 100)}%`;

// Only complete periods count; the current one is still filling up. Periods with no ledger activity are skipped,
// as the monitor does: demo periods last minutes and agents trade in bursts, so a gap is not a slump.
export function ledgerMetrics(entries: LedgerEntry[], currentPeriod: number): Metrics {
  const byPeriod = new Map<number, PeriodTotals>();
  for (const e of entries.filter((entry) => entry.period < currentPeriod)) {
    const totals = byPeriod.get(e.period) ?? { period: e.period, revenue: 0, cost: 0 };
    totals[e.type === "revenue" ? "revenue" : "cost"] += e.amount;
    byPeriod.set(e.period, totals);
  }
  const periods = [...byPeriod.values()].sort((a, b) => a.period - b.period).slice(-RULES.maxHistoryPeriods);
  if (!periods.length) return { periods: [], revenue: 0, cost: 0, margin: 0, growth: 0, avgRevenue: 0 };

  const revenue = periods.reduce((sum, p) => sum + p.revenue, 0);
  const cost = periods.reduce((sum, p) => sum + p.cost, 0);
  const [previous, latest] = periods.slice(-2);
  let growth = 0;
  if (previous && latest) {
    if (previous.revenue > 0) growth = latest.revenue / previous.revenue - 1;
    else if (latest.revenue > 0) growth = 1;
  }
  return {
    periods,
    revenue,
    cost,
    margin: revenue > 0 ? (revenue - cost) / revenue : 0,
    growth,
    avgRevenue: revenue / periods.length,
  };
}

export function hardRejectReasons(metrics: Metrics, audit: AuditReport): string[] {
  const reasons: string[] = [];
  if (!audit.ledgerMatchesChain) reasons.push("Ledger does not match on-chain tUSDC transfers");
  if (audit.circularFunding.length) {
    reasons.push(
      `Circular money: ${audit.circularFunding.length} payer(s) were funded by the agent's own account (${audit.circularFunding.join(", ")})`,
    );
  }
  if (audit.uniquePayers < RULES.minPayers) reasons.push(`Only ${audit.uniquePayers} unique payers (minimum ${RULES.minPayers})`);
  if (audit.top2Share > RULES.maxTop2Share) {
    reasons.push(`Top 2 payers bring ${pct(audit.top2Share)} of revenue (maximum ${pct(RULES.maxTop2Share)})`);
  }
  if (metrics.margin <= 0) reasons.push(`Total margin is ${pct(metrics.margin)} (must be positive)`);
  if (metrics.periods.length < RULES.minPeriods) {
    reasons.push(`Only ${metrics.periods.length} period(s) of history (minimum ${RULES.minPeriods})`);
  }
  return reasons;
}

// Weights: margin 30, payer diversity 30, growth 25, consistency 15.
export function score(metrics: Metrics, audit: AuditReport) {
  const parts = {
    margin: 30 * clamp01(metrics.margin / 0.5),
    diversity: 15 * clamp01(audit.uniquePayers / 10) + 15 * clamp01(1 - audit.top2Share / RULES.maxTop2Share),
    growth: 25 * clamp01((metrics.growth + 0.25) / 0.75),
    consistency: metrics.periods.length
      ? (15 * metrics.periods.filter((p) => p.revenue > p.cost).length) / metrics.periods.length
      : 0,
  };
  const total = Math.round(parts.margin + parts.diversity + parts.growth + parts.consistency);
  return { score: total, parts };
}

export function tierFor(points: number, hardReject: string[]): Tier {
  if (hardReject.length) return "REJECT";
  if (points >= TIERS.A.minScore) return "A";
  if (points >= TIERS.B.minScore) return "B";
  return "REJECT";
}

export function termLimits(
  tier: keyof typeof TIERS,
  metrics: Metrics,
  guardrails: Guardrails,
  requestedAmount: number,
  investorBalance: number,
): Limits {
  const t = TIERS[tier];
  return {
    maxAmount: Math.floor(
      Math.min(
        metrics.avgRevenue * t.revenuePeriods,
        guardrails.maxPerDeal,
        investorBalance * guardrails.maxBalanceShare,
        requestedAmount,
      ),
    ),
    shareMin: t.shareMin,
    shareMax: t.shareMax,
    maxCap: t.cap,
  };
}

// The LLM proposes; this decides what is actually offered. Out-of-range numbers are clamped, nonsense is rejected.
export function validateTerms(proposal: Proposal, limits: Limits): Terms {
  const reason = proposal.reason.slice(0, REASON_MAX_CHARS);
  const reject = (why: string): Terms => ({ decision: "reject", amount: 0, sharePct: 0, cap: 0, reason: why, clamped: [] });

  if (proposal.decision === "reject") return reject(reason);
  if (limits.maxAmount <= 0) return reject("No room to invest under the tier limits and guardrails");
  for (const field of ["amount", "sharePct", "cap"] as const) {
    if (!Number.isFinite(proposal[field]) || proposal[field] <= 0) return reject(`LLM proposed an invalid ${field}`);
  }

  const clamped: string[] = [];
  const fit = (field: string, value: number, min: number, max: number) => {
    const fitted = Math.min(max, Math.max(min, value));
    if (fitted !== value) clamped.push(`${field} ${value} -> ${fitted}`);
    return fitted;
  };
  return {
    decision: "fund",
    amount: fit("amount", Math.round(proposal.amount), 1, limits.maxAmount),
    sharePct: fit("sharePct", round2(proposal.sharePct), limits.shareMin, limits.shareMax),
    cap: fit("cap", round2(proposal.cap), 1, limits.maxCap),
    reason,
    clamped,
  };
}
