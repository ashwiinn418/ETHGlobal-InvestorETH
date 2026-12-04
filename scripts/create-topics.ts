import { existsSync } from "node:fs";
import { type Client, PrivateKey, TopicCreateTransaction } from "@hiero-ledger/sdk";
import { TOPICS_FILE, type KeyPair, type Topics, operatorClient, readAccounts, writeLocal } from "@agent-investor/shared";

async function createTopic(client: Client, memo: string, writer: KeyPair): Promise<string> {
  const response = await new TopicCreateTransaction()
    .setTopicMemo(memo)
    .setSubmitKey(PrivateKey.fromStringECDSA(writer.key).publicKey)
    .execute(client);
  const { topicId } = await response.getReceipt(client);
  if (!topicId) throw new Error(`Topic creation for "${memo}" returned no topic ID`);
  return topicId.toString();
}

if (existsSync(TOPICS_FILE)) {
  console.log("topics.local.json already exists — skipping.");
} else {
  const accounts = readAccounts();
  const client = operatorClient();
  const [workerA, workerB, workerC, decisions, ratings] = await Promise.all([
    createTopic(client, "researchbot ledger", accounts.workerA),
    createTopic(client, "signalbot ledger", accounts.workerB),
    createTopic(client, "rentdata ledger", accounts.workerC),
    createTopic(client, "investor decisions", accounts.investor),
    createTopic(client, "auditor ratings", accounts.auditor),
  ]);
  client.close();

  const topics: Topics = { ledgers: { workerA, workerB, workerC }, decisions, ratings };
  writeLocal(TOPICS_FILE, topics);
  console.log(JSON.stringify(topics, null, 2));
}
