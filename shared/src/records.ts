import { type Hex, bytesToBigInt, bytesToHex, hexToBytes } from "viem";

// ENS record names the agents publish. Browser-safe: no env, no Node APIs.

// ENSIP-31 data record key.
export const PAYMENT_PREFERENCE_KEY = "payment-preference";

// Text keys are namespaced by the root name's label, e.g. agentvc.hedera.account under agentvc.eth.
export function agentTextKeysFor(root: string) {
  const project = root.split(".")[0];
  return {
    description: "description",
    url: "url",
    agentContext: "agent-context", // ENSIP-26
    x402Endpoint: "agent-endpoint[x402]", // ENSIP-26
    hederaAccount: `${project}.hedera.account`,
    hederaLedger: `${project}.hedera.ledger`,
    payTo: `${project}.hedera.payto`, // set by the worker itself when its revenue goes to a split contract
    fundingStatus: `${project}.funding.status`,
    rating: `${project}.rating`,
    agents: `${project}.agents`, // on the root name: comma-separated labels of every agent subname
    ratingsTopic: `${project}.hedera.ratings`, // on the investor: HCS topic of its ratings
    approver: `${project}.approver`, // on the investor: the address whose signature approves or rejects a held deal
  };
}

// ENSIP-31: a malformed record is ignored entirely.
export function decodePaymentPreference(value: Hex): string[] {
  const bytes = hexToBytes(value);
  const entries: string[] = [];
  let i = 0;
  while (i < bytes.length) {
    const referenceLength = bytes[i + 4];
    if (referenceLength === undefined) return [];
    const addressLength = bytes[i + 5 + referenceLength];
    const end = i + 6 + referenceLength + (addressLength ?? 0);
    if (addressLength === undefined || end > bytes.length || bytes[i] !== 0 || bytes[i + 1] !== 1) return [];
    const chainType = bytesToHex(bytes.slice(i + 2, i + 4));
    const chainId = bytesToBigInt(bytes.slice(i + 5, i + 5 + referenceLength));
    const target = addressLength ? bytesToHex(bytes.slice(end - addressLength, end)) : "native";
    entries.push(`${chainType === "0x0000" ? "eip155" : chainType}:${chainId}/${target}`);
    i = end;
  }
  return entries;
}
