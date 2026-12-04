import { env } from "./env.ts";

const BASE = `https://${env("HEDERA_NETWORK")}.mirrornode.hedera.com`;

export async function mirrorGet<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`Mirror node ${res.status} for ${path}`);
  return (await res.json()) as T;
}

export async function mirrorGetAll<T>(path: string, key: string): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = path;
  while (next) {
    const page: Record<string, unknown> & { links: { next: string | null } } = await mirrorGet(next);
    items.push(...(page[key] as T[]));
    next = page.links.next;
  }
  return items;
}

type MirrorTransaction = {
  transaction_id: string;
  consensus_timestamp: string;
  result: string;
  token_transfers?: { token_id: string; account: string; amount: number }[];
};

export type TokenTransfer = {
  txId: string;
  consensusTimestamp: string;
  amount: number;
  counterparties: string[];
};

// Mirror node IDs look like 0.0.x-sec-nanos; the SDK and our ledger use 0.0.x@sec.nanos.
export function toSdkTxId(mirrorTxId: string): string {
  const [account, seconds, nanos] = mirrorTxId.split("-");
  return `${account}@${seconds}.${nanos}`;
}

export async function getTokenTransfers(accountId: string, tokenId: string): Promise<TokenTransfer[]> {
  const txs = await mirrorGetAll<MirrorTransaction>(
    `/api/v1/transactions?account.id=${accountId}&result=success&order=asc&limit=100`,
    "transactions",
  );
  return txs.flatMap((tx) => {
    const transfers = (tx.token_transfers ?? []).filter((t) => t.token_id === tokenId);
    const own = transfers.find((t) => t.account === accountId);
    if (!own) return [];
    return [
      {
        txId: toSdkTxId(tx.transaction_id),
        consensusTimestamp: tx.consensus_timestamp,
        amount: own.amount,
        counterparties: transfers
          .filter((t) => Math.sign(t.amount) === -Math.sign(own.amount))
          .map((t) => t.account),
      },
    ];
  });
}

export async function getAccountInfo(accountId: string): Promise<{ accountId: string; createdTimestamp: string }> {
  const account = await mirrorGet<{ account: string; created_timestamp: string }>(`/api/v1/accounts/${accountId}`);
  return { accountId: account.account, createdTimestamp: account.created_timestamp };
}

export async function getTokenBalance(accountId: string, tokenId: string): Promise<number> {
  const { tokens } = await mirrorGet<{ tokens: { balance: number }[] }>(
    `/api/v1/accounts/${accountId}/tokens?token.id=${tokenId}`,
  );
  const [token] = tokens;
  if (!token) throw new Error(`${accountId} is not associated with ${tokenId}`);
  return token.balance;
}
