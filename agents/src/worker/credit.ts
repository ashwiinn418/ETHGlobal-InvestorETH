import { DecisionMessage, LedgerEntry, ensRootName, readTopic, resolveAgent } from "@agent-investor/shared";

export type Draw = { trancheTxId: string };

// Prepaid compute credit: tranches the investor paid the compute vendor for this worker, read from the
// investor's decisions topic, minus what this worker has already drawn (its own ledger's credit-paid costs).
export function creditLine(ensName: string, ledgerTopic: string) {
  let decisionsTopic: string | undefined;
  let drawn: number | undefined;

  return async function draw(cost: number): Promise<Draw | null> {
    if (!decisionsTopic) {
      const investor = await resolveAgent(`investor.${ensRootName()}`);
      if (!investor.hederaLedger) throw new Error(`${investor.name} has no ledger topic record`);
      decisionsTopic = investor.hederaLedger;
    }
    const [decisions, ledger] = await Promise.all([readTopic(decisionsTopic), drawn === undefined ? readTopic(ledgerTopic) : []]);
    const tranches = decisions.flatMap((m) => {
      const message = DecisionMessage.safeParse(m.payload);
      return message.success && message.data.type === "TRANCHE_RELEASED" && message.data.ensName === ensName ? [message.data] : [];
    });
    drawn ??= ledger.reduce((sum, m) => {
      const entry = LedgerEntry.safeParse(m.payload);
      return entry.success && entry.data.paidBy === "investor credit" ? sum + entry.data.amount : sum;
    }, 0);

    // Checked and updated without awaiting, so concurrent sales cannot draw the same credit twice.
    const granted = tranches.reduce((sum, t) => sum + t.amount, 0);
    const latest = tranches.at(-1);
    if (!latest || granted - drawn < cost) return null;
    drawn += cost;
    return { trancheTxId: latest.txId };
  };
}
