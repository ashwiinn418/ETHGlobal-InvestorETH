import { type ApprovalRequest, type InvestorReply, REJECTED_STATUS, setFundingStatus } from "@agent-investor/shared";
import { approverAddress, checkDecision } from "./approver.ts";
import { readDeals, serially } from "./book.ts";
import { releaseTranche } from "./fund.ts";
import { logDecision } from "./log.ts";

// A human's signed decision on a held deal. Only a signature from the investor's ENS approver counts; anything
// else is refused without touching the decisions topic. Returns null for an unknown or already decided deal.
export function handleApproval(request: ApprovalRequest): Promise<InvestorReply | null> {
  return serially(async () => {
    const { deals } = await readDeals();
    const deal = deals.find((d) => d.offerId === request.offerId);
    if (!deal || !deal.pendingApproval || deal.approved || deal.declined || deal.stopped) return null;

    const approver = await approverAddress();
    if (!(await checkDecision(deal, request.action, request.reason, request.signature, approver))) {
      return { status: "REJECTED", reason: `Signature is not from the approver in the investor's ENS record (${approver ?? "no record"})` };
    }
    const signed = { ensName: deal.ensName, offerId: deal.offerId, amount: deal.amount, reason: request.reason, signer: approver!, signature: request.signature };

    if (request.action === "REJECT") {
      await logDecision({ type: "APPROVAL_REJECTED", ...signed });
      await setFundingStatus(deal.ensName, REJECTED_STATUS);
      return { status: "REJECTED", reason: request.reason };
    }
    await logDecision({ type: "APPROVED", ...signed });
    const { deals: after, messages } = await readDeals();
    return releaseTranche(after.find((d) => d.offerId === deal.offerId)!, messages, `Approved by ${approver}`);
  });
}
