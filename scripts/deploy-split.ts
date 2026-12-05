import { WORKERS, type WorkerName, clientFor, deploySplit, env, hashscanTx, readAccounts } from "@agent-investor/shared";

// Usage: pnpm deploy-split <worker> <sharePct> <capTusdc>. The investor deploys a split for one deal.
const [name, sharePct, capTusdc] = process.argv.slice(2);
if (!name || !(name in WORKERS) || !(Number(sharePct) > 0) || !(Number(capTusdc) > 0)) {
  throw new Error(`Usage: pnpm deploy-split <${Object.keys(WORKERS).join("|")}> <sharePct> <capTusdc>`);
}

const accounts = readAccounts();
const client = clientFor(accounts.investor);
const split = await deploySplit(client, {
  tokenId: env("USDC_TOKEN_ID"),
  investorId: accounts.investor.id,
  workerId: accounts[WORKERS[name as WorkerName].account].id,
  shareBps: Math.round(Number(sharePct) * 100),
  capAmount: Math.round(Number(capTusdc) * 1e6),
});
client.close();

console.log(`RevenueSplit ${split.contractId} (${split.evmAddress})`);
console.log(`  contract: https://hashscan.io/${env("HEDERA_NETWORK")}/contract/${split.contractId}`);
console.log(`  deploy:   ${hashscanTx(split.txId)}`);
