import type { Deal } from "@agent-investor/shared/deals";
import type { Tone } from "../components/Chip.tsx";
import type { ExplorerLink } from "../components/ExplorerLinks.tsx";
import type { Decision } from "../data/snapshot.ts";
import { shortAddress, shortName, tusdc } from "../lib/format.ts";
import { accountLink, contractLink, messageLink, sepoliaAddressLink, txLink } from "../lib/links.ts";

export type DecisionType = Decision["type"];

export const TYPE_TONE: Record<DecisionType, Tone> = {
  PITCH_RECEIVED: "neutral",
  AUDIT_PAID: "neutral",
  SCORED: "accent",
  DECISION: "accent",
  OFFER: "accent",
  COUNTER: "warn",
  ACCEPTED: "good",
  REJECTED: "bad",
  PENDING_APPROVAL: "warn",
  APPROVED: "good",
  APPROVAL_REJECTED: "bad",
  DEAL_OPENED: "good",
  TRANCHE_RELEASED: "accent",
  REPAYMENT: "good",
  FUNDING_STOPPED: "bad",
  DEFAULT_SUSPECTED: "warn",
  DEAL_CLOSED: "good",
};

const terms = (amount: number, sharePct: number, cap: number) => `${tusdc(amount)} tUSDC at ${sharePct}% to ${cap}x`;

// One line per message, plus the longer reason when the message carries one.
export function describe(m: Decision): { summary: string; detail?: string } {
  switch (m.type) {
    case "PITCH_RECEIVED":
      return { summary: `Asked for ${tusdc(m.requestedAmount)} tUSDC` };
    case "AUDIT_PAID":
      return { summary: `Paid ${shortName(m.auditor)} ${tusdc(m.price)} tUSDC for an audit` };
    case "SCORED":
      return {
        summary: `Score ${m.score}/100, tier ${m.tier}${m.hardReject.length ? `, ${m.hardReject.length} hard reject${m.hardReject.length > 1 ? "s" : ""}` : ""}`,
        detail: m.hardReject.join("; ") || undefined,
      };
    case "DECISION":
      return {
        summary: `${m.by === "llm" ? "LLM" : "Rules"} ${m.decision === "fund" ? `proposed ${terms(m.amount, m.sharePct, m.cap)}` : "rejected"}${
          m.clamped.length ? `, ${m.clamped.length} clamped by code` : ""
        }`,
        detail: m.reason,
      };
    case "OFFER":
      return { summary: `Round ${m.round}: ${terms(m.amount, m.sharePct, m.cap)}` };
    case "COUNTER":
      return { summary: `Countered with ${tusdc(m.amount)} tUSDC at ${m.sharePct}%` };
    case "ACCEPTED":
      return { summary: `Signed ${terms(m.amount, m.sharePct, m.cap)}` };
    case "REJECTED":
      return { summary: `Rejected by the ${m.by}`, detail: m.reason };
    case "PENDING_APPROVAL":
      return { summary: `${tusdc(m.amount)} tUSDC held above the ${tusdc(m.threshold)} tUSDC threshold`, detail: m.reason };
    case "APPROVED":
      return { summary: `Approved ${tusdc(m.amount)} tUSDC, signed by the approver ${shortAddress(m.signer)}`, detail: m.reason || undefined };
    case "APPROVAL_REJECTED":
      return { summary: `Rejected ${tusdc(m.amount)} tUSDC, signed by the approver ${shortAddress(m.signer)}`, detail: m.reason };
    case "DEAL_OPENED":
      return { summary: `Tier ${m.tier}: ${terms(m.amount, m.sharePct, m.cap)}, repaid up to ${tusdc(m.capAmount)} tUSDC` };
    case "TRANCHE_RELEASED":
      return { summary: `Tranche ${m.tranche}/${m.of}: ${tusdc(m.amount)} tUSDC to the compute vendor`, detail: m.reason };
    case "REPAYMENT":
      return { summary: `${tusdc(m.investorAmount)} tUSDC to the investor, ${tusdc(m.workerAmount)} to the worker` };
    case "FUNDING_STOPPED":
      return { summary: "Funding stopped", detail: m.reason };
    case "DEFAULT_SUSPECTED":
      return { summary: `Expected ${m.expected}, found ${m.found}`, detail: m.reason };
    case "DEAL_CLOSED":
      return { summary: `Closed at ${tusdc(m.totalRepaid)} of ${tusdc(m.capAmount)} tUSDC` };
  }
}

const HEDERA_ID = /^\d+\.\d+\.\d+$/;

// Every HashScan page a message points to: its transfer, contract, accounts, and the HCS message itself.
export function explorerLinks(m: Decision): ExplorerLink[] {
  const links: ExplorerLink[] = [];
  if ("txId" in m) links.push({ label: "Tx", href: txLink(m.txId) });
  if ("contractId" in m) links.push({ label: "Contract", href: contractLink(m.contractId) });
  if (m.type === "TRANCHE_RELEASED") links.push({ label: "Vendor", href: accountLink(m.to) });
  if (m.type === "APPROVED" || m.type === "APPROVAL_REJECTED") links.push({ label: "Approver", href: sepoliaAddressLink(m.signer) });
  if (m.type === "DEFAULT_SUSPECTED") {
    links.push({ label: "Contract", href: contractLink(m.expected) });
    if (HEDERA_ID.test(m.found)) links.push({ label: "New payTo", href: accountLink(m.found) });
  }
  links.push({ label: "Message", href: messageLink(m.consensusTimestamp) });
  return links;
}
export const offerIdOf = (m: Decision): string | undefined => ("offerId" in m ? m.offerId : undefined);

export function dealStatus(deal: Deal): { label: string; tone: Tone } {
  if (deal.closed) return { label: "Repaid", tone: "good" };
  if (deal.declined) return { label: "Rejected by approver", tone: "bad" };
  if (deal.stopped) return { label: "Stopped", tone: "bad" };
  if (deal.pendingApproval && !deal.approved) return { label: "Pending approval", tone: "warn" };
  return { label: "Open", tone: "accent" };
}
