import { erc20Abi, keccak256, labelhash, parseAbi, toHex, zeroAddress, zeroHash } from "viem";
import { ENSV2_SEPOLIA, ensRootName, env, sepoliaClient, sepoliaWallet } from "@agent-investor/shared";
import { REGISTRY_ABI, confirm, ensureResolver } from "./ens-admin.ts";

const DURATION = 365n * 24n * 60n * 60n;
const COMMITMENT_BUFFER_S = 15n;

const REGISTRAR_ABI = parseAbi([
  "function isAvailable(string label) view returns (bool)",
  "function getRegisterPrice(string label, uint64 duration, address paymentToken) view returns (uint256 base, uint256 premium)",
  "function makeCommitment(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, bytes32 referrer) pure returns (bytes32)",
  "function commit(bytes32 commitment)",
  "function register(string label, address owner, bytes32 secret, address subregistry, address resolver, uint64 duration, address paymentToken, bytes32 referrer) returns (uint256)",
  "function ETH_REGISTRY() view returns (address)",
  "function MIN_COMMITMENT_AGE() view returns (uint64)",
]);
const MOCK_USDC_ABI = parseAbi(["function mint(address to, uint256 amount)"]);

const client = await sepoliaClient();
const wallet = sepoliaWallet(env("ENS_PRIVATE_KEY"));
const owner = wallet.account.address;
const root = ensRootName();
const [label, tld, ...rest] = root.split(".");
if (!label || tld !== "eth" || rest.length) throw new Error(`ENS_ROOT_NAME must be a second-level .eth name, got ${root}`);

const registrar = { address: ENSV2_SEPOLIA.ethRegistrar, abi: REGISTRAR_ABI } as const;
const usdc = ENSV2_SEPOLIA.mockUsdc;

console.log(`Registering ${root} for ${owner}`);
const resolver = await ensureResolver(wallet, "root resolver", 0n);

const ethRegistry = await client.readContract({ ...registrar, functionName: "ETH_REGISTRY" });
const tokenId = await client.readContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "getTokenId", args: [BigInt(labelhash(label))] });
const currentOwner = await client.readContract({ address: ethRegistry, abi: REGISTRY_ABI, functionName: "ownerOf", args: [tokenId] });

if (currentOwner === owner) {
  console.log(`${root} is already registered to ${owner}; nothing to do.`);
} else {
  if (!(await client.readContract({ ...registrar, functionName: "isAvailable", args: [label] }))) {
    throw new Error(`${root} is not available (owner ${currentOwner})`);
  }

  const [base, premium] = await client.readContract({ ...registrar, functionName: "getRegisterPrice", args: [label, DURATION, usdc] });
  const cost = base + premium;
  const balance = await client.readContract({ address: usdc, abi: erc20Abi, functionName: "balanceOf", args: [owner] });
  if (balance < cost) {
    await confirm(
      `mint ${cost - balance} MockUSDC units`,
      await wallet.writeContract({ address: usdc, abi: MOCK_USDC_ABI, functionName: "mint", args: [owner, cost - balance] }),
    );
  }
  const allowance = await client.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [owner, registrar.address] });
  if (allowance < cost) {
    await confirm(
      "approve ETH Registrar",
      await wallet.writeContract({ address: usdc, abi: erc20Abi, functionName: "approve", args: [registrar.address, cost] }),
    );
  }

  const secret = keccak256(toHex(crypto.randomUUID()));
  const commitment = await client.readContract({
    ...registrar,
    functionName: "makeCommitment",
    args: [label, owner, secret, zeroAddress, resolver, DURATION, zeroHash],
  });
  await confirm("commit", await wallet.writeContract({ ...registrar, functionName: "commit", args: [commitment] }));

  const waitSeconds = (await client.readContract({ ...registrar, functionName: "MIN_COMMITMENT_AGE" })) + COMMITMENT_BUFFER_S;
  console.log(`  waiting ${waitSeconds}s for the commitment to mature...`);
  await new Promise((resolve) => setTimeout(resolve, Number(waitSeconds) * 1000));

  await confirm(
    `register ${root}`,
    await wallet.writeContract({
      ...registrar,
      functionName: "register",
      args: [label, owner, secret, zeroAddress, resolver, DURATION, usdc, zeroHash],
    }),
  );
  console.log(`${root} registered to ${owner} with resolver ${resolver}`);
}
