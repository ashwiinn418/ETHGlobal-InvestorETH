import { Client, PrivateKey } from "@hiero-ledger/sdk";
import { env } from "./env.ts";

export const network = `hedera:${env("HEDERA_NETWORK")}` as const;

export function operatorClient(): Client {
  return Client.forName(env("HEDERA_NETWORK")).setOperator(
    env("OPERATOR_ID"),
    PrivateKey.fromStringECDSA(env("OPERATOR_KEY")),
  );
}

export function hashscanTx(transactionId: string): string {
  const [account, timestamp] = transactionId.split("@");
  return `https://hashscan.io/${env("HEDERA_NETWORK")}/transaction/${account}-${timestamp?.replace(".", "-")}`;
}
