import { hederaNetwork } from "../data/config.ts";

const HASHSCAN = `https://hashscan.io/${hederaNetwork}`;

// SDK transaction IDs look like 0.0.x@sec.nanos; HashScan wants 0.0.x-sec-nanos.
export function txLink(txId: string): string {
  const [account, time] = txId.split("@");
  return `${HASHSCAN}/transaction/${account}-${time?.replace(".", "-")}`;
}

export const accountLink = (id: string) => `${HASHSCAN}/account/${id}`;
export const contractLink = (id: string) => `${HASHSCAN}/contract/${id}`;
export const topicLink = (id: string) => `${HASHSCAN}/topic/${id}`;
export const tokenLink = (id: string) => `${HASHSCAN}/token/${id}`;
export const sepoliaAddressLink = (address: string) => `https://sepolia.etherscan.io/address/${address}`;
// Any HCS message opens on HashScan by its consensus timestamp.
export const messageLink = (consensusTimestamp: string) => `${HASHSCAN}/transaction/${consensusTimestamp}`;
