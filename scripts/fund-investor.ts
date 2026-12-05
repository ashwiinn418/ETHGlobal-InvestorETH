import { Hbar, TransferTransaction } from "@hiero-ledger/sdk";
import { env, getTokenBalance, hashscanTx, mirrorGet, operatorClient, readAccounts } from "@agent-investor/shared";

// The investor pays for audits and funds agents in tUSDC (guardrails cap each deal at 20% of it),
// and pays HBAR to deploy a split contract per deal and call distribute() every period.
const TARGET_TUSDC = 50_000_000; // 50 tUSDC
const TARGET_HBAR = 150; // each split deployment costs about 35 HBAR

const investor = readAccounts().investor;
const tokenId = env("USDC_TOKEN_ID");
const tusdc = await getTokenBalance(investor.id, tokenId);
const { balance } = await mirrorGet<{ balance: { balance: number } }>(`/api/v1/accounts/${investor.id}`);
const hbar = balance.balance / 1e8;

const tx = new TransferTransaction();
if (tusdc < TARGET_TUSDC) {
  tx.addTokenTransfer(tokenId, env("OPERATOR_ID"), -(TARGET_TUSDC - tusdc)).addTokenTransfer(tokenId, investor.id, TARGET_TUSDC - tusdc);
}
if (hbar < TARGET_HBAR) {
  const missing = Hbar.fromTinybars(Math.ceil((TARGET_HBAR - hbar) * 1e8));
  tx.addHbarTransfer(env("OPERATOR_ID"), missing.negated()).addHbarTransfer(investor.id, missing);
}

if (tusdc >= TARGET_TUSDC && hbar >= TARGET_HBAR) {
  console.log(`Investor ${investor.id} holds ${tusdc / 1e6} tUSDC and ${hbar} HBAR; nothing to do.`);
} else {
  const client = operatorClient();
  const response = await tx.execute(client);
  await response.getReceipt(client);
  client.close();
  console.log(`Topped investor ${investor.id} up to ${TARGET_TUSDC / 1e6} tUSDC and ${TARGET_HBAR} HBAR: ${hashscanTx(response.transactionId.toString())}`);
}
