import { BaseError, ContractFunctionRevertedError } from "viem";
import {
  type AgentProfile,
  agentTextKeys,
  ensRootName,
  etherscanTx,
  readAccounts,
  resolveAgent,
  setFundingStatus,
  writeText,
} from "@agent-investor/shared";

const LABELS = ["investor", "auditor", "researchbot", "signalbot", "rentdata"];

function print(profile: AgentProfile): void {
  console.log(`\n${profile.name}`);
  for (const [field, value] of Object.entries(profile)) {
    if (field === "name") continue;
    const shown = Array.isArray(value) ? value.join(", ") || "-" : (value ?? "-");
    console.log(`  ${field.padEnd(18)} ${String(shown).replaceAll("\n", "\n                     ")}`);
  }
}

function revertReason(error: unknown): string {
  if (error instanceof BaseError) {
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (reverted instanceof ContractFunctionRevertedError) return reverted.data?.errorName ?? reverted.shortMessage;
    return error.shortMessage;
  }
  throw error;
}

const root = ensRootName();
for (const label of LABELS) print(await resolveAgent(`${label}.${root}`));

const target = `researchbot.${root}`;
const keys = agentTextKeys();
const status = `under-review ${new Date().toISOString()}`;

console.log(`\nInvestor writes ${keys.fundingStatus} on ${target}`);
const hash = await setFundingStatus(target, status);
const readBack = (await resolveAgent(target)).fundingStatus;
if (readBack !== status) throw new Error(`Read back "${readBack}", expected "${status}"`);
console.log(`  allowed: ${etherscanTx(hash)}`);
console.log(`  read back by name: "${readBack}"`);

console.log(`\nInvestor tries to write ${keys.description} on ${target}`);
let rejected: string | undefined;
try {
  await writeText(readAccounts().investor.key, target, keys.description, "overwritten by investor");
} catch (error) {
  rejected = revertReason(error);
}
if (!rejected) throw new Error("Out-of-scope write succeeded; the investor's permission is not scoped");
console.log(`  rejected: ${rejected}`);
