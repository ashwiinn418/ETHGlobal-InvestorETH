import { type KeyPair, WORKERS, type WorkerName, paidPost, periodMs, periodOf } from "@agent-investor/shared";

// Simulated customers paying the workers over x402.
const MAX_PAYMENT = 100_000; // 0.1 tUSDC per call (6 decimals)
const MIN_DELAY_MS = 500;
const MAX_DELAY_MS = 2500;
const CALLS_IN_FLIGHT = 3; // per worker, so each period's calls fit inside DEMO_PERIOD_MINUTES
const MAX_CALLS_PER_MINUTE = 12; // across all workers, under the LLM free tier's 15 requests/minute

const INPUTS: Record<WorkerName, string[]> = {
  researchbot: [
    "Hedera Consensus Service gives applications a fair, timestamped ordering of messages without running their own blockchain.",
    "Stablecoins settle in seconds and are increasingly used for machine-to-machine payments between software agents.",
    "Revenue-based financing lets a business borrow against future sales instead of giving up equity.",
    "Mumbai's suburban rail network carries more than seven million passengers every day.",
  ],
  signalbot: [
    "Central bank holds rates steady, signals cuts later this year",
    "Chipmaker misses revenue estimates as demand for PCs slows",
    "Oil prices flat as traders await inventory data",
    "Major exchange reports record trading volume for the quarter",
  ],
  rentdata: ["Andheri West", "Bandra West", "Powai", "Lower Parel", "Thane West"],
  translatebot: [
    "The meeting has moved to Thursday afternoon.",
    "Please confirm the delivery address before we ship the order.",
    "Our office is closed on public holidays.",
    "The invoice is attached; payment is due within 30 days.",
  ],
  tagbot: [
    "Hedera Consensus Service gives applications a fair, timestamped ordering of messages without running their own blockchain.",
    "Monsoon rains delayed the harvest across Maharashtra, pushing up vegetable prices in city markets.",
    "The new metro line cuts the commute from Thane to the airport to under an hour.",
    "Small businesses are adopting UPI payments faster than card terminals.",
  ],
};

export type Result = { ok: number; failed: number; revenue: number; payers: Set<string> };
export const newResult = (): Result => ({ ok: 0, failed: 0, revenue: 0, payers: new Set() });

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const randomDelay = () => sleep(MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS));

let nextCallAt = 0;

async function waitForCallSlot(): Promise<void> {
  const now = Date.now();
  const at = Math.max(now, nextCallAt);
  nextCallAt = at + 60_000 / MAX_CALLS_PER_MINUTE;
  await sleep(at - now);
}

const payerQueues = new Map<string, Promise<unknown>>();

// A real buyer finishes one payment before starting the next, so payments per payer run one at a time.
function oneAtATime<T>(payer: KeyPair, task: () => Promise<T>): Promise<T> {
  const run = (payerQueues.get(payer.id) ?? Promise.resolve()).then(task, task);
  payerQueues.set(payer.id, run.catch(() => undefined));
  return run;
}

async function call(worker: WorkerName, payers: KeyPair[], i: number, result: Result): Promise<void> {
  const spec = WORKERS[worker];
  const url = `http://localhost:${spec.port}${spec.path}`;
  const inputs = INPUTS[worker];
  const payer = payers[i % payers.length]!;
  try {
    await oneAtATime(payer, async () => {
      await waitForCallSlot();
      return paidPost(payer, url, { [spec.input]: inputs[i % inputs.length] }, MAX_PAYMENT);
    });
    result.ok++;
    result.revenue += spec.price;
    result.payers.add(payer.id);
  } catch (error) {
    result.failed++;
    console.error(`  ${worker} call ${i + 1} failed: ${(error as Error).message}`);
  }
}

// Calls number firstCall .. firstCall + count - 1, rotating through the payers.
export async function runCalls(worker: WorkerName, payers: KeyPair[], firstCall: number, count: number, result: Result): Promise<void> {
  const end = firstCall + count;
  for (let start = firstCall; start < end; start += CALLS_IN_FLIGHT) {
    const batch = Array.from({ length: Math.min(CALLS_IN_FLIGHT, end - start) }, (_, k) => start + k);
    await Promise.all(batch.map((i) => call(worker, payers, i, result)));
    await randomDelay();
  }
}

export async function waitForPeriod(period: number): Promise<void> {
  const waitMs = period * periodMs - Date.now();
  if (waitMs > 0) {
    console.log(`Waiting ${Math.round(waitMs / 1000)}s for period ${period}...`);
    await sleep(waitMs);
  }
  console.log(`Period ${period}: running calls`);
}

export function checkPeriod(period: number): void {
  if (periodOf(Date.now()) !== period) console.warn(`  Period ${period} calls ran past the period boundary`);
}

export function printSummary(results: Map<WorkerName, Result>): void {
  console.log("\nSummary");
  for (const [worker, r] of results) {
    console.log(`  ${worker.padEnd(12)} ${r.ok} paid, ${r.failed} failed, ${r.revenue / 1e6} tUSDC revenue, ${r.payers.size} payers`);
  }
}
