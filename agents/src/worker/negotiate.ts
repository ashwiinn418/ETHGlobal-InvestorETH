import { privateKeyToAccount } from "viem/accounts";
import {
  InvestorReply,
  MAX_ROUNDS,
  type Offer,
  type OwnerLimits,
  WORKERS,
  type WorkerName,
  type WorkerReply,
  agentTextKeys,
  ensRootName,
  evmKey,
  offerHash,
  readAccounts,
  resolveAgent,
  writeText,
} from "@agent-investor/shared";

// An offer is close enough to counter if it reaches 80% of the minimum amount and is within 2 points of the max share.
const CLOSE_AMOUNT = 0.8;
const CLOSE_SHARE_POINTS = 2;

type Answer =
  | { action: "ACCEPT" }
  | { action: "COUNTER"; amount: number; sharePct: number }
  | { action: "REJECT"; reason: string };

const tusdc = (units: number) => `${units / 1_000_000} tUSDC`;
const describe = (o: Offer) => `round ${o.round}: ${tusdc(o.amount)} for ${o.sharePct}% of revenue, cap ${o.cap}x`;

// ACCEPT inside the owner's limits, COUNTER once if close (or to haggle for the full ask), else REJECT.
export function answerOffer(offer: Offer, limits: OwnerLimits): Answer {
  const inside = offer.amount >= limits.minAmount && offer.sharePct <= limits.maxSharePct;
  const canCounter = offer.round < MAX_ROUNDS;
  if (inside) {
    if (limits.haggle && canCounter && offer.amount < limits.requestedAmount) {
      return { action: "COUNTER", amount: limits.requestedAmount, sharePct: offer.sharePct };
    }
    return { action: "ACCEPT" };
  }
  const close =
    offer.amount >= limits.minAmount * CLOSE_AMOUNT && offer.sharePct <= limits.maxSharePct + CLOSE_SHARE_POINTS;
  if (canCounter && close) {
    return {
      action: "COUNTER",
      amount: Math.max(offer.amount, limits.minAmount),
      sharePct: Math.min(offer.sharePct, limits.maxSharePct),
    };
  }
  return {
    action: "REJECT",
    reason: `Outside the owner's limits: at least ${tusdc(limits.minAmount)}, at most ${limits.maxSharePct}% of revenue`,
  };
}

async function post(url: string, body: object): Promise<InvestorReply> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}: ${await res.text()}`);
  return InvestorReply.parse(await res.json());
}

// Pitches the investor found by ENS name and answers its offers. Once a deal is signed, the worker points its own
// ENS payTo record at the deal's split contract (its server takes payTo from there) and tells the investor.
export async function negotiate(name: WorkerName): Promise<InvestorReply> {
  const spec = WORKERS[name];
  const root = ensRootName();
  const ensName = `${name}.${root}`;
  const investor = await resolveAgent(`investor.${root}`);
  if (!investor.url) throw new Error(`${investor.name} has no url record`);
  const workerKey = readAccounts()[spec.account].key;
  const signer = privateKeyToAccount(evmKey(workerKey));

  console.log(`${ensName} pitches ${investor.name} for ${tusdc(spec.pitch.requestedAmount)}`);
  let reply = await post(`${investor.url}/pitch`, { ensName, requestedAmount: spec.pitch.requestedAmount });
  while (reply.status === "OFFER") {
    const { offer } = reply;
    const answer = answerOffer(offer, spec.pitch);
    console.log(`  offer ${describe(offer)} -> ${answer.action}`);
    const message: WorkerReply =
      answer.action === "ACCEPT"
        ? { action: "ACCEPT", offerId: offer.offerId, signature: await signer.signMessage({ message: { raw: offerHash(offer) } }) }
        : { ...answer, offerId: offer.offerId };
    reply = await post(`${investor.url}/respond`, message);
  }
  if (reply.status !== "ACCEPTED") return reply;

  console.log(`  deal signed; revenue split contract ${reply.splitContract}`);
  await writeText(workerKey, ensName, agentTextKeys().payTo, reply.splitContract);
  console.log(`  set ${agentTextKeys().payTo} = ${reply.splitContract} on ${ensName}`);
  return post(`${investor.url}/deals/ready`, { offerId: reply.offer.offerId });
}
