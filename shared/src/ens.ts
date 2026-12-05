import { TokenId } from "@hiero-ledger/sdk";
import {
  type Address,
  type Hex,
  bytesToBigInt,
  bytesToHex,
  concat,
  createPublicClient,
  createWalletClient,
  decodeFunctionResult,
  encodeFunctionData,
  hexToBytes,
  http,
  namehash,
  parseAbi,
  toHex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { normalize, packetToBytes } from "viem/ens";
import { env } from "./env.ts";
import { readAccounts } from "./local.ts";

// ENSv2 contracts on Sepolia, from https://docs.ens.domains/learn/deployments#sepolia-ensv2.
// Only setup scripts use them; resolution goes through the Universal Resolver viem ships for Sepolia.
export const ENSV2_SEPOLIA = {
  ethRegistrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3",
  verifiableFactory: "0xda70306c98e97ece36f997a21368e53298572991",
  permissionedResolverImpl: "0x115eb53f0c60696633855f90b138178fb40b2b2c",
  userRegistryImpl: "0x0822d199699f0a9d378617817a1439663234a126",
  mockUsdc: "0x240b0316df57887dbbe58b586508b19e633a14aa",
} as const satisfies Record<string, Address>;

export const ROLE_SET_TEXT = 1n << 4n;

export const RESOLVER_ABI = parseAbi([
  "function setText(bytes name, string key, string value)",
  "function setData(bytes name, string key, bytes value)",
  "function setAddress(bytes name, uint256 coinType, bytes addressBytes)",
  "function multicall(bytes[] calls) returns (bytes[])",
  "function grantSetterRoles(bytes setter, address account) returns (bool)",
  "function hasRoles(uint256 resource, uint256 roleBitmap, address account) view returns (bool)",
  "error EACUnauthorizedAccountRoles(uint256 resource, uint256 roleBitmap, address account)",
]);

const UNIVERSAL_RESOLVER_ABI = parseAbi(["function resolve(bytes name, bytes data) view returns (bytes, address)"]);
const DATA_ABI = parseAbi(["function data(bytes32 node, string key) view returns (bytes)"]);

// ENSIP-31 data record key.
export const PAYMENT_PREFERENCE_KEY = "payment-preference";

const HEDERA_EVM_CHAIN_IDS: Record<string, number> = { mainnet: 295, testnet: 296, previewnet: 297 };

export const ensRootName = () => normalize(env("ENS_ROOT_NAME"));

export function agentTextKeys() {
  const project = ensRootName().split(".")[0];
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
  };
}

