export type WorkerName = "researchbot" | "signalbot" | "rentdata" | "translatebot" | "tagbot";

// The worker owner's limits when it pitches the investor. `haggle`: counter once for the full ask.
export type OwnerLimits = { requestedAmount: number; minAmount: number; maxSharePct: number; haggle: boolean };

export type WorkerSpec = {
  account: "workerA" | "workerB" | "workerC" | "workerD" | "workerE";
  port: number;
  path: string;
  input: string;
  price: number;
  cost: number;
  pitch: OwnerLimits;
};

// Amounts are tUSDC base units (6 decimals).
export const WORKERS: Record<WorkerName, WorkerSpec> = {
  researchbot: {
    account: "workerA",
    port: 4021,
    path: "/summary",
    input: "text",
    price: 50_000,
    cost: 10_000,
    pitch: { requestedAmount: 2_000_000, minAmount: 500_000, maxSharePct: 15, haggle: true },
  },
  signalbot: {
    account: "workerB",
    port: 4022,
    path: "/signal",
    input: "headline",
    price: 20_000,
    cost: 15_000,
    pitch: { requestedAmount: 500_000, minAmount: 50_000, maxSharePct: 20, haggle: false },
  },
  rentdata: {
    account: "workerC",
    port: 4023,
    path: "/rent",
    input: "area",
    price: 50_000,
    cost: 10_000,
    pitch: { requestedAmount: 3_000_000, minAmount: 1, maxSharePct: 100, haggle: false },
  },
  // Pricier services whose revenue supports deals above APPROVAL_THRESHOLD, so they wait for a human.
  translatebot: {
    account: "workerD",
    port: 4024,
    path: "/translate",
    input: "text",
    price: 100_000,
    cost: 10_000,
    pitch: { requestedAmount: 4_000_000, minAmount: 1_000_000, maxSharePct: 20, haggle: true },
  },
  tagbot: {
    account: "workerE",
    port: 4025,
    path: "/tags",
    input: "text",
    price: 100_000,
    cost: 10_000,
    pitch: { requestedAmount: 4_000_000, minAmount: 1_000_000, maxSharePct: 20, haggle: true },
  },
};

export const AUDITOR = { port: 4030, path: "/audit", price: 20_000 };
export const INVESTOR = { port: 4031 };
