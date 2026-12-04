import express, { type Response } from "express";
import { INVESTOR, Pitch, WorkerReply, readAccounts } from "@agent-investor/shared";
import { handlePitch, handleReply } from "./deals.ts";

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

app.listen(INVESTOR.port, (error) => {
  if (error) throw error;
  console.log(`investor (${readAccounts().investor.id}) listening on http://localhost:${INVESTOR.port}`);
});
