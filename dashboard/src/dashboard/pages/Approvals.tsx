import { BadgeCheck, ShieldAlert } from "lucide-react";
import { Link } from "react-router";
import { agentTextKeysFor } from "@agent-investor/shared/records";
import Chip from "../../components/Chip.tsx";
import CommandLine from "../../components/CommandLine.tsx";
import ExplorerLinks from "../../components/ExplorerLinks.tsx";
import Panel from "../../components/Panel.tsx";
import { EmptyState, SkeletonRows } from "../../components/States.tsx";
import { config } from "../../data/config.ts";
import type { Snapshot } from "../../data/snapshot.ts";
import { fullTime, shortName, timeAgo, toMs, tusdc } from "../../lib/format.ts";
import { sepoliaAddressLink } from "../../lib/links.ts";
import DecisionRow from "../DecisionRow.tsx";
import { Live, PageHeader } from "../Live.tsx";
import { newestFirst } from "../derive.ts";

const approverKey = agentTextKeysFor(config.ensRootName).approver;
const script = (action: "approve" | "reject", offerId: string) =>
  `pnpm --filter @agent-investor/scripts run ${action} ${offerId}${action === "reject" ? " <reason>" : ""}`;

function Verified({ valid }: { valid: boolean }) {
  const Icon = valid ? BadgeCheck : ShieldAlert;
  return (
    <p className={`mt-1.5 flex items-center gap-1.5 text-[12px] ${valid ? "text-good" : "text-bad"}`}>
      <Icon className="size-3.5" strokeWidth={1.75} />
      {valid ? "Signature checked in this browser against the approver record" : "Signature does not match the approver record"}
    </p>
  );
}

function Body({ data }: { data: Snapshot }) {
  const waiting = data.deals.filter((d) => d.pendingApproval && !d.approved && !d.declined && !d.stopped && !d.closed);
  const holds = data.decisions.filter((m) => m.type === "PENDING_APPROVAL");
  const decided = newestFirst(data.decisions.filter((m) => m.type === "APPROVED" || m.type === "APPROVAL_REJECTED"));

  return (
    <div className="space-y-6">
      {waiting.length > 0 && (
        <Panel title="Waiting for a human" description="The browser is read-only. The approver signs from a terminal at the repo root." bodyClassName="">
          <ul>
            {waiting.map((deal) => {
              const hold = holds.findLast((m) => m.type === "PENDING_APPROVAL" && m.offerId === deal.offerId);
              return (
                <li key={deal.offerId} className="space-y-3 border-b border-line px-5 py-4 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/dashboard/deals/${deal.offerId}`} className="text-[15px] font-medium hover:text-accent-ink">
                        {shortName(deal.ensName)} · {tusdc(deal.amount)} tUSDC
                      </Link>
                      {hold?.type === "PENDING_APPROVAL" && (
                        <p className="mt-1 text-[12.5px] text-muted">
                          Above the {tusdc(hold.threshold)} tUSDC threshold ·{" "}
                          <span className="num" title={fullTime(toMs(hold.consensusTimestamp))}>
                            held {timeAgo(toMs(hold.consensusTimestamp))}
                          </span>
                        </p>
                      )}
                    </div>
                    <Chip tone="warn">Pending approval</Chip>
                  </div>
                  <CommandLine command={script("approve", deal.offerId)} />
                  <CommandLine command={script("reject", deal.offerId)} />
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <Panel
        title="Decisions"
        description={
          waiting.length
            ? "Signed by the approver. An approval releases the tranche at once; a rejection closes the deal."
            : "Nothing is waiting right now. Deals above APPROVAL_THRESHOLD appear above this list with the commands to approve or reject."
        }
        bodyClassName=""
      >
        {decided.length ? (
          <ul>
            {decided.map((m) => (
              <DecisionRow key={m.seq} message={m} extra={<Verified valid={data.signatureValid[m.seq] ?? false} />} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No decisions yet" />
        )}
      </Panel>

      <Panel title="Approver" description={`Only a signature from the address in investor.${config.ensRootName}'s ${approverKey} record can approve or reject a held deal. The investor's own key cannot.`}>
        {data.approver ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <code className="num min-w-0 text-[13px] break-all text-fg/90">{data.approver}</code>
            <ExplorerLinks links={[{ label: "Etherscan", href: sepoliaAddressLink(data.approver) }]} />
          </div>
        ) : (
          <EmptyState title="No approver record">Held deals cannot be approved until the ENS setup script sets one.</EmptyState>
        )}
      </Panel>
    </div>
  );
}

export default function Approvals() {
  return (
    <>
      <PageHeader
        title="Approvals"
        description="Large deals need a human. Code holds the transfer until the approver named on ENS signs a decision, and checks that signature again before paying."
      />
      <Live
        skeleton={
          <Panel title="Decisions">
            <SkeletonRows rows={3} />
          </Panel>
        }
      >
        {(data) => <Body data={data} />}
      </Live>
    </>
  );
}
