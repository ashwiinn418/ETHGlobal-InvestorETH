import express from "express";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { env } from "../env.ts";
import { network } from "../hedera.ts";

const PORT = 4021;
const PRICE = "10000"; // 0.01 tUSDC (6 decimals)

const facilitator = new HTTPFacilitatorClient({ url: env("X402_FACILITATOR_URL") });
const resourceServer = new x402ResourceServer(facilitator).register(
  "hedera:*",
  new ExactHederaScheme(),
);

const app = express();

app.use(
  paymentMiddleware(
    {
      "GET /summary": {
        accepts: {
          scheme: "exact",
          network,
          payTo: env("OPERATOR_ID"),
          price: { amount: PRICE, asset: env("USDC_TOKEN_ID") },
        },
        description: "Text summary from a paid agent",
        mimeType: "application/json",
      },
    },
    resourceServer,
  ),
);

app.get("/summary", (_req, res) => {
  res.json({ summary: "hello from a paid agent" });
});

app.listen(PORT, () => console.log(`Worker listening on http://localhost:${PORT}`));