export const evmKey = (privateKey: string): Hex => (privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`) as Hex;
export const evmAddress = (privateKey: string): Address => privateKeyToAccount(evmKey(privateKey)).address;
export const dnsEncode = (name: string): Hex => toHex(packetToBytes(normalize(name)));
export const etherscanTx = (hash: Hex) => `https://sepolia.etherscan.io/tx/${hash}`;
export const etherscanAddress = (address: Address) => `https://sepolia.etherscan.io/address/${address}`;

function createSepoliaClient() {
  return createPublicClient({ chain: sepolia, transport: http(env("SEPOLIA_RPC_URL")) });
}

let verifiedClient: Promise<ReturnType<typeof createSepoliaClient>> | undefined;

export function sepoliaClient() {
  verifiedClient ??= (async () => {
    const client = createSepoliaClient();
    const chainId = await client.getChainId();
    if (chainId !== sepolia.id) {
      throw new Error(`SEPOLIA_RPC_URL points at chain ${chainId}, expected Sepolia (${sepolia.id})`);
    }
    return client;
  })();
  return verifiedClient;
}

export function sepoliaWallet(privateKey: string) {
  return createWalletClient({
    account: privateKeyToAccount(evmKey(privateKey)),
    chain: sepolia,
    transport: http(env("SEPOLIA_RPC_URL")),
  });
}

// ERC-7930 interoperable address for a token on an EVM chain (CAIP-2 namespace eip155).
function erc7930(chainId: number, token: Address): Hex {
  const referenceBytes = Math.ceil(chainId.toString(16).length / 2);
  return concat([
    "0x0001", // version
    "0x0000", // chain type: eip155
    toHex(referenceBytes, { size: 1 }),
    toHex(chainId, { size: referenceBytes }),
    toHex(20, { size: 1 }),
    token,
  ]);
}

export function hederaTokenPaymentPreference(tokenId: string): Hex {
  const chainId = HEDERA_EVM_CHAIN_IDS[env("HEDERA_NETWORK")];
  if (!chainId) throw new Error(`No Hedera EVM chain ID for network ${env("HEDERA_NETWORK")}`);
  return erc7930(chainId, `0x${TokenId.fromString(tokenId).toEvmAddress()}`);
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

async function resolveData(name: string, key: string): Promise<Hex> {
  const client = await sepoliaClient();
  const [result] = await client.readContract({
    address: client.chain.contracts.ensUniversalResolver.address,
    abi: UNIVERSAL_RESOLVER_ABI,
    functionName: "resolve",
    args: [dnsEncode(name), encodeFunctionData({ abi: DATA_ABI, functionName: "data", args: [namehash(name), key] })],
  });
  return decodeFunctionResult({ abi: DATA_ABI, functionName: "data", data: result });
}

export type AgentProfile = {
  name: string;
  address: Address | null;
  description: string | null;
  url: string | null;
  agentContext: string | null;
  x402Endpoint: string | null;
  hederaAccount: string | null;
  hederaLedger: string | null;
  payTo: string | null;
  fundingStatus: string | null;
  rating: string | null;
  paymentPreference: string[];
};

export async function resolveText(name: string, key: string): Promise<string | null> {
  const client = await sepoliaClient();
  return client.getEnsText({ name: normalize(name), key });
}

export async function resolveAgent(input: string): Promise<AgentProfile> {
  const client = await sepoliaClient();
  const name = normalize(input);
  const keys = agentTextKeys();
  const text = (key: string) => client.getEnsText({ name, key });
  const [address, description, url, agentContext, x402Endpoint, hederaAccount, hederaLedger, payTo, fundingStatus, rating, preference] =
    await Promise.all([
      client.getEnsAddress({ name }),
      text(keys.description),
      text(keys.url),
      text(keys.agentContext),
      text(keys.x402Endpoint),
      text(keys.hederaAccount),
      text(keys.hederaLedger),
      text(keys.payTo),
      text(keys.fundingStatus),
      text(keys.rating),
      resolveData(name, PAYMENT_PREFERENCE_KEY),
    ]);
  return {
    name,
    address,
    description,
    url,
    agentContext,
    x402Endpoint,
    hederaAccount,
    hederaLedger,
    payTo,
    fundingStatus,
    rating,
    paymentPreference: decodePaymentPreference(preference),
  };
}

// Writes to whichever resolver the name uses right now; the resolver's roles decide whether the signer may.
export async function writeText(privateKey: string, name: string, key: string, value: string): Promise<Hex> {
  const client = await sepoliaClient();
  const resolver = await client.getEnsResolver({ name: normalize(name) });
  const wallet = sepoliaWallet(privateKey);
  const { request } = await client.simulateContract({
    account: wallet.account,
    address: resolver,
    abi: RESOLVER_ABI,
    functionName: "setText",
    args: [dnsEncode(name), key, value],
  });
  const hash = await wallet.writeContract(request);
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`setText reverted: ${etherscanTx(hash)}`);
  return hash;
}

export function setFundingStatus(name: string, value: string): Promise<Hex> {
  return writeText(readAccounts().investor.key, name, agentTextKeys().fundingStatus, value);
}

export function setRating(name: string, value: string): Promise<Hex> {
  return writeText(readAccounts().investor.key, name, agentTextKeys().rating, value);
}
