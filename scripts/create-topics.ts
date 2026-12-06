import { existsSync, readFileSync } from "node:fs";
import { type Client, PrivateKey, TopicCreateTransaction } from "@hiero-ledger/sdk";
import { TOPICS_FILE, type KeyPair, Topics, operatorClient, readAccounts, writeLocal } from "@agent-investor/shared";

async function createTopic(client: Client, memo: string, writer: KeyPair): Promise<string> {
  const response = await new TopicCreateTransaction()
    .setTopicMemo(memo)
    .setSubmitKey(PrivateKey.fromStringECDSA(writer.key).publicKey)
    .execute(client);
  const { topicId } = await response.getReceipt(client);
  if (!topicId) throw new Error(`Topic creation for "${memo}" returned no topic ID`);
  console.log(`  ${memo}: ${topicId}`);
  return topicId.toString();
}

// Creates only the topics missing from topics.local.json, so existing ledgers keep their history.
const existing = existsSync(TOPICS_FILE) ? JSON.parse(readFileSync(TOPICS_FILE, "utf8")) : {};
const accounts = readAccounts();
const client = operatorClient();
const ensure = (current: string | undefined, memo: string, writer: KeyPair) =>
  current ? Promise.resolve(current) : createTopic(client, memo, writer);

const [workerA, workerB, workerC, workerD, workerE, auditor, decisions, ratings] = await Promise.all([
  ensure(existing.ledgers?.workerA, "researchbot ledger", accounts.workerA),
  ensure(existing.ledgers?.workerB, "signalbot ledger", accounts.workerB),
  ensure(existing.ledgers?.workerC, "rentdata ledger", accounts.workerC),
  ensure(existing.ledgers?.workerD, "translatebot ledger", accounts.workerD),
  ensure(existing.ledgers?.workerE, "tagbot ledger", accounts.workerE),
  ensure(existing.ledgers?.auditor, "auditor ledger", accounts.auditor),
  ensure(existing.decisions, "investor decisions", accounts.investor),
  ensure(existing.ratings, "investor ratings", accounts.investor),
]);
client.close();

const topics = Topics.parse({ ledgers: { workerA, workerB, workerC, workerD, workerE, auditor }, decisions, ratings });
writeLocal(TOPICS_FILE, topics);
console.log(JSON.stringify(topics, null, 2));
