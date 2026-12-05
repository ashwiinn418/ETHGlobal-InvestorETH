import {
  type Address,
  type Hex,
  concat,
  encodeAbiParameters,
  encodeFunctionData,
  getCreate2Address,
  keccak256,
  parseAbi,
  stringToHex,
} from "viem";
import { ENSV2_SEPOLIA, etherscanTx, sepoliaClient, type sepoliaWallet } from "@agent-investor/shared";

type Wallet = ReturnType<typeof sepoliaWallet>;

// Every role and its admin role, as in the ENSv2 Verifiable Factory examples.
export const ALL_ROLES = 0x1111111111111111111111111111111111111111111111111111111111111111n;

export const REGISTRY_ABI = parseAbi([
  "function register(string label, address owner, address registry, address resolver, uint256 roleBitmap, uint64 expiry) returns (uint256)",
  "function setSubregistry(uint256 anyId, address registry)",
  "function setResolver(uint256 anyId, address resolver)",
  "function setParent(address parent, string label)",
  "function getParent() view returns (address, string)",
  "function getSubregistry(string label) view returns (address)",
  "function getResolver(string label) view returns (address)",
  "function getTokenId(uint256 anyId) view returns (uint256)",
  "function getExpiry(uint256 anyId) view returns (uint64)",
  "function ownerOf(uint256 tokenId) view returns (address)",
]);

const FACTORY_ABI = parseAbi([
  "function deployProxy(address implementation, uint256 salt, bytes data)",
  "function proxyLogic() view returns (address)",
]);
const RESOLVER_INIT_ABI = parseAbi(["function initialize((address account, uint256 roleBitmap)[] grants, bytes[] calls)"]);
const REGISTRY_INIT_ABI = parseAbi(["function initialize((address account, uint256 roleBitmap)[] grants)"]);

export async function confirm(label: string, hash: Hex): Promise<Hex> {
  const client = await sepoliaClient();
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`${label} reverted: ${etherscanTx(hash)}`);
  console.log(`  ${label}: ${etherscanTx(hash)}`);
  return hash;
}

// Salt schemes from https://docs.ens.domains/ensv2/verifiable-factory#available-implementations
const salt = (kind: string, subject: Hex, version: bigint) =>
  BigInt(
    keccak256(
      encodeAbiParameters(
        [{ type: "bytes32" }, { type: subject.length === 42 ? "address" : "bytes32" }, { type: "uint256" }],
        [keccak256(stringToHex(kind)), subject, version],
      ),
    ),
  );

async function ensureProxy(wallet: Wallet, label: string, implementation: Address, proxySalt: bigint, data: Hex): Promise<Address> {
  const client = await sepoliaClient();
  const factory = ENSV2_SEPOLIA.verifiableFactory;
  const proxyLogic = await client.readContract({ address: factory, abi: FACTORY_ABI, functionName: "proxyLogic" });
  const outerSalt = keccak256(
    encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [wallet.account.address, proxySalt]),
  );
  const address = getCreate2Address({
    from: factory,
    salt: outerSalt,
    bytecodeHash: keccak256(
      concat(["0x3d604d80600a3d3981f3363d3d373d3d3d363d73", proxyLogic, "0x5af43d82803e903d91602b57fd5bf3", outerSalt]),
    ),
  });
  if (await client.getCode({ address })) {
    console.log(`  ${label}: already deployed at ${address}`);
    return address;
  }
  await confirm(
    `${label} deployed at ${address}`,
    await wallet.writeContract({ address: factory, abi: FACTORY_ABI, functionName: "deployProxy", args: [implementation, proxySalt, data] }),
  );
  return address;
}

export function ensureResolver(wallet: Wallet, label: string, version: bigint): Promise<Address> {
  const owner = wallet.account.address;
  const data = encodeFunctionData({
    abi: RESOLVER_INIT_ABI,
    functionName: "initialize",
    args: [[{ account: owner, roleBitmap: ALL_ROLES }], []],
  });
  return ensureProxy(wallet, label, ENSV2_SEPOLIA.permissionedResolverImpl, salt("OwnedResolver", owner, version), data);
}

export function ensureUserRegistry(wallet: Wallet, label: string, node: Hex): Promise<Address> {
  const data = encodeFunctionData({
    abi: REGISTRY_INIT_ABI,
    functionName: "initialize",
    args: [[{ account: wallet.account.address, roleBitmap: ALL_ROLES }]],
  });
  return ensureProxy(wallet, label, ENSV2_SEPOLIA.userRegistryImpl, salt("UserRegistry", node, 0n), data);
}
