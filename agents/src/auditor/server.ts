import express from "express";
import { z } from "zod";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import {
  AUDITOR,
  LedgerEntry,
  clientFor,
  env,
  network,
  periodOf,
  postMessage,
  readAccounts,
  readTopics,
} from "@agent-investor/shared";
import { audit } from "./audit.ts";

const auditor = readAccounts().auditor;
const topicId = readTopics().ledgers.auditor;
const tokenId = env("USDC_TOKEN_ID");
const client = clientFor(auditor);
const Body = z.object({ ensName: z.string().min(3).max(255) });

const resourceServer = new x402ResourceServer(new HTTPFacilitatorClient({ url: env("X402_FACILITATOR_URL") }))
  .register("hedera:*", new ExactHederaScheme())
  .onVerifyFailure(async ({ error }) => console.error(`auditor: payment verification failed: ${error.message}`))
  .onSettleFailure(async ({ error }) => console.error(`auditor: settlement failed: ${error.message}`))
  .onAfterSettle(async ({ result }) => {
    if (!result.payer) throw new Error(`Settlement ${result.transaction} has no payer`);
    const now = Date.now();
    const entry: LedgerEntry = {
      type: "revenue",
      amount: AUDITOR.price,
      token: tokenId,
      counterparty: result.payer,
      txId: result.transaction,
      ts: new Date(now).toISOString(),
      period: periodOf(now),
    };
    await postMessage(client, topicId, LedgerEntry.parse(entry));
  });

const app = express();
app.use(express.json());
app.use(
  paymentMiddleware(
    {
      [`POST ${AUDITOR.path}`]: {
        accepts: {
          scheme: "exact",
          network,
          payTo: auditor.id,
          price: { amount: String(AUDITOR.price), asset: tokenId },
        },
        description: "Audit of an agent's revenue ledger against on-chain transfers",
        mimeType: "application/json",
      },
    },
    resourceServer,
  ),
);

app.post(AUDITOR.path, async (req, res) => {
  const body = Body.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: 'Expected JSON body with an "ensName" string' });
    return;
  }
  try {
    res.json(await audit(body.data.ensName));
  } catch (error) {
    res.status(422).json({ error: (error as Error).message });
  }
});

app.listen(AUDITOR.port, (error) => {
  if (error) throw error;
  console.log(`auditor (${auditor.id}) listening on http://localhost:${AUDITOR.port}${AUDITOR.path}`);
});
