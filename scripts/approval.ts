import { privateKeyToAccount } from "viem/accounts";
import {
  type ApprovalRequest,
  DecisionMessage,
  InvestorReply,
  approvalMessage,
  dealsFrom,
  ensRootName,
  env,
  hashscanTx,
  readTopic,
  resolveAgent,
} from "@agent-investor/shared";

// A human at the investor signs a decision on a held deal with the approver key and sends it to the investor,
// which checks the signature against the approver address in its own ENS record before acting on it.
export async function sendDecision(action: ApprovalRequest["action"], offerId: string, reason: string): Promise<void> {
  const investor = await resolveAgent(`investor.${ensRootName()}`);
  if (!investor.url || !investor.hederaLedger) throw new Error(`${investor.name} has no url or ledger record`);

  const messages = (await readTopic(investor.hederaLedger)).flatMap((m) => {
    const message = DecisionMessage.safeParse(m.payload);
    return message.success ? [message.data] : [];
  });
  const deal = dealsFrom(messages).find((d) => d.offerId === offerId);
  if (!deal?.pendingApproval) throw new Error(`No deal ${offerId} is waiting for approval`);
  if (deal.approved || deal.declined) throw new Error(`Deal ${offerId} is already decided`);

  const approver = privateKeyToAccount(env("APPROVER_PRIVATE_KEY") as `0x${string}`);
  const terms = { action, offerId, ensName: deal.ensName, amount: deal.amount, reason };
  const signature = await approver.signMessage({ message: approvalMessage(terms) });
  console.log(`${approver.address} signs:\n${approvalMessage(terms)}\n`);

  const res = await fetch(`${investor.url}/approvals`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, offerId, reason, signature } satisfies ApprovalRequest),
  });
  if (!res.ok) throw new Error(`${investor.url}/approvals answered ${res.status}: ${await res.text()}`);
  const reply = InvestorReply.parse(await res.json());
  console.log(reply.status === "FUNDED" ? `FUNDED: tranche ${reply.tranche} paid, ${hashscanTx(reply.txId)}` : `${reply.status}: ${"reason" in reply ? reply.reason : ""}`);
}
