import { PrivateKey } from "@hiero-ledger/sdk";
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { createClientHederaSigner } from "@x402/hedera";
import { ExactHederaScheme } from "@x402/hedera/exact/client";
import { env } from "../src/env.ts";
import { hashscanTx, network } from "../src/hedera.ts";

const SUMMARY_URL = "http://localhost:4021/summary";
const MAX_PAYMENT = "1000000"; // 1 tUSDC (6 decimals)

const signer = createClientHederaSigner(
  env("BUYER_ID"),
  PrivateKey.fromStringECDSA(env("BUYER_KEY")),
  { network },
);
const client = new x402HTTPClient(
  new x402Client()
    .register("hedera:*", new ExactHederaScheme(signer))
    .setSpendControls({
      allowedAssets: [{ network, asset: env("USDC_TOKEN_ID"), maxAmountPerPayment: MAX_PAYMENT }],
    }),
);

const unpaid = await fetch(SUMMARY_URL);
if (unpaid.status !== 402) throw new Error(`Expected 402, got ${unpaid.status}`);
const body: unknown = await unpaid.json();
const paymentRequired = client.getPaymentRequiredResponse((name) => unpaid.headers.get(name), body);

const payment = await client.createPaymentPayload(paymentRequired);
const paid = await fetch(SUMMARY_URL, { headers: client.encodePaymentSignatureHeader(payment) });
if (!paid.ok) throw new Error(`Paid request failed: ${paid.status} ${await paid.text()}`);

const settlement = client.getPaymentSettleResponse((name) => paid.headers.get(name));

console.log("Response:", await paid.json());
console.log("Settlement tx:", settlement.transaction);
console.log("HashScan:", hashscanTx(settlement.transaction));
