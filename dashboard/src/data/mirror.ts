import { config } from "./config.ts";

async function mirrorGet<T>(path: string): Promise<T> {
  const res = await fetch(`${config.mirrorNodeUrl}${path}`);
  if (!res.ok) throw new Error(`Mirror node answered ${res.status} for ${path}`);
  return (await res.json()) as T;
}

type RawMessage = { sequence_number: number; consensus_timestamp: string; message: string };

export type TopicMessage = { seq: number; consensusTimestamp: string; payload: unknown };

const decoder = new TextDecoder();

function decode(base64: string): unknown {
  try {
    return JSON.parse(decoder.decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

// Topics only grow, so each poll fetches just the messages after the last one seen.
const topics = new Map<string, TopicMessage[]>();

export async function readTopic(topicId: string): Promise<TopicMessage[]> {
  const known = topics.get(topicId) ?? [];
  const after = known.at(-1)?.consensusTimestamp;
  let next: string | null = `/api/v1/topics/${topicId}/messages?order=asc&limit=100${after ? `&timestamp=gt:${after}` : ""}`;
  const fresh: TopicMessage[] = [];
  while (next) {
    const page: { messages: RawMessage[]; links: { next: string | null } } = await mirrorGet(next);
    fresh.push(...page.messages.map((m) => ({ seq: m.sequence_number, consensusTimestamp: m.consensus_timestamp, payload: decode(m.message) })));
    next = page.links.next;
  }
  const all = fresh.length ? [...known, ...fresh] : known;
  topics.set(topicId, all);
  return all;
}

export async function tokenBalance(accountId: string, tokenId: string): Promise<number | null> {
  const { tokens } = await mirrorGet<{ tokens: { balance: number }[] }>(`/api/v1/accounts/${accountId}/tokens?token.id=${tokenId}`);
  return tokens[0]?.balance ?? null;
}
