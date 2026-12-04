import {
  AccountCreateTransaction,
  Hbar,
  PrivateKey,
  TokenAssociateTransaction,
  TransferTransaction,
} from "@hiero-ledger/sdk";
import { env } from "../src/env.ts";
import { operatorClient } from "../src/hedera.ts";

const HBAR_FUNDING = 5;
const USDC_FUNDING = 100 * 10 ** 6;

const client = operatorClient();
const tokenId = env("USDC_TOKEN_ID");
const operatorId = env("OPERATOR_ID");
const buyerKey = PrivateKey.generateECDSA();

const created = await new AccountCreateTransaction()
  .setKeyWithoutAlias(buyerKey.publicKey)
  .setInitialBalance(new Hbar(HBAR_FUNDING))
  .execute(client);
const { accountId: buyerId } = await created.getReceipt(client);
if (!buyerId) throw new Error("Account creation returned no account ID");

const associate = await new TokenAssociateTransaction()
  .setAccountId(buyerId)
  .setTokenIds([tokenId])
  .freezeWith(client)
  .sign(buyerKey);
await (await associate.execute(client)).getReceipt(client);

const transfer = await new TransferTransaction()
  .addTokenTransfer(tokenId, operatorId, -USDC_FUNDING)
  .addTokenTransfer(tokenId, buyerId, USDC_FUNDING)
  .execute(client);
await transfer.getReceipt(client);
client.close();

console.log(`Buyer funded with ${HBAR_FUNDING} HBAR and 100 tUSDC.`);
console.log("Add to .env:");
console.log(`BUYER_ID=${buyerId}`);
console.log(`BUYER_KEY=0x${buyerKey.toStringRaw()}`);
