import { readFileSync } from "node:fs";
import { AccountId, type Client, ContractCreateFlow, ContractExecuteTransaction, ContractId, Hbar, TokenId } from "@hiero-ledger/sdk";
import { type Abi, type Hex, bytesToHex, decodeEventLog, encodeAbiParameters, encodeFunctionData } from "viem";

// Built by `forge build` in contracts/.
const ARTIFACT = new URL("../../contracts/out/RevenueSplit.sol/RevenueSplit.json", import.meta.url);

// System-contract calls cost far more gas than plain EVM code; these leave headroom over measured use.
const DEPLOY_GAS = 2_000_000;
const DISTRIBUTE_GAS = 300_000; // measured about 86k; Hedera charges at least 80% of the limit
// Contract creation has a fixed USD fee (about 25 HBAR on testnet with the upload), above the SDK default max fee.
// ContractCreateFlow has no per-flow setting, so the client default is raised.
const DEPLOY_MAX_FEE_HBAR = 50;

function artifact(): { abi: Abi; bytecode: Hex } {
  const json = JSON.parse(readFileSync(ARTIFACT, "utf8")) as { abi: Abi; bytecode: { object: Hex } };
  return { abi: json.abi, bytecode: json.bytecode.object };
}

const evm = (entity: AccountId | TokenId | ContractId): Hex => `0x${entity.toEvmAddress()}`;

export type SplitTerms = { tokenId: string; investorId: string; workerId: string; shareBps: number; capAmount: number };
export type Distribution = { txId: string; investorAmount: number; workerAmount: number; totalRepaid: number };

export async function deploySplit(client: Client, terms: SplitTerms): Promise<{ contractId: string; evmAddress: Hex; txId: string }> {
  const { abi, bytecode } = artifact();
  const constructor = abi.find((item) => item.type === "constructor");
  if (!constructor) throw new Error("RevenueSplit artifact has no constructor");
  const args = encodeAbiParameters(constructor.inputs, [
    evm(TokenId.fromString(terms.tokenId)),
    evm(AccountId.fromString(terms.investorId)),
    evm(AccountId.fromString(terms.workerId)),
    BigInt(terms.shareBps),
    BigInt(terms.capAmount),
  ]);
  client.setDefaultMaxTransactionFee(new Hbar(DEPLOY_MAX_FEE_HBAR));
  const response = await new ContractCreateFlow()
    .setBytecode(bytecode.slice(2))
    .setConstructorParameters(Buffer.from(args.slice(2), "hex"))
    .setGas(DEPLOY_GAS)
    .execute(client);
  const { contractId } = await response.getReceipt(client);
  if (!contractId) throw new Error("RevenueSplit deployment returned no contract ID");
  return { contractId: contractId.toString(), evmAddress: evm(contractId), txId: response.transactionId.toString() };
}

export async function distribute(client: Client, contractId: string): Promise<Distribution> {
  const { abi } = artifact();
  const response = await new ContractExecuteTransaction()
    .setContractId(ContractId.fromString(contractId))
    .setGas(DISTRIBUTE_GAS)
    .setFunctionParameters(Buffer.from(encodeFunctionData({ abi, functionName: "distribute" }).slice(2), "hex"))
    .execute(client);
  const record = await response.getRecord(client);
  // The token facade logs its own Transfer events too; only the split's logs use this ABI.
  for (const log of record.contractFunctionResult?.logs ?? []) {
    if (log.contractId.toString() !== contractId) continue;
    const event = decodeEventLog({ abi, data: bytesToHex(log.data), topics: log.topics.map((t) => bytesToHex(t)) as [Hex, ...Hex[]] });
    if (event.eventName !== "Distributed") continue;
    const { investorAmount, workerAmount, totalRepaid } = event.args as unknown as Record<string, bigint>;
    return {
      txId: response.transactionId.toString(),
      investorAmount: Number(investorAmount),
      workerAmount: Number(workerAmount),
      totalRepaid: Number(totalRepaid),
    };
  }
  throw new Error(`distribute() on ${contractId} emitted no Distributed event`);
}
