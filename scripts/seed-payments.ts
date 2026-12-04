import { PrivateKey, TransferTransaction } from "@hiero-ledger/sdk";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import {
  type KeyPair,
  WORKERS,
  type WorkerName,
  clientFor,
  env,
  network,
  periodMs,
  periodOf,
  readAccounts,
} from "@agent-investor/shared";

const MAX_PAYMENT = "100000"; // 0.1 tUSDC per call (6 decimals)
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
};

type Plan = {
  worker: WorkerName;
  payers: KeyPair[];
  callsPerPeriod: [number, number, number];
  fundedByWorker: boolean;
};

type Result = { ok: number; failed: number; revenue: number; payers: Set<string> };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const randomDelay = () => sleep(MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS));

function payingClient(payer: KeyPair): x402HTTPClient {
  const signer = createClientHederaSigner(payer.id, PrivateKey.fromStringECDSA(payer.key), { network });
  return new x402HTTPClient(
    new x402Client()
      .register("hedera:*", new ExactHederaScheme(signer))
      .setSpendControls({
        allowedAssets: [{ network, asset: env("USDC_TOKEN_ID"), maxAmountPerPayment: MAX_PAYMENT }],
      }),
  );
}

async function paidPost(payer: KeyPair, url: string, body: object): Promise<string> {
  const request = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  const unpaid = await fetch(url, request);
  if (unpaid.status !== 402) throw new Error(`Expected 402 from ${url}, got ${unpaid.status}`);

  const client = payingClient(payer);
  const required = client.getPaymentRequiredResponse((name) => unpaid.headers.get(name), await unpaid.json());
  const payment = await client.createPaymentPayload(required);
  const paid = await fetch(url, {
    ...request,
    headers: { ...request.headers, ...client.encodePaymentSignatureHeader(payment) },
  });
  if (!paid.ok) throw new Error(`Paid call to ${url} failed: ${paid.status} ${await paid.text()}`);
  return client.getPaymentSettleResponse((name) => paid.headers.get(name)).transaction;
}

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

async function fundFromWorker(worker: KeyPair, payers: KeyPair[], amount: number): Promise<void> {
  const client = clientFor(worker);
  const tokenId = env("USDC_TOKEN_ID");
  for (const payer of payers) {
    const response = await new TransferTransaction()
      .addTokenTransfer(tokenId, worker.id, -amount)
      .addTokenTransfer(tokenId, payer.id, amount)
      .execute(client);
    await response.getReceipt(client);
  }
  client.close();
}

async function call(plan: Plan, i: number, result: Result): Promise<void> {
  const spec = WORKERS[plan.worker];
  const url = `http://localhost:${spec.port}${spec.path}`;
  const inputs = INPUTS[plan.worker];
  const payer = plan.payers[i % plan.payers.length]!;
  try {
    await oneAtATime(payer, async () => {
      await waitForCallSlot();
      return paidPost(payer, url, { [spec.input]: inputs[i % inputs.length] });
    });
    result.ok++;
    result.revenue += spec.price;
    result.payers.add(payer.id);
  } catch (error) {
    result.failed++;
    console.error(`  ${plan.worker} call ${i + 1} failed: ${(error as Error).message}`);
  }
}

async function runPeriod(plan: Plan, period: number, firstCall: number, result: Result): Promise<void> {
  const end = firstCall + (plan.callsPerPeriod[period] ?? 0);
  for (let start = firstCall; start < end; start += CALLS_IN_FLIGHT) {
    const batch = Array.from({ length: Math.min(CALLS_IN_FLIGHT, end - start) }, (_, k) => start + k);
    await Promise.all(batch.map((i) => call(plan, i, result)));
    await randomDelay();
  }
}

const accounts = readAccounts();
const plans: Plan[] = [
  { worker: "researchbot", payers: accounts.payers.slice(0, 12), callsPerPeriod: [8, 13, 19], fundedByWorker: false },
  { worker: "signalbot", payers: accounts.payers.slice(0, 8), callsPerPeriod: [8, 8, 9], fundedByWorker: false },
  { worker: "rentdata", payers: accounts.payers.slice(13, 15), callsPerPeriod: [12, 14, 14], fundedByWorker: true },
];
const results = new Map(plans.map((plan) => [plan.worker, { ok: 0, failed: 0, revenue: 0, payers: new Set<string>() }]));

for (const plan of plans.filter((p) => p.fundedByWorker)) {
  const spec = WORKERS[plan.worker];
  const totalCalls = plan.callsPerPeriod.reduce((sum, n) => sum + n, 0);
  const perPayer = Math.ceil((totalCalls * spec.price) / plan.payers.length);
  await fundFromWorker(accounts[spec.account], plan.payers, perPayer);
  console.log(`${plan.worker} funded its ${plan.payers.length} payers with ${perPayer / 1e6} tUSDC each`);
}

const firstPeriod = periodOf(Date.now()) + 1;
for (let p = 0; p < 3; p++) {
  const period = firstPeriod + p;
  const waitMs = period * periodMs - Date.now();
  if (waitMs > 0) {
    console.log(`Waiting ${Math.round(waitMs / 1000)}s for period ${period}...`);
    await sleep(waitMs);
  }
  console.log(`Period ${period}: running calls`);
  await Promise.all(
    plans.map((plan) => {
      const firstCall = plan.callsPerPeriod.slice(0, p).reduce((sum, n) => sum + n, 0);
      return runPeriod(plan, p, firstCall, results.get(plan.worker)!);
    }),
  );
  if (periodOf(Date.now()) !== period) console.warn(`  Period ${period} calls ran past the period boundary`);
}

console.log("\nSummary");
for (const [worker, r] of results) {
  console.log(
    `  ${worker.padEnd(12)} ${r.ok} paid, ${r.failed} failed, ${r.revenue / 1e6} tUSDC revenue, ${r.payers.size} payers`,
  );
}
