import { type Deal, dealsFrom } from "@agent-investor/shared/deals";
import { DecisionMessage, LedgerEntry, Rating } from "@agent-investor/shared/types";
import { type Agent, discover, hederaTokenFrom } from "./ens.ts";
import { type TopicMessage, readTopic, tokenBalance } from "./mirror.ts";

// Every HCS record carries where it sits on its topic, so the UI can link and order by consensus.
export type OnTopic<T> = T & { seq: number; consensusTimestamp: string };
export type Decision = OnTopic<DecisionMessage>;
export type RatingEntry = OnTopic<Rating>;
export type Ledger = OnTopic<LedgerEntry>[];

export type Snapshot = {
  agents: Agent[];
  investor: Agent;
  workers: Agent[];
  tokenId: string | null;
  decisionsTopic: string;
  ratingsTopic: string;
  decisions: Decision[];
  ratings: RatingEntry[];
  ledgers: Record<string, Ledger>;
  deals: Deal[];
  investorBalance: number | null;
};

type Schema<T> = { safeParse: (value: unknown) => { success: true; data: T } | { success: false } };

// Topics have submit keys, so anything that fails the schema is an older message format; it is skipped.
function parse<T>(messages: TopicMessage[], schema: Schema<T>): OnTopic<T>[] {
  return messages.flatMap((m) => {
    const result = schema.safeParse(m.payload);
    return result.success ? [{ ...result.data, seq: m.seq, consensusTimestamp: m.consensusTimestamp }] : [];
  });
}

export async function loadSnapshot(): Promise<Snapshot> {
  const { agents, ratingsTopic } = await discover();
  const investor = agents.find((a) => a.role === "investor");
  if (!investor?.ledgerTopic) throw new Error("The investor's ENS name does not publish its decisions topic");
  const workers = agents.filter((a) => a.role === "worker");
  const tokenId = hederaTokenFrom(investor.paymentPreference);

  const [decisionMessages, ratingMessages, ledgerMessages, investorBalance] = await Promise.all([
    readTopic(investor.ledgerTopic),
    readTopic(ratingsTopic),
    Promise.all(workers.map((w) => (w.ledgerTopic ? readTopic(w.ledgerTopic) : Promise.resolve([])))),
    tokenId && investor.hederaAccount ? tokenBalance(investor.hederaAccount, tokenId) : Promise.resolve(null),
  ]);

  const decisions = parse(decisionMessages, DecisionMessage);
  return {
    agents,
    investor,
    workers,
    tokenId,
    decisionsTopic: investor.ledgerTopic,
    ratingsTopic,
    decisions,
    ratings: parse(ratingMessages, Rating),
    ledgers: Object.fromEntries(workers.map((w, i) => [w.name, parse(ledgerMessages[i] ?? [], LedgerEntry)])),
    deals: dealsFrom(decisions),
    investorBalance,
  };
}
