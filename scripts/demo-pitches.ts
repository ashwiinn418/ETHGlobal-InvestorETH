import { negotiate } from "@agent-investor/agents/negotiate";
import { DecisionMessage, WORKERS, type WorkerName, agentTextKeys, ensRootName, env, readTopic, resolveAgent } from "@agent-investor/shared";

const EXPECTED: Record<WorkerName, string> = { researchbot: "ACCEPTED", signalbot: "ACCEPTED", rentdata: "REJECTED" };
const MIRROR_LAG_MS = 10_000;

const root = ensRootName();
const startedAt = Date.now() / 1000;
const outcomes = new Map<WorkerName, string>();

for (const name of Object.keys(WORKERS) as WorkerName[]) {
  const reply = await negotiate(name);
  const detail = reply.status === "ACCEPTED" ? `${reply.offer.amount / 1e6} tUSDC for ${reply.offer.sharePct}%, cap ${reply.offer.cap}x` : reply.status === "OFFER" ? "" : reply.reason;
  console.log(`  => ${reply.status}: ${detail}\n`);
  outcomes.set(name, reply.status);
}

await new Promise((resolve) => setTimeout(resolve, MIRROR_LAG_MS));
const investor = await resolveAgent(`investor.${root}`);
if (!investor.hederaLedger) throw new Error(`${investor.name} has no ${agentTextKeys().hederaLedger} record`);
const topicUrl = `https://hashscan.io/${env("HEDERA_NETWORK")}/topic/${investor.hederaLedger}`;
console.log(`Decisions topic ${topicUrl}`);
for (const m of await readTopic(investor.hederaLedger)) {
  if (Number(m.consensusTimestamp) < startedAt) continue;
  const message = DecisionMessage.parse(m.payload);
  console.log(`  #${String(m.sequenceNumber).padEnd(4)} ${message.type.padEnd(16)} ${message.ensName}`);
}

console.log("\nRatings on ENS");
for (const name of Object.keys(WORKERS) as WorkerName[]) {
  const profile = await resolveAgent(`${name}.${root}`);
  console.log(`  ${profile.name.padEnd(24)} ${agentTextKeys().rating} = ${profile.rating}`);
}

const wrong = [...outcomes].filter(([name, status]) => status !== EXPECTED[name]);
if (wrong.length) throw new Error(`Unexpected outcomes: ${wrong.map(([n, s]) => `${n} ${s}`).join(", ")}`);
