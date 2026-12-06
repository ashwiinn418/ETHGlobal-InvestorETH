import { z } from "zod";

export const LedgerEntry = z.object({
  type: z.enum(["revenue", "cost"]),
  amount: z.number().int().positive(),
  token: z.string(),
  counterparty: z.string(),
  txId: z.string(),
  ts: z.string(),
  period: z.number().int(),
  // Set on costs the compute vendor covered from an investor's prepaid credit; txId is then the tranche transfer.
  paidBy: z.literal("investor credit").optional(),
});
export type LedgerEntry = z.infer<typeof LedgerEntry>;

const KeyPair = z.object({ id: z.string(), key: z.string() });

export const Accounts = z.object({
  investor: KeyPair,
  auditor: KeyPair,
  computeVendor: KeyPair,
  workerA: KeyPair,
  workerB: KeyPair,
  workerC: KeyPair,
  workerD: KeyPair,
  workerE: KeyPair,
  payers: z.array(KeyPair),
});
export type Accounts = z.infer<typeof Accounts>;

export const Topics = z.object({
  ledgers: z.object({
    workerA: z.string(),
    workerB: z.string(),
    workerC: z.string(),
    workerD: z.string(),
    workerE: z.string(),
    auditor: z.string(),
  }),
  decisions: z.string(),
  ratings: z.string(),
});
export type Topics = z.infer<typeof Topics>;

export const AuditReport = z.object({
  ensName: z.string(),
  hederaAccount: z.string(),
  ledgerTopic: z.string(),
  revenueEntries: z.number().int(),
  ledgerMatchesChain: z.boolean(),
  uniquePayers: z.number().int(),
  top2Share: z.number(),
  circularFunding: z.array(z.string()),
  newWalletShare: z.number(),
  flags: z.array(z.string()),
});
export type AuditReport = z.infer<typeof AuditReport>;

const Base = { ensName: z.string(), ts: z.string() };
const Terms = { amount: z.number().int(), sharePct: z.number(), cap: z.number() };
const Deal = { ...Base, offerId: z.string() };
const Signed = { amount: z.number().int(), reason: z.string(), signer: z.string(), signature: z.string() };

// Messages the investor posts to its decisions topic, one per negotiation step.
export const DecisionMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("PITCH_RECEIVED"), ...Base, requestedAmount: z.number().int() }),
  z.object({ type: z.literal("AUDIT_PAID"), ...Base, auditor: z.string(), price: z.number().int(), txId: z.string() }),
  z.object({
    type: z.literal("SCORED"),
    ...Base,
    score: z.number(),
    tier: z.enum(["A", "B", "REJECT"]),
    hardReject: z.array(z.string()),
    revenue: z.number().int(),
    cost: z.number().int(),
    margin: z.number(),
    growth: z.number(),
    periods: z.number().int(),
  }),
  z.object({
    type: z.literal("DECISION"),
    ...Base,
    by: z.enum(["rules", "llm"]),
    decision: z.enum(["fund", "reject"]),
    ...Terms,
    clamped: z.array(z.string()),
    reason: z.string(),
  }),
  z.object({ type: z.literal("OFFER"), ...Base, offerId: z.string(), round: z.number().int(), ...Terms, expiresAt: z.string() }),
  z.object({ type: z.literal("COUNTER"), ...Base, offerId: z.string(), amount: z.number().int(), sharePct: z.number() }),
  z.object({ type: z.literal("ACCEPTED"), ...Base, offerId: z.string(), ...Terms, signer: z.string(), signature: z.string() }),
  z.object({ type: z.literal("REJECTED"), ...Base, by: z.enum(["investor", "worker"]), offerId: z.string().optional(), reason: z.string() }),
  z.object({
    type: z.literal("PENDING_APPROVAL"),
    ...Base,
    offerId: z.string().optional(),
    amount: z.number().int(),
    threshold: z.number().int(),
    reason: z.string(),
  }),
  // A human's decision on a held deal, signed by the address in the investor's ENS approver record (approval.ts).
  z.object({ type: z.literal("APPROVED"), ...Deal, ...Signed }),
  z.object({ type: z.literal("APPROVAL_REJECTED"), ...Deal, ...Signed }),
  z.object({
    type: z.literal("DEAL_OPENED"),
    ...Deal,
    tier: z.enum(["A", "B"]),
    ...Terms,
    capAmount: z.number().int(),
    contractId: z.string(),
    txId: z.string(),
  }),
  z.object({
    type: z.literal("TRANCHE_RELEASED"),
    ...Deal,
    tranche: z.number().int(),
    of: z.number().int(),
    amount: z.number().int(),
    to: z.string(),
    txId: z.string(),
    reason: z.string(),
  }),
  z.object({
    type: z.literal("REPAYMENT"),
    ...Deal,
    contractId: z.string(),
    investorAmount: z.number().int(),
    workerAmount: z.number().int(),
    totalRepaid: z.number().int(),
    txId: z.string(),
  }),
  z.object({ type: z.literal("FUNDING_STOPPED"), ...Deal, reason: z.string() }),
  z.object({ type: z.literal("DEFAULT_SUSPECTED"), ...Deal, expected: z.string(), found: z.string(), reason: z.string() }),
  z.object({ type: z.literal("DEAL_CLOSED"), ...Deal, totalRepaid: z.number().int(), capAmount: z.number().int() }),
]);
export type DecisionMessage = z.infer<typeof DecisionMessage>;

export const Rating = z.object({
  ensName: z.string(),
  score: z.number(),
  tier: z.enum(["A", "B", "REJECT"]),
  flags: z.array(z.string()),
  ts: z.string(),
});
export type Rating = z.infer<typeof Rating>;
