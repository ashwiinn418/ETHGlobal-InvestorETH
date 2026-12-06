import { type Address, type Hex, encodeFunctionData, formatEther, keccak256, labelhash, namehash, parseAbi, parseEther, toHex, zeroAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  AUDITOR,
  ENSV2_SEPOLIA,
  INVESTOR,
  PAYMENT_PREFERENCE_KEY,
  RESOLVER_ABI,
  ROLE_SET_TEXT,
  WORKERS,
  type WorkerName,
  type KeyPair,
  agentTextKeys,
  dnsEncode,
  ensRootName,
  env,
  etherscanAddress,
  evmAddress,
  hederaTokenPaymentPreference,
  readAccounts,
  readTopics,
  sepoliaClient,
  sepoliaWallet,
} from "@agent-investor/shared";
import { REGISTRY_ABI, confirm, ensureResolver, ensureUserRegistry } from "./ens-admin.ts";

// Agents that write ENS records pay their own Sepolia gas: the investor (status, rating), workers (payTo).
const MIN_GAS_BALANCE = parseEther("0.002");
const GAS_TOP_UP = parseEther("0.005");

// Setter grants on a resolver cover every name it serves, so each worker gets its own resolver:
// a worker's payTo grant then reaches only its own name. Version 1 was the shared worker resolver.
const RESOLVER_VERSIONS: Record<WorkerName, bigint> = { researchbot: 1n, signalbot: 2n, rentdata: 3n, translatebot: 4n, tagbot: 5n };

type Agent = {
  label: string;
  account: KeyPair;
  group: "core" | WorkerName;
  description: string;
  ledger: string;
  url?: string;
  paid?: boolean; // the url is an x402 endpoint
  records?: [key: string, value: string][]; // extra text records for this agent only
};

const client = await sepoliaClient();
const wallet = sepoliaWallet(env("ENS_PRIVATE_KEY"));
const owner = wallet.account.address;
const root = ensRootName();
const rootLabel = root.split(".")[0]!;
const accounts = readAccounts();
const topics = readTopics();
const keys = agentTextKeys();

const DESCRIPTIONS: Record<WorkerName, string> = {
  researchbot: "Summarizes any text in three lines.",
  signalbot: "Classifies a market headline as bullish, bearish or neutral.",
  rentdata: "Estimates monthly rent for an area of Mumbai.",
  translatebot: "Translates text into Hindi.",
  tagbot: "Tags any text with up to five topics.",
};

// Held deals need a signature from this address; the investor's own key cannot change it (no role on this resolver).
const approver = privateKeyToAccount(env("APPROVER_PRIVATE_KEY") as Hex).address;

const agents: Agent[] = [
  {
    label: "investor",
    account: accounts.investor,
    group: "core",
    description: "Investor agent: funds AI agents' running costs in exchange for a share of their revenue.",
    ledger: topics.decisions,
    url: `http://localhost:${INVESTOR.port}`,
    records: [
      [keys.ratingsTopic, topics.ratings],
      [keys.approver, approver],
    ],
  },
  {
    label: "auditor",
    account: accounts.auditor,
    group: "core",
    description: "Auditor agent: checks whether worker agents' logged revenue is real.",
    ledger: topics.ledgers.auditor,
    url: `http://localhost:${AUDITOR.port}${AUDITOR.path}`,
    paid: true,
  },
  ...Object.entries(WORKERS).map(([name, spec]) => ({
    label: name,
    account: accounts[spec.account],
    group: name as WorkerName,
    description: `${DESCRIPTIONS[name as WorkerName]} Paid per call via x402 in tUSDC on Hedera.`,
    ledger: topics.ledgers[spec.account],
    url: `http://localhost:${spec.port}${spec.path}`,
    paid: true,
  })),
];

function agentContext(agent: Agent, name: string): string {
  return [
    `# ${name}`,
    agent.description,
    agent.paid ? `Call it at the agent-endpoint[x402] record; pay with tUSDC on Hedera testnet.` : null,
    agent.url && !agent.paid ? `Pitch it with POST /pitch {ensName, requestedAmount} at the url record; answer offers at /respond.` : null,
    `Hedera account: ${agent.account.id} (${keys.hederaAccount}). HCS ledger topic: ${agent.ledger} (${keys.hederaLedger}).`,
  ]
    .filter(Boolean)
    .join("\n");
}

function recordCalls(agent: Agent): Hex[] {
  const name = `${agent.label}.${root}`;
  const dns = dnsEncode(name);
  const text = (key: string, value: string) =>
    encodeFunctionData({ abi: RESOLVER_ABI, functionName: "setText", args: [dns, key, value] });
  return [
    encodeFunctionData({ abi: RESOLVER_ABI, functionName: "setAddress", args: [dns, 60n, evmAddress(agent.account.key)] }),
    text(keys.description, agent.description),
    text(keys.agentContext, agentContext(agent, name)),
    text(keys.hederaAccount, agent.account.id),
    text(keys.hederaLedger, agent.ledger),
    ...(agent.url ? [text(keys.url, agent.url)] : []),
    ...(agent.url && agent.paid ? [text(keys.x402Endpoint, agent.url)] : []),
    ...(agent.records ?? []).map(([key, value]) => text(key, value)),
    encodeFunctionData({
      abi: RESOLVER_ABI,
      functionName: "setData",
      args: [dns, PAYMENT_PREFERENCE_KEY, hederaTokenPaymentPreference(env("USDC_TOKEN_ID"))],
    }),
  ];
}

console.log(`Setting up agent subnames under ${root}`);

