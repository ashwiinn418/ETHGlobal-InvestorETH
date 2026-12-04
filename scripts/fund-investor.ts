import { TransferTransaction } from "@hiero-ledger/sdk";
import { env, getTokenBalance, hashscanTx, operatorClient, readAccounts } from "@agent-investor/shared";

// The investor pays for audits now and funds agents in step 5; guardrails cap each deal at 20% of this balance.
const TARGET = 50_000_000; // 50 tUSDC

const investor = readAccounts().investor;
const tokenId = env("USDC_TOKEN_ID");
const balance = await getTokenBalance(investor.id, tokenId);

if (balance >= TARGET) {
  console.log(`Investor ${investor.id} holds ${balance / 1e6} tUSDC; nothing to do.`);
} else {
  const client = operatorClient();
  const amount = TARGET - balance;
  const response = await new TransferTransaction()
    .addTokenTransfer(tokenId, env("OPERATOR_ID"), -amount)
    .addTokenTransfer(tokenId, investor.id, amount)
    .execute(client);
  await response.getReceipt(client);
  client.close();
  console.log(`Sent ${amount / 1e6} tUSDC to investor ${investor.id}: ${hashscanTx(response.transactionId.toString())}`);
}
