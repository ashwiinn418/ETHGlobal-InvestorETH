import { PAYMENT_PREFERENCE_KEY, agentTextKeysFor, decodePaymentPreference } from "@agent-investor/shared/records";
import { type Address, createPublicClient, decodeFunctionResult, encodeFunctionData, http, namehash, parseAbi, toHex } from "viem";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
import { config } from "./config.ts";

// Read-only: every lookup goes through the ENS Universal Resolver, batched into multicalls.
const client = createPublicClient({ chain: sepolia, transport: http(config.sepoliaRpcUrl, { batch: true }), batch: { multicall: true } });

const UNIVERSAL_RESOLVER_ABI = parseAbi(["function resolve(bytes name, bytes data) view returns (bytes, address)"]);
const DATA_ABI = parseAbi(["function data(bytes32 node, string key) view returns (bytes)"]);

export const root = normalize(config.ensRootName);
export const keys = agentTextKeysFor(root);

export type AgentRole = "investor" | "auditor" | "worker";

export type Agent = {
  label: string;
  name: string;
  role: AgentRole;
  address: Address | null;
  description: string | null;
  url: string | null;
  x402Endpoint: string | null;
  hederaAccount: string | null;
  ledgerTopic: string | null;
  payTo: string | null;
  fundingStatus: string | null;
  rating: string | null;
  paymentPreference: string[];
};

const text = (name: string, key: string) => client.getEnsText({ name, key });

async function dataRecord(name: string, key: string) {
  const [result] = await client.readContract({
    address: client.chain.contracts.ensUniversalResolver.address,
    abi: UNIVERSAL_RESOLVER_ABI,
    functionName: "resolve",
    args: [toHex(packetToBytes(name)), encodeFunctionData({ abi: DATA_ABI, functionName: "data", args: [namehash(name), key] })],
  });
  return decodeFunctionResult({ abi: DATA_ABI, functionName: "data", data: result });
}

async function resolveAgent(label: string): Promise<Agent> {
  const name = normalize(`${label}.${root}`);
  const [address, description, url, x402Endpoint, hederaAccount, ledgerTopic, payTo, fundingStatus, rating, preference] = await Promise.all([
    client.getEnsAddress({ name }),
    text(name, keys.description),
    text(name, keys.url),
    text(name, keys.x402Endpoint),
    text(name, keys.hederaAccount),
    text(name, keys.hederaLedger),
    text(name, keys.payTo),
    text(name, keys.fundingStatus),
    text(name, keys.rating),
    dataRecord(name, PAYMENT_PREFERENCE_KEY),
  ]);
  const role: AgentRole = label === "investor" || label === "auditor" ? label : "worker";
  return {
    label,
    name,
    role,
    address,
    description,
    url,
    x402Endpoint,
    hederaAccount,
    ledgerTopic,
    payTo,
    fundingStatus,
    rating,
    paymentPreference: decodePaymentPreference(preference),
  };
}

export type Directory = { agents: Agent[]; ratingsTopic: string; approver: string | null };

// Everything starts from the root name: its agent list, then each agent's records.
export async function discover(): Promise<Directory> {
  const list = await text(root, keys.agents);
  if (!list) throw new Error(`${root} has no ${keys.agents} record; rerun the ens-setup-agents script`);
  const labels = list.split(",").map((l) => l.trim()).filter(Boolean);
  const [agents, ratingsTopic, approver] = await Promise.all([
    Promise.all(labels.map(resolveAgent)),
    text(`investor.${root}`, keys.ratingsTopic),
    text(`investor.${root}`, keys.approver),
  ]);
  if (!ratingsTopic) throw new Error(`investor.${root} has no ${keys.ratingsTopic} record`);
  return { agents, ratingsTopic, approver };
}

// ENSIP-31 entries look like eip155:296/0x00..00b2f0fe; a long-zero address is the Hedera entity 0.0.N.
export function hederaTokenFrom(preference: string[]): string | null {
  const address = preference.map((p) => p.split("/")[1]).find((a) => a?.startsWith("0x"));
  return address ? `0.0.${BigInt(address)}` : null;
}
