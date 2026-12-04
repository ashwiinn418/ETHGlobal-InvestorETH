export type WorkerName = "researchbot" | "signalbot" | "rentdata";

export type WorkerSpec = {
  account: "workerA" | "workerB" | "workerC";
  port: number;
  path: string;
  input: string;
  price: number;
  cost: number;
};

// Amounts are tUSDC base units (6 decimals).
export const WORKERS: Record<WorkerName, WorkerSpec> = {
  researchbot: { account: "workerA", port: 4021, path: "/summary", input: "text", price: 50_000, cost: 10_000 },
  signalbot: { account: "workerB", port: 4022, path: "/signal", input: "headline", price: 20_000, cost: 15_000 },
  rentdata: { account: "workerC", port: 4023, path: "/rent", input: "area", price: 50_000, cost: 10_000 },
};
