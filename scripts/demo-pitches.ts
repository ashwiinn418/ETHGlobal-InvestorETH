import { negotiate } from "@agent-investor/agents/negotiate";
import {
  DecisionMessage,
  WORKERS,
  type WorkerName,
  agentTextKeys,
  ensRootName,
  env,
  hashscanTx,
  readTopic,
  resolveAgent,
  resolveText,
} from "@agent-investor/shared";

// Usage: pnpm demo-pitches [worker ...]. With no names, every worker pitches.
const EXPECTED: Record<WorkerName, string> = {
  researchbot: "FUNDED",
  signalbot: "FUNDED",
  rentdata: "REJECTED",
  translatebot: "PENDING_APPROVAL",
  tagbot: "PENDING_APPROVAL",
};
const MIRROR_LAG_MS = 10_000;

const root = ensRootName();
const startedAt = Date.now() / 1000;
const outcomes = new Map<WorkerName, string>();
const expected = { ...EXPECTED };
const selected = process.argv.length > 2 ? (process.argv.slice(2) as WorkerName[]) : (Object.keys(WORKERS) as WorkerName[]);
const unknown = selected.filter((n) => !(n in WORKERS));
if (unknown.length) throw new Error(`Unknown worker ${unknown.join(", ")}`);

for (const name of selected) {
  // On a re-run, a worker whose deal is still open (funded, stopped or pending approval) is turned away.
  const status = await resolveText(`${name}.${root}`, agentTextKeys().fundingStatus);
  if (status && !status.startsWith("repaid")) {
    expected[name] = "REJECTED";
    console.log(`(${name} already has a deal: "${status}", so the investor should turn it away)`);
  }
  const reply = await negotiate(name);
  const detail =
    reply.status === "FUNDED"
      ? `tranche ${reply.tranche} paid to the compute vendor: ${hashscanTx(reply.txId)}`
      : "reason" in reply
        ? reply.reason
        : "";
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

console.log("\nOn ENS");
for (const name of selected) {
  const profile = await resolveAgent(`${name}.${root}`);
  console.log(`  ${profile.name.padEnd(24)} rating = ${profile.rating}; funding.status = ${profile.fundingStatus}; payTo = ${profile.payTo}`);
}

const wrong = [...outcomes].filter(([name, status]) => status !== expected[name]);
if (wrong.length) throw new Error(`Unexpected outcomes: ${wrong.map(([n, s]) => `${n} ${s}`).join(", ")}`);
