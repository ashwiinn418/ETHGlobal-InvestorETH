import { DecisionMessage, Rating, clientFor, hashscanTx, postMessage, readAccounts, readTopics } from "@agent-investor/shared";

const client = clientFor(readAccounts().investor);
const topics = readTopics();

type Draft<T> = T extends unknown ? Omit<T, "ts"> : never;

// Posts are awaited one by one, so the topic shows the steps in the order they happened.
export async function logDecision(draft: Draft<DecisionMessage>): Promise<void> {
  const message = DecisionMessage.parse({ ...draft, ts: new Date().toISOString() });
  const txId = await postMessage(client, topics.decisions, message);
  console.log(`  ${message.type.padEnd(16)} ${message.ensName}  ${hashscanTx(txId)}`);
}

export async function logRating(draft: Omit<Rating, "ts">): Promise<void> {
  const rating = Rating.parse({ ...draft, ts: new Date().toISOString() });
  const txId = await postMessage(client, topics.ratings, rating);
  console.log(`  ${"RATING".padEnd(16)} ${rating.ensName}  ${hashscanTx(txId)}`);
}
