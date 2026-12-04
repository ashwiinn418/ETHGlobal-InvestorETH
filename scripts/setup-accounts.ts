import { existsSync } from "node:fs";
import {
  AccountCreateTransaction,
  type Client,
  Hbar,
  PrivateKey,
  TokenAssociateTransaction,
  TransferTransaction,
} from "@hiero-ledger/sdk";
import { ACCOUNTS_FILE, type Accounts, type KeyPair, env, operatorClient, writeLocal } from "@agent-investor/shared";

const PAYER_COUNT = 15;
const TUSDC = 10 ** 6;

type Funding = { hbar: number; tusdc: number };

const FUNDING = {
  investor: { hbar: 10, tusdc: 0 },
  auditor: { hbar: 5, tusdc: 0 },
  computeVendor: { hbar: 2, tusdc: 0 },
  workerA: { hbar: 10, tusdc: 10 },
  workerB: { hbar: 10, tusdc: 10 },
  workerC: { hbar: 10, tusdc: 10 },
  payer: { hbar: 2, tusdc: 20 },
} satisfies Record<string, Funding>;

async function createAccount(client: Client, funding: Funding): Promise<KeyPair> {
  const key = PrivateKey.generateECDSA();
  const tokenId = env("USDC_TOKEN_ID");

  const created = await new AccountCreateTransaction()
    .setKeyWithoutAlias(key.publicKey)
    .setInitialBalance(new Hbar(funding.hbar))
    .execute(client);
  const { accountId } = await created.getReceipt(client);
  if (!accountId) throw new Error("Account creation returned no account ID");

  const associate = await new TokenAssociateTransaction()
    .setAccountId(accountId)
    .setTokenIds([tokenId])
    .freezeWith(client)
    .sign(key);
  await (await associate.execute(client)).getReceipt(client);

  if (funding.tusdc > 0) {
    const amount = funding.tusdc * TUSDC;
    const transfer = await new TransferTransaction()
      .addTokenTransfer(tokenId, env("OPERATOR_ID"), -amount)
      .addTokenTransfer(tokenId, accountId, amount)
      .execute(client);
    await transfer.getReceipt(client);
  }

  return { id: accountId.toString(), key: `0x${key.toStringRaw()}` };
}

if (existsSync(ACCOUNTS_FILE)) {
  console.log("accounts.local.json already exists — skipping.");
} else {
  const client = operatorClient();
  const [investor, auditor, computeVendor, workerA, workerB, workerC, ...payers] = await Promise.all([
    createAccount(client, FUNDING.investor),
    createAccount(client, FUNDING.auditor),
    createAccount(client, FUNDING.computeVendor),
    createAccount(client, FUNDING.workerA),
    createAccount(client, FUNDING.workerB),
    createAccount(client, FUNDING.workerC),
    ...Array.from({ length: PAYER_COUNT }, () => createAccount(client, FUNDING.payer)),
  ]);
  client.close();

  const accounts: Accounts = { investor, auditor, computeVendor, workerA, workerB, workerC, payers };
  writeLocal(ACCOUNTS_FILE, accounts);

  console.log(`Created ${6 + payers.length} accounts:`);
  for (const [name, account] of Object.entries(accounts)) {
    if (name !== "payers") console.log(`  ${name.padEnd(14)} ${(account as KeyPair).id}`);
  }
  console.log(`  payers         ${payers.map((p) => p.id).join(", ")}`);
}
