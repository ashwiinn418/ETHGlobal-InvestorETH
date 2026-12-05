import { Link } from "react-router";
import Chip from "../../components/Chip.tsx";
import CommandLine from "../../components/CommandLine.tsx";
import Panel from "../../components/Panel.tsx";
import { EmptyState, SkeletonRows } from "../../components/States.tsx";
import type { Snapshot } from "../../data/snapshot.ts";
import { fullTime, shortName, timeAgo, toMs, tusdc } from "../../lib/format.ts";
import { DecisionList } from "../DecisionRow.tsx";
import { Live, PageHeader } from "../Live.tsx";
import { newestFirst, ofType } from "../derive.ts";

const approveCommand = (offerId: string) => `pnpm --filter @agent-investor/scripts approve ${offerId}`;

function Body({ data }: { data: Snapshot }) {
  const waiting = data.deals.filter((d) => d.pendingApproval && !d.approved && !d.stopped && !d.closed);
  const holds = ofType(data.decisions, "PENDING_APPROVAL");
  const approvals = newestFirst(ofType(data.decisions, "APPROVED"));

  return (
    <div className="space-y-6">
      <Panel title="Waiting for a human" description="The browser is read-only. Approve from a terminal at the repo root with the investor's key." bodyClassName="">
        {waiting.length ? (
          <ul>
            {waiting.map((deal) => {
              const hold = holds.findLast((m) => m.offerId === deal.offerId);
              return (
                <li key={deal.offerId} className="space-y-3 border-b border-line px-5 py-4 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/dashboard/deals/${deal.offerId}`} className="text-[15px] font-medium hover:text-accent-ink">
                        {shortName(deal.ensName)} · {tusdc(deal.amount)} tUSDC
                      </Link>
                      {hold && (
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
                  <CommandLine command={approveCommand(deal.offerId)} />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState title="Nothing is waiting">
            Deals above APPROVAL_THRESHOLD stop here until someone runs the approve script. The next tranche is released at the monitor's next run.
          </EmptyState>
        )}
      </Panel>

      <Panel title="Approved" bodyClassName="">
        {approvals.length ? (
          <DecisionList messages={approvals} />
        ) : (
          <EmptyState title="No approvals yet" />
        )}
      </Panel>
    </div>
  );
}

export default function Approvals() {
  return (
    <>
      <PageHeader title="Approvals" description="Large deals need a human. Code holds the transfer until an APPROVED message for that offer is on the decisions topic." />
      <Live
        skeleton={
          <Panel title="Waiting for a human">
            <SkeletonRows rows={3} />
          </Panel>
        }
      >
        {(data) => <Body data={data} />}
      </Live>
    </>
  );
}
