import { z } from "zod";

export const LedgerEntry = z.object({
  type: z.enum(["revenue", "cost"]),
  amount: z.number().int().positive(),
  token: z.string(),
  counterparty: z.string(),
  txId: z.string(),
  ts: z.string(),
  period: z.number().int(),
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
  payers: z.array(KeyPair),
});
export type Accounts = z.infer<typeof Accounts>;

export const Topics = z.object({
  ledgers: z.object({ workerA: z.string(), workerB: z.string(), workerC: z.string() }),
  decisions: z.string(),
  ratings: z.string(),
});
export type Topics = z.infer<typeof Topics>;
