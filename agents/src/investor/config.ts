import { type Guardrails, env } from "@agent-investor/shared";

const TUSDC = 1_000_000;

function positive(name: string): number {
  const value = Number(env(name));
  if (!(value > 0)) throw new Error(`${name} must be a positive number`);
  return value;
}

export const guardrails: Guardrails = {
  maxPerDeal: Math.round(positive("MAX_PER_DEAL") * TUSDC),
  maxBalanceShare: 0.2,
  approvalThreshold: Math.round(positive("APPROVAL_THRESHOLD") * TUSDC),
};

export const offerTtlMs = positive("OFFER_TTL_MINUTES") * 60_000;

// Most the investor will pay for one audit, whatever the auditor asks.
export const MAX_AUDIT_PRICE = 50_000;

// Tranche 1 is paid on signing; tranche 2 only once revenue grows by the milestone.
export const TRANCHE_SHARES = [0.4, 0.6];
export const milestoneGrowth = positive("MILESTONE_GROWTH_PCT") / 100;
export const stopDrop = positive("STOP_DROP_PCT") / 100;
