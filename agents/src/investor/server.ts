import express, { type Response } from "express";
import { ApprovalRequest, DealReady, INVESTOR, Pitch, WorkerReply, periodMs, readAccounts } from "@agent-investor/shared";
import { handleApproval } from "./approvals.ts";
import { handlePitch, handleReady, handleReply } from "./deals.ts";
import { monitorOnce } from "./monitor.ts";

// The monitor runs just after each period ends, once the mirror node has the period's last ledger entries.
const MONITOR_DELAY_MS = 30_000;

const app = express();
app.use(express.json());

async function answer(res: Response, work: () => Promise<unknown>): Promise<void> {
  try {
    const result = await work();
    if (result === null) res.status(404).json({ error: "Unknown or already answered offer" });
    else res.json(result);
  } catch (error) {
    console.error(`investor: ${(error as Error).message}`);
    res.status(500).json({ error: (error as Error).message });
  }
}

app.post("/pitch", async (req, res) => {
  const pitch = Pitch.safeParse(req.body);
  if (!pitch.success) {
    res.status(400).json({ error: "Expected { ensName, requestedAmount } with requestedAmount in tUSDC base units" });
    return;
  }
  await answer(res, () => handlePitch(pitch.data));
});

app.post("/respond", async (req, res) => {
  const reply = WorkerReply.safeParse(req.body);
  if (!reply.success) {
    res.status(400).json({ error: "Expected an ACCEPT, COUNTER or REJECT reply to an offer" });
    return;
  }
  await answer(res, () => handleReply(reply.data));
});

app.post("/deals/ready", async (req, res) => {
  const ready = DealReady.safeParse(req.body);
  if (!ready.success) {
    res.status(400).json({ error: "Expected { offerId }" });
    return;
  }
  await answer(res, () => handleReady(ready.data.offerId));
});

app.post("/approvals", async (req, res) => {
  const request = ApprovalRequest.safeParse(req.body);
  if (!request.success) {
    res.status(400).json({ error: "Expected { action: APPROVE | REJECT, offerId, reason, signature }" });
    return;
  }
  await answer(res, () => handleApproval(request.data));
});

async function monitor(): Promise<void> {
  console.log(`monitor: ${new Date().toISOString()}`);
  try {
    await monitorOnce();
  } catch (error) {
    console.error(`monitor: ${(error as Error).message}`);
  }
  setTimeout(monitor, periodMs - (Date.now() % periodMs) + MONITOR_DELAY_MS);
}

app.listen(INVESTOR.port, (error) => {
  if (error) throw error;
  console.log(`investor (${readAccounts().investor.id}) listening on http://localhost:${INVESTOR.port}`);
  void monitor();
});
