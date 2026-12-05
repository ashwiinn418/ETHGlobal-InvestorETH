import { type Client, TransferTransaction } from "@hiero-ledger/sdk";
import { LedgerEntry, periodOf, postMessage } from "@agent-investor/shared";
import type { Draw } from "./credit.ts";

export type Sale = {
  topicId: string;
  workerId: string;
  vendorId: string;
  tokenId: string;
  price: number;
  cost: number;
  payer: string;
  revenueTxId: string;
};

// Logs the sale, then its compute cost: drawn from the investor's prepaid credit if any is left, else paid now.
export async function recordSale(client: Client, sale: Sale, drawCredit: (cost: number) => Promise<Draw | null>): Promise<void> {
  const credit = await drawCredit(sale.cost);
  let costTxId = credit?.trancheTxId;
  if (!costTxId) {
    const payment = await new TransferTransaction()
      .addTokenTransfer(sale.tokenId, sale.workerId, -sale.cost)
      .addTokenTransfer(sale.tokenId, sale.vendorId, sale.cost)
      .execute(client);
    await payment.getReceipt(client);
    costTxId = payment.transactionId.toString();
  }

  const now = Date.now();
  const common = { token: sale.tokenId, ts: new Date(now).toISOString(), period: periodOf(now) };
  const entries = [
    { ...common, type: "revenue", amount: sale.price, counterparty: sale.payer, txId: sale.revenueTxId },
    {
      ...common,
      type: "cost",
      amount: sale.cost,
      counterparty: sale.vendorId,
      txId: costTxId,
      ...(credit ? { paidBy: "investor credit" } : {}),
    },
  ];
  await Promise.all(entries.map((entry) => postMessage(client, sale.topicId, LedgerEntry.parse(entry))));
}
