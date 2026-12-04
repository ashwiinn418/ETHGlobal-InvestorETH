import { type Client, TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";
import { mirrorGetAll } from "./mirror.ts";

export async function postMessage(client: Client, topicId: string, message: unknown): Promise<string> {
  const response = await new TopicMessageSubmitTransaction()
    .setTopicId(topicId)
    .setMessage(JSON.stringify(message))
    .execute(client);
  await response.getReceipt(client);
  return response.transactionId.toString();
}

export type TopicMessage = { sequenceNumber: number; consensusTimestamp: string; payload: unknown };

export async function readTopic(topicId: string): Promise<TopicMessage[]> {
  const messages = await mirrorGetAll<{ sequence_number: number; consensus_timestamp: string; message: string }>(
    `/api/v1/topics/${topicId}/messages?order=asc&limit=100`,
    "messages",
  );
  return messages.map((m) => ({
    sequenceNumber: m.sequence_number,
    consensusTimestamp: m.consensus_timestamp,
    payload: JSON.parse(Buffer.from(m.message, "base64").toString("utf8")),
  }));
}
