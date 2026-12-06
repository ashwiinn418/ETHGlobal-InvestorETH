import { existsSync, readFileSync } from "node:fs";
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
  workerD: { hbar: 10, tusdc: 2 },
  workerE: { hbar: 10, tusdc: 2 },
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

// Creates only the accounts missing from accounts.local.json; existing keys are never replaced.
const existing: Partial<Accounts> = existsSync(ACCOUNTS_FILE) ? JSON.parse(readFileSync(ACCOUNTS_FILE, "utf8")) : {};
const client = operatorClient();
const ensure = (name: Exclude<keyof Accounts, "payers">) => {
  const current = existing[name];
  if (current) return Promise.resolve(current);
  return createAccount(client, FUNDING[name]).then((account) => {
    console.log(`  created ${name.padEnd(14)} ${account.id}`);
    return account;
  });
};

const [investor, auditor, computeVendor, workerA, workerB, workerC, workerD, workerE, payers] = await Promise.all([
  ensure("investor"),
  ensure("auditor"),
  ensure("computeVendor"),
  ensure("workerA"),
  ensure("workerB"),
  ensure("workerC"),
  ensure("workerD"),
  ensure("workerE"),
  existing.payers ?? Promise.all(Array.from({ length: PAYER_COUNT }, () => createAccount(client, FUNDING.payer))),
]);
client.close();

const accounts: Accounts = { investor, auditor, computeVendor, workerA, workerB, workerC, workerD, workerE, payers };
writeLocal(ACCOUNTS_FILE, accounts);
for (const [name, account] of Object.entries(accounts)) {
  if (name !== "payers") console.log(`  ${name.padEnd(14)} ${(account as KeyPair).id}`);
}
console.log(`  payers         ${payers.map((p) => p.id).join(", ")}`);
