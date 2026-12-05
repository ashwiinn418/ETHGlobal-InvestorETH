import {
  type AuditReport,
  LedgerEntry,
  RULES,
  agentTextKeys,
  env,
  getAccountInfo,
  getTokenTransfers,
  periodMs,
  readTopic,
  resolveAgent,
} from "@agent-investor/shared";

// A payer counts as a new wallet if it was created less than one period before its first payment.
const NEW_WALLET_WINDOW_MS = periodMs;
const MAX_NEW_WALLET_SHARE = 0.5;

const pct = (x: number) => `${Math.round(x * 100)}%`;

export async function audit(ensName: string): Promise<AuditReport> {
  const profile = await resolveAgent(ensName);
  const keys = agentTextKeys();
  const account = profile.hederaAccount;
  const ledgerTopic = profile.hederaLedger;
  if (!account || !ledgerTopic) throw new Error(`${ensName} has no ${keys.hederaAccount} or ${keys.hederaLedger} record`);

  const tokenId = env("USDC_TOKEN_ID");
  // Once funded, a worker's revenue is paid to its revenue-split contract (its ENS payTo) instead of its account.
  const receivers = [account, ...(profile.payTo ? [profile.payTo] : [])];
  const [messages, ...received] = await Promise.all([
    readTopic(ledgerTopic),
    ...receivers.map((id) => getTokenTransfers(id, tokenId)),
  ]);
  const transfers = received.flat();
  const parsed = messages.map((m) => LedgerEntry.safeParse(m.payload));
  const revenue = parsed.flatMap((p) => (p.success && p.data.type === "revenue" ? [p.data] : []));
  const malformed = parsed.filter((p) => !p.success).length;

  const onChain = new Map(transfers.map((t) => [t.txId, t]));
  const seen = new Set<string>();
  const mismatched = revenue.filter((e) => {
    const transfer = onChain.get(e.txId);
    const duplicate = seen.has(e.txId);
    seen.add(e.txId);
    return (
      duplicate ||
      !transfer ||
      e.token !== tokenId ||
      transfer.amount !== e.amount ||
      !transfer.counterparties.includes(e.counterparty)
    );
  }).length;

  const byPayer = new Map<string, { total: number; firstPaidMs: number }>();
  for (const e of revenue) {
    const payer = byPayer.get(e.counterparty) ?? { total: 0, firstPaidMs: Date.parse(e.ts) };
    payer.total += e.amount;
    payer.firstPaidMs = Math.min(payer.firstPaidMs, Date.parse(e.ts));
    byPayer.set(e.counterparty, payer);
  }
  const total = revenue.reduce((sum, e) => sum + e.amount, 0);
  const [first = 0, second = 0] = [...byPayer.values()].map((p) => p.total).sort((a, b) => b - a);
  const top2Share = total ? (first + second) / total : 0;

  const payers = await Promise.all(
    [...byPayer].map(async ([id, payer]) => {
      const [info, payerTransfers] = await Promise.all([getAccountInfo(id), getTokenTransfers(id, tokenId)]);
      const createdMs = Number(info.createdTimestamp) * 1000;
      return {
        id,
        total: payer.total,
        fundedByAgent: payerTransfers.some((t) => t.amount > 0 && t.counterparties.includes(account)),
        newWallet: payer.firstPaidMs - createdMs < NEW_WALLET_WINDOW_MS,
      };
    }),
  );
  const circularFunding = payers.filter((p) => p.fundedByAgent).map((p) => p.id);
  const newWalletShare = total ? payers.filter((p) => p.newWallet).reduce((sum, p) => sum + p.total, 0) / total : 0;

  const flags: string[] = [];
  if (!revenue.length) flags.push("Ledger has no revenue entries");
  if (malformed) flags.push(`${malformed} ledger message(s) are not valid ledger entries`);
  if (mismatched) flags.push(`${mismatched} of ${revenue.length} revenue entries have no matching tUSDC transfer on chain`);
  if (byPayer.size < RULES.minPayers) flags.push(`Only ${byPayer.size} unique payer(s)`);
  if (top2Share > RULES.maxTop2Share) flags.push(`Top 2 payers bring ${pct(top2Share)} of revenue`);
  if (circularFunding.length) {
    flags.push(`${circularFunding.length} payer(s) received tUSDC from the agent's own account (circular money)`);
  }
  if (newWalletShare > MAX_NEW_WALLET_SHARE) {
    flags.push(`${pct(newWalletShare)} of revenue comes from wallets created less than one period before paying`);
  }

  return {
    ensName: profile.name,
    hederaAccount: account,
    ledgerTopic,
    revenueEntries: revenue.length,
    ledgerMatchesChain: malformed === 0 && mismatched === 0,
    uniquePayers: byPayer.size,
    top2Share,
    circularFunding,
    newWalletShare,
    flags,
  };
}
