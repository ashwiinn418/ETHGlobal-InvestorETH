import { Client, PrivateKey } from "@hiero-ledger/sdk";
import { env } from "./env.ts";

export type KeyPair = { id: string; key: string };

export const network = `hedera:${env("HEDERA_NETWORK")}` as const;

export function clientFor(account: KeyPair): Client {
  return Client.forName(env("HEDERA_NETWORK")).setOperator(
    account.id,
    PrivateKey.fromStringECDSA(account.key),
  );
}

export function operatorClient(): Client {
  return clientFor({ id: env("OPERATOR_ID"), key: env("OPERATOR_KEY") });
}

export function hashscanTx(transactionId: string): string {
  const [account, timestamp] = transactionId.split("@");
  return `https://hashscan.io/${env("HEDERA_NETWORK")}/transaction/${account}-${timestamp?.replace(".", "-")}`;
}
