import { DecisionMessage, Rating, clientFor, hashscanTx, postMessage, readAccounts, readTopic, readTopics } from "@agent-investor/shared";

const client = clientFor(readAccounts().investor);
const topics = readTopics();

type Draft<T> = T extends unknown ? Omit<T, "ts"> : never;

// Messages this process posted, so its own recent steps count before the mirror node has them.
const posted: DecisionMessage[] = [];
const key = (m: DecisionMessage) => `${m.type}|${m.ensName}|${m.ts}`;

// Posts are awaited one by one, so the topic shows the steps in the order they happened.
export async function logDecision(draft: Draft<DecisionMessage>): Promise<void> {
  const message = DecisionMessage.parse({ ...draft, ts: new Date().toISOString() });
  const txId = await postMessage(client, topics.decisions, message);
  posted.push(message);
  console.log(`  ${message.type.padEnd(17)} ${message.ensName}  ${hashscanTx(txId)}`);
}

export async function logRating(draft: Omit<Rating, "ts">): Promise<void> {
  const rating = Rating.parse({ ...draft, ts: new Date().toISOString() });
  const txId = await postMessage(client, topics.ratings, rating);
  console.log(`  ${"RATING".padEnd(17)} ${rating.ensName}  ${hashscanTx(txId)}`);
}

// The decisions topic as the source of truth, including this process's posts the mirror has not caught up on.
export async function readDecisions(): Promise<DecisionMessage[]> {
  const onTopic = (await readTopic(topics.decisions)).flatMap((m) => {
    const message = DecisionMessage.safeParse(m.payload);
    return message.success ? [message.data] : [];
  });
  const seen = new Set(onTopic.map(key));
  return [...onTopic, ...posted.filter((m) => !seen.has(key(m)))];
}