const ethRegistry = await client.readContract({
  address: ENSV2_SEPOLIA.ethRegistrar,
  abi: parseAbi(["function ETH_REGISTRY() view returns (address)"]),
  functionName: "ETH_REGISTRY",
});
const rootTokenId = await client.readContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "getTokenId", args: [BigInt(labelhash(rootLabel))] });
if ((await client.readContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "ownerOf", args: [rootTokenId] })) !== owner) {
  throw new Error(`${root} is not owned by ${owner}; run ens-register first`);
}

const resolvers = { core: await client.getEnsResolver({ name: root }) } as Record<Agent["group"], Address>;
for (const name of Object.keys(WORKERS) as WorkerName[]) {
  resolvers[name] = await ensureResolver(wallet, `${name} resolver`, RESOLVER_VERSIONS[name]);
}

const userRegistry = await ensureUserRegistry(wallet, `subname registry for ${root}`, namehash(root));
const registry = { address: userRegistry, abi: REGISTRY_ABI } as const;

const [parent, parentLabel] = await client.readContract({ ...registry, functionName: "getParent" });
if (parent.toLowerCase() !== ethRegistry.toLowerCase() || parentLabel !== rootLabel) {
  await confirm("set registry parent", await wallet.writeContract({ ...registry, functionName: "setParent", args: [ethRegistry, rootLabel] }));
}
if ((await client.readContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "getSubregistry", args: [rootLabel] })) !== userRegistry) {
  await confirm(
    `attach subname registry to ${root}`,
    await wallet.writeContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "setSubregistry", args: [rootTokenId, userRegistry] }),
  );
}

const expiry = await client.readContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "getExpiry", args: [rootTokenId] });
for (const agent of agents) {
  const agentAddress = evmAddress(agent.account.key);
  const tokenId = await client.readContract({ ...registry, functionName: "getTokenId", args: [BigInt(labelhash(agent.label))] });
  const current = await client.readContract({ ...registry, functionName: "ownerOf", args: [tokenId] });
  if (current === agentAddress) continue;
  if (current !== zeroAddress) throw new Error(`${agent.label}.${root} is owned by ${current}, expected ${agentAddress}`);
  await confirm(
    `mint ${agent.label}.${root} to ${agentAddress}`,
    await wallet.writeContract({
      ...registry,
      functionName: "register",
      args: [agent.label, agentAddress, zeroAddress, resolvers[agent.group], 0n, expiry],
    }),
  );
}

for (const agent of agents) {
  const resolver = await client.readContract({ ...registry, functionName: "getResolver", args: [agent.label] });
  if (resolver === resolvers[agent.group]) continue;
  const tokenId = await client.readContract({ ...registry, functionName: "getTokenId", args: [BigInt(labelhash(agent.label))] });
  await confirm(
    `point ${agent.label}.${root} at its resolver ${resolvers[agent.group]}`,
    await wallet.writeContract({ ...registry, functionName: "setResolver", args: [tokenId, resolvers[agent.group]] }),
  );
}

for (const group of Object.keys(resolvers) as Agent["group"][]) {
  const calls = agents.filter((a) => a.group === group).flatMap(recordCalls);
  if (group === "core") {
    // The dashboard discovers everything from the root name, starting with this list of agent labels.
    const rootText = (key: string, value: string) =>
      encodeFunctionData({ abi: RESOLVER_ABI, functionName: "setText", args: [dnsEncode(root), key, value] });
    calls.push(
      rootText(keys.description, "AI agents that earn on Hedera, audited and funded by an investor agent."),
      rootText(keys.agents, agents.map((a) => a.label).join(",")),
    );
  }
  await confirm(
    `set ${group} records (${calls.length} writes)`,
    await wallet.writeContract({ address: resolvers[group], abi: RESOLVER_ABI, functionName: "multicall", args: [calls] }),
  );
}

async function grantText(resolver: Address, key: string, account: Address, who: string): Promise<void> {
  const resource = BigInt(keccak256(toHex(key)));
  const granted = await client.readContract({
    address: resolver,
    abi: RESOLVER_ABI,
    functionName: "hasRoles",
    args: [resource, ROLE_SET_TEXT, account],
  });
  if (granted) return;
  const setter = encodeFunctionData({ abi: RESOLVER_ABI, functionName: "setText", args: ["0x", key, ""] });
  await confirm(
    `let ${who} set "${key}" on ${resolver}`,
    await wallet.writeContract({ address: resolver, abi: RESOLVER_ABI, functionName: "grantSetterRoles", args: [setter, account] }),
  );
}

async function topUpGas(address: Address, who: string): Promise<void> {
  if ((await client.getBalance({ address })) >= MIN_GAS_BALANCE) return;
  await confirm(`send ${formatEther(GAS_TOP_UP)} ETH to ${who}`, await wallet.sendTransaction({ to: address, value: GAS_TOP_UP }));
}

const investor = evmAddress(accounts.investor.key);
for (const agent of agents.filter((a) => a.group !== "core")) {
  const resolver = resolvers[agent.group];
  await grantText(resolver, keys.fundingStatus, investor, "investor");
  await grantText(resolver, keys.rating, investor, "investor");
  await grantText(resolver, keys.payTo, evmAddress(agent.account.key), agent.label);
  await topUpGas(evmAddress(agent.account.key), agent.label);
}
await topUpGas(investor, "investor");

console.log("\nAgents");
for (const agent of agents) {
  console.log(`  ${`${agent.label}.${root}`.padEnd(24)} owner ${etherscanAddress(evmAddress(agent.account.key))}`);
}
console.log(`  core resolver    ${etherscanAddress(resolvers.core)}`);
for (const name of Object.keys(WORKERS) as WorkerName[]) {
  console.log(`  ${`${name} resolver`.padEnd(16)} ${etherscanAddress(resolvers[name])}`);
}
console.log(`  subname registry ${etherscanAddress(userRegistry)}`);
