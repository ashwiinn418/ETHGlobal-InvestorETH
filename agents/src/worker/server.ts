import express from "express";
import { z } from "zod";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { WORKERS, type WorkerName, clientFor, env, network, readAccounts, readTopics } from "@agent-investor/shared";
import { recordSale } from "./ledger.ts";
import { SERVICES } from "./services.ts";

const name = process.argv[2];
if (!name || !(name in WORKERS)) {
  throw new Error(`Usage: pnpm worker <${Object.keys(WORKERS).join("|")}>`);
}
const spec = WORKERS[name as WorkerName];
const service = SERVICES[name as WorkerName];

const accounts = readAccounts();
const worker = accounts[spec.account];
const topicId = readTopics().ledgers[spec.account];
const tokenId = env("USDC_TOKEN_ID");
const client = clientFor(worker);
const Body = z.object({ [spec.input]: z.string().min(1).max(4000) });

const resourceServer = new x402ResourceServer(
  new HTTPFacilitatorClient({ url: env("X402_FACILITATOR_URL") }),
)
  .register("hedera:*", new ExactHederaScheme())
  .onVerifyFailure(async ({ error }) => console.error(`${name}: payment verification failed: ${error.message}`))
  .onSettleFailure(async ({ error }) => console.error(`${name}: settlement failed: ${error.message}`))
  .onAfterSettle(async ({ result }) => {
    if (!result.payer) throw new Error(`Settlement ${result.transaction} has no payer`);
    await recordSale(client, {
      topicId,
      workerId: worker.id,
      vendorId: accounts.computeVendor.id,
      tokenId,
      price: spec.price,
      cost: spec.cost,
      payer: result.payer,
      revenueTxId: result.transaction,
    });
  });

const app = express();
app.use(express.json());
app.use(
  paymentMiddleware(
    {
      [`POST ${spec.path}`]: {
        accepts: {
          scheme: "exact",
          network,
          payTo: worker.id,
          price: { amount: String(spec.price), asset: tokenId },
        },
        description: `${name} AI service`,
        mimeType: "application/json",
      },
    },
    resourceServer,
  ),
);

app.post(spec.path, async (req, res) => {
  const body = Body.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: `Expected JSON body with a "${spec.input}" string` });
    return;
  }
  res.json(await service(body.data[spec.input] as string));
});

app.listen(spec.port, (error) => {
  if (error) throw error;
  console.log(`${name} (${worker.id}) listening on http://localhost:${spec.port}${spec.path}`);
});
