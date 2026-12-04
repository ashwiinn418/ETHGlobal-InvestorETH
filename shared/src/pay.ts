import { PrivateKey } from "@hiero-ledger/sdk";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { env } from "./env.ts";
import { type KeyPair, network } from "./hedera.ts";

function payingClient(payer: KeyPair, maxAmount: number): x402HTTPClient {
  const signer = createClientHederaSigner(payer.id, PrivateKey.fromStringECDSA(payer.key), { network });
  return new x402HTTPClient(
    new x402Client()
      .register("hedera:*", new ExactHederaScheme(signer))
      .setSpendControls({
        allowedAssets: [{ network, asset: env("USDC_TOKEN_ID"), maxAmountPerPayment: String(maxAmount) }],
      }),
  );
}

// POSTs to an x402 endpoint, paying in tUSDC up to maxAmount base units. Returns the response body, amount paid and settlement tx ID.
export async function paidPost(payer: KeyPair, url: string, body: object, maxAmount: number) {
  const request = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  const unpaid = await fetch(url, request);
  if (unpaid.status !== 402) throw new Error(`Expected 402 from ${url}, got ${unpaid.status}`);

  const client = payingClient(payer, maxAmount);
  const required = client.getPaymentRequiredResponse((name) => unpaid.headers.get(name), await unpaid.json());
  const payment = await client.createPaymentPayload(required);
  const paid = await fetch(url, {
    ...request,
    headers: { ...request.headers, ...client.encodePaymentSignatureHeader(payment) },
  });
  if (!paid.ok) throw new Error(`Paid call to ${url} failed: ${paid.status} ${await paid.text()}`);
  const { transaction } = client.getPaymentSettleResponse((name) => paid.headers.get(name));
  return { body: (await paid.json()) as unknown, amount: Number(payment.accepted.amount), txId: transaction };
}
