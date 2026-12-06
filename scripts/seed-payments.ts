import { TransferTransaction } from "@hiero-ledger/sdk";
import { type KeyPair, WORKERS, type WorkerName, clientFor, env, periodOf, readAccounts } from "@agent-investor/shared";
import { checkPeriod, newResult, printSummary, runCalls, waitForPeriod } from "./customers.ts";

type Plan = {
  worker: WorkerName;
  payers: KeyPair[];
  callsPerPeriod: [number, number, number];
  fundedByWorker: boolean;
};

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

// Usage: pnpm seed-payments [worker ...]. With no names, seeds the three original workers.
const accounts = readAccounts();
const ALL_PLANS: Plan[] = [
  { worker: "researchbot", payers: accounts.payers.slice(0, 12), callsPerPeriod: [8, 13, 19], fundedByWorker: false },
  { worker: "signalbot", payers: accounts.payers.slice(0, 8), callsPerPeriod: [8, 8, 9], fundedByWorker: false },
  { worker: "rentdata", payers: accounts.payers.slice(13, 15), callsPerPeriod: [12, 14, 14], fundedByWorker: true },
  // Enough revenue for a tier A deal above APPROVAL_THRESHOLD.
  { worker: "translatebot", payers: accounts.payers.slice(0, 10), callsPerPeriod: [12, 16, 22], fundedByWorker: false },
  { worker: "tagbot", payers: accounts.payers.slice(2, 12), callsPerPeriod: [12, 16, 22], fundedByWorker: false },
];
const names = process.argv.slice(2);
const unknown = names.filter((n) => !ALL_PLANS.some((p) => p.worker === n));
if (unknown.length) throw new Error(`No seeding plan for ${unknown.join(", ")}`);
const plans = names.length
  ? ALL_PLANS.filter((p) => names.includes(p.worker))
  : ALL_PLANS.filter((p) => ["researchbot", "signalbot", "rentdata"].includes(p.worker));
const results = new Map(plans.map((plan) => [plan.worker, newResult()]));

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
  await waitForPeriod(period);
  await Promise.all(
    plans.map((plan) => {
      const firstCall = plan.callsPerPeriod.slice(0, p).reduce((sum, n) => sum + n, 0);
      return runCalls(plan.worker, plan.payers, firstCall, plan.callsPerPeriod[p] ?? 0, results.get(plan.worker)!);
    }),
  );
  checkPeriod(period);
}

printSummary(results);
