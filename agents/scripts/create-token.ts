import { TokenCreateTransaction } from "@hiero-ledger/sdk";
import { env } from "../src/env.ts";
import { operatorClient } from "../src/hedera.ts";

const DECIMALS = 6;
const INITIAL_SUPPLY = 1_000_000 * 10 ** DECIMALS;

const client = operatorClient();

const response = await new TokenCreateTransaction()
  .setTokenName("Test USDC")
  .setTokenSymbol("tUSDC")
  .setDecimals(DECIMALS)
  .setInitialSupply(INITIAL_SUPPLY)
  .setTreasuryAccountId(env("OPERATOR_ID"))
  .execute(client);
const { tokenId } = await response.getReceipt(client);
client.close();

console.log(`Created tUSDC: ${tokenId}`);
console.log(`Add to .env: USDC_TOKEN_ID=${tokenId}`);
