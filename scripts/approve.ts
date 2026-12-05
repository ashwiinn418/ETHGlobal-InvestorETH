import { DecisionMessage, clientFor, hashscanTx, postMessage, readAccounts, readTopic, readTopics } from "@agent-investor/shared";

// Usage: pnpm approve <offerId>. A human at the investor approves a deal held by APPROVAL_THRESHOLD;
// the approval goes on the decisions topic and the monitor releases the tranche at its next run.
const offerId = process.argv[2];
if (!offerId) throw new Error("Usage: pnpm approve <offerId>");

const decisions = readTopics().decisions;
const messages = (await readTopic(decisions)).flatMap((m) => {
  const message = DecisionMessage.safeParse(m.payload);
  return message.success && "offerId" in message.data && message.data.offerId === offerId ? [message.data] : [];
});
const pending = messages.find((m) => m.type === "PENDING_APPROVAL");
if (!pending) throw new Error(`No deal ${offerId} is waiting for approval`);
if (messages.some((m) => m.type === "APPROVED")) throw new Error(`Deal ${offerId} is already approved`);

const client = clientFor(readAccounts().investor);
const approval = DecisionMessage.parse({
  type: "APPROVED",
  ensName: pending.ensName,
  offerId,
  by: "human, scripts/approve.ts",
  ts: new Date().toISOString(),
});
const txId = await postMessage(client, decisions, approval);
client.close();
console.log(`Approved deal ${offerId} for ${pending.ensName}: ${hashscanTx(txId)}`);
