import { type Address, type Hex, encodeFunctionData, formatEther, keccak256, labelhash, namehash, parseAbi, parseEther, toHex, zeroAddress } from "viem";
import {
  AUDITOR,
  ENSV2_SEPOLIA,
  INVESTOR,
  PAYMENT_PREFERENCE_KEY,
  RESOLVER_ABI,
  ROLE_SET_TEXT,
  WORKERS,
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

const INVESTOR_MIN_BALANCE = parseEther("0.002");
const INVESTOR_TOP_UP = parseEther("0.005");

type Agent = {
  label: string;
  account: KeyPair;
  group: "core" | "workers";
  description: string;
  ledger: string;
  url?: string;
  paid?: boolean; // the url is an x402 endpoint
};

const client = await sepoliaClient();
const wallet = sepoliaWallet(env("ENS_PRIVATE_KEY"));
const owner = wallet.account.address;
const root = ensRootName();
const rootLabel = root.split(".")[0]!;
const accounts = readAccounts();
const topics = readTopics();
const keys = agentTextKeys();

const DESCRIPTIONS = {
  researchbot: "Summarizes any text in three lines.",
  signalbot: "Classifies a market headline as bullish, bearish or neutral.",
  rentdata: "Estimates monthly rent for an area of Mumbai.",
};

const agents: Agent[] = [
  {
    label: "investor",
    account: accounts.investor,
    group: "core",
    description: "Investor agent: funds AI agents' running costs in exchange for a share of their revenue.",
    ledger: topics.decisions,
    url: `http://localhost:${INVESTOR.port}`,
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
    group: "workers" as const,
    description: `${DESCRIPTIONS[name as keyof typeof DESCRIPTIONS]} Paid per call via x402 in tUSDC on Hedera.`,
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

const resolvers: Record<Agent["group"], Address> = {
  core: await client.getEnsResolver({ name: root }),
  // A separate resolver for worker names, so setter grants on it cannot reach the investor or auditor names.
  workers: await ensureResolver(wallet, "worker resolver", 1n),
};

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

for (const group of ["core", "workers"] as const) {
  const calls = agents.filter((a) => a.group === group).flatMap(recordCalls);
  if (group === "core") {
    calls.push(
      encodeFunctionData({
        abi: RESOLVER_ABI,
        functionName: "setText",
        args: [dnsEncode(root), keys.description, "AI agents that earn on Hedera, audited and funded by an investor agent."],
      }),
    );
  }
  await confirm(
    `set ${group} records (${calls.length} writes)`,
    await wallet.writeContract({ address: resolvers[group], abi: RESOLVER_ABI, functionName: "multicall", args: [calls] }),
  );
}

const investor = evmAddress(accounts.investor.key);
for (const key of [keys.fundingStatus, keys.rating]) {
  const resource = BigInt(keccak256(toHex(key)));
  const granted = await client.readContract({
    address: resolvers.workers,
    abi: RESOLVER_ABI,
    functionName: "hasRoles",
    args: [resource, ROLE_SET_TEXT, investor],
  });
  if (granted) continue;
  const setter = encodeFunctionData({ abi: RESOLVER_ABI, functionName: "setText", args: ["0x", key, ""] });
  await confirm(
    `let investor set "${key}" on worker names`,
    await wallet.writeContract({ address: resolvers.workers, abi: RESOLVER_ABI, functionName: "grantSetterRoles", args: [setter, investor] }),
  );
}

const investorBalance = await client.getBalance({ address: investor });
if (investorBalance < INVESTOR_MIN_BALANCE) {
  await confirm(`send ${formatEther(INVESTOR_TOP_UP)} ETH to investor`, await wallet.sendTransaction({ to: investor, value: INVESTOR_TOP_UP }));
}

console.log("\nAgents");
for (const agent of agents) {
  console.log(`  ${`${agent.label}.${root}`.padEnd(24)} owner ${etherscanAddress(evmAddress(agent.account.key))}`);
}
console.log(`  core resolver    ${etherscanAddress(resolvers.core)}`);
console.log(`  worker resolver  ${etherscanAddress(resolvers.workers)}`);
console.log(`  subname registry ${etherscanAddress(userRegistry)}`);
