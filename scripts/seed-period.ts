import { periodOf, readAccounts } from "@agent-investor/shared";
import { checkPeriod, newResult, printSummary, runCalls, waitForPeriod } from "./customers.ts";

// One more period of customer payments after the deals: researchbot grows past its last period (19 calls),
// signalbot drops well below its last period (9 calls). The investor's monitor judges the period once it ends.
const PERIOD_PLAN = { researchbot: 25, signalbot: 4 } as const;

const payers = readAccounts().payers;
const plan = [
  { worker: "researchbot", payers: payers.slice(0, 12), calls: PERIOD_PLAN.researchbot },
  { worker: "signalbot", payers: payers.slice(0, 8), calls: PERIOD_PLAN.signalbot },
] as const;
const results = new Map(plan.map((p) => [p.worker, newResult()]));

const period = periodOf(Date.now()) + 1;
await waitForPeriod(period);
await Promise.all(plan.map((p) => runCalls(p.worker, [...p.payers], 0, p.calls, results.get(p.worker)!)));
checkPeriod(period);
printSummary(results);
