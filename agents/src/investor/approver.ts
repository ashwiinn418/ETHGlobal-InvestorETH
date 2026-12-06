import {
  type ApprovalRequest,
  type Deal,
  type DecisionMessage,
  agentTextKeys,
  ensRootName,
  resolveText,
  signedByApprover,
} from "@agent-investor/shared";

// Who may approve is whatever the investor's ENS approver record says right now, not a key this process holds.
export function approverAddress(): Promise<string | null> {
  return resolveText(`investor.${ensRootName()}`, agentTextKeys().approver);
}

export function checkDecision(deal: Deal, action: ApprovalRequest["action"], reason: string, signature: string, approver: string | null) {
  return signedByApprover({ action, offerId: deal.offerId, ensName: deal.ensName, amount: deal.amount, reason }, signature, approver);
}

// A held deal counts as approved only if an APPROVED message for it carries a signature from the current approver.
export async function verifiedApproval(deal: Deal, messages: DecisionMessage[]): Promise<boolean> {
  const approvals = messages.filter(
    (m): m is Extract<DecisionMessage, { type: "APPROVED" }> => m.type === "APPROVED" && m.offerId === deal.offerId,
  );
  if (!approvals.length) return false;
  const approver = await approverAddress();
  for (const m of approvals) {
    if (m.amount === deal.amount && (await checkDecision(deal, "APPROVE", m.reason, m.signature, approver))) return true;
  }
  return false;
}
