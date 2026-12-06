import { type Address, type Hex, isAddress, verifyMessage } from "viem";
import { z } from "zod";

// A human decision on a deal held by APPROVAL_THRESHOLD. Browser-safe, so the dashboard checks signatures too.

export const REJECTED_STATUS = "approval rejected";

export const ApprovalRequest = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  offerId: z.string(),
  reason: z.string().max(280),
  signature: z.string().regex(/^0x[0-9a-fA-F]+$/),
});
export type ApprovalRequest = z.infer<typeof ApprovalRequest>;

export type ApprovalTerms = { action: ApprovalRequest["action"]; offerId: string; ensName: string; amount: number; reason: string };

// Plain text, so a person signing it in a wallet can read exactly what they agree to.
export function approvalMessage(t: ApprovalTerms): string {
  return [
    "Agent Investor: decision on a held deal",
    `Action: ${t.action}`,
    `Offer: ${t.offerId}`,
    `Agent: ${t.ensName}`,
    `Amount: ${t.amount} tUSDC base units`,
    `Reason: ${t.reason}`,
  ].join("\n");
}

export async function signedByApprover(t: ApprovalTerms, signature: string, approver: string | null): Promise<boolean> {
  if (!approver || !isAddress(approver)) return false;
  try {
    return await verifyMessage({ address: approver as Address, message: approvalMessage(t), signature: signature as Hex });
  } catch {
    return false;
  }
}
