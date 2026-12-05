import type { Deal } from "@agent-investor/shared/deals";
import { Link, useParams } from "react-router";
import Chip from "../../components/Chip.tsx";
import IdValue from "../../components/IdValue.tsx";
import Panel from "../../components/Panel.tsx";
import Progress from "../../components/Progress.tsx";
import Stat from "../../components/Stat.tsx";
import { EmptyState, SkeletonRows } from "../../components/States.tsx";
import type { Snapshot } from "../../data/snapshot.ts";
import { pct, shortName, tusdc } from "../../lib/format.ts";
import { contractLink } from "../../lib/links.ts";
import { DecisionList } from "../DecisionRow.tsx";
import { Live, PageHeader } from "../Live.tsx";
import { dealHistory } from "../derive.ts";
import { dealStatus } from "../messages.ts";

function Body({ deal, data }: { deal: Deal; data: Snapshot }) {
  const history = dealHistory(data.decisions, deal);
  const released = deal.tranches.reduce((sum, a) => sum + a, 0);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Amount" value={tusdc(deal.amount)} unit="tUSDC" foot={`Tier ${deal.tier}`} />
        <Stat label="Revenue share" value={`${deal.sharePct}%`} foot={`Until ${deal.cap}x is repaid`} />
        <Stat label="Released" value={tusdc(released)} unit="tUSDC" foot={`${deal.tranches.length} tranche${deal.tranches.length === 1 ? "" : "s"} to compute credit`} />
        <Stat label="Repaid" value={tusdc(deal.totalRepaid)} unit="tUSDC" foot={`${pct(deal.capAmount ? deal.totalRepaid / deal.capAmount : 0)} of the ${tusdc(deal.capAmount)} cap`} />
      </div>

      <Panel title="Progress to cap">
        <div className="space-y-2">
          <Progress value={deal.totalRepaid} max={deal.capAmount} color="var(--color-repay)" label="Repaid toward cap" />
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-muted">
            <span className="num">
              {tusdc(deal.totalRepaid)} of {tusdc(deal.capAmount)} tUSDC
            </span>
            <span className="flex min-w-0 items-center gap-2">
              Split contract <IdValue value={deal.contractId} href={contractLink(deal.contractId)} />
            </span>
          </div>
        </div>
      </Panel>

      <Panel title="Deal history" description="The pitch, audit and scoring that led to this deal, then every message about the offer." bodyClassName="">
        {history.length ? (
          <DecisionList messages={history} showAgent={false} />
        ) : (
          <EmptyState title="No messages for this deal" />
        )}
      </Panel>
    </div>
  );
}

export default function DealDetail() {
  const { id = "" } = useParams();
  return (
    <Live
      skeleton={
        <>
          <PageHeader title="Deal" />
          <Panel>
            <SkeletonRows rows={8} />
          </Panel>
        </>
      }
    >
      {(data) => {
        const deal = data.deals.find((d) => d.offerId === id);
        if (!deal) {
          return (
            <Panel>
              <EmptyState title="Deal not found">No DEAL_OPENED message on the decisions topic has this offer ID.</EmptyState>
            </Panel>
          );
        }
        const status = dealStatus(deal);
        return (
          <>
            <PageHeader
              title={
                <>
                  Deal with{" "}
                  <Link to={`/dashboard/agents/${shortName(deal.ensName)}`} className="hover:text-accent-ink">
                    {shortName(deal.ensName)}
                  </Link>
                </>
              }
              description={<IdValue value={deal.offerId} />}
            >
              <div className="flex gap-1.5">
                <Chip>tier {deal.tier}</Chip>
                <Chip tone={status.tone}>{status.label}</Chip>
              </div>
            </PageHeader>
            <Body deal={deal} data={data} />
          </>
        );
      }}
    </Live>
  );
}
