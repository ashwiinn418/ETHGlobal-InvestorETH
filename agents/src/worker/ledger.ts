import { type Client, TransferTransaction } from "@hiero-ledger/sdk";
import { LedgerEntry, periodOf, postMessage } from "@agent-investor/shared";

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

export async function recordSale(client: Client, sale: Sale): Promise<void> {
  const payment = await new TransferTransaction()
    .addTokenTransfer(sale.tokenId, sale.workerId, -sale.cost)
    .addTokenTransfer(sale.tokenId, sale.vendorId, sale.cost)
    .execute(client);
  await payment.getReceipt(client);

  const now = Date.now();
  const common = { token: sale.tokenId, ts: new Date(now).toISOString(), period: periodOf(now) };
  const entries = [
    { ...common, type: "revenue", amount: sale.price, counterparty: sale.payer, txId: sale.revenueTxId },
    { ...common, type: "cost", amount: sale.cost, counterparty: sale.vendorId, txId: payment.transactionId.toString() },
  ];
  await Promise.all(entries.map((entry) => postMessage(client, sale.topicId, LedgerEntry.parse(entry))));
}
