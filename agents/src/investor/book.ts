import { type Deal, type DecisionMessage, dealsFrom } from "@agent-investor/shared";
import { readDecisions } from "./log.ts";

export async function readDeals(): Promise<{ deals: Deal[]; messages: DecisionMessage[] }> {
  const messages = await readDecisions();
  return { deals: dealsFrom(messages), messages };
}

// Deal steps run one at a time: the monitor and a worker's "ready" call must not release the same tranche twice.
let queue: Promise<unknown> = Promise.resolve();
export function serially<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}
