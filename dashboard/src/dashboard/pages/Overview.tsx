import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import IdValue from "../../components/IdValue.tsx";
import Panel from "../../components/Panel.tsx";
import Stat from "../../components/Stat.tsx";
import { EmptyState, Skeleton, SkeletonRows } from "../../components/States.tsx";
import type { Snapshot } from "../../data/snapshot.ts";
import { tusdc } from "../../lib/format.ts";
import { accountLink, tokenLink } from "../../lib/links.ts";
import AgentList from "../AgentList.tsx";
import { DecisionList } from "../DecisionRow.tsx";
import { Live, PageHeader } from "../Live.tsx";
import Legend from "../charts/Legend.tsx";
import StepChart from "../charts/StepChart.tsx";
import { capitalSeries, newestFirst, ofType } from "../derive.ts";
import { dealStatus } from "../messages.ts";

const DEPLOYED = { label: "Deployed", color: "var(--color-fund)" };
const REPAID = { label: "Repaid to investor", color: "var(--color-repay)" };

function ViewAll({ to }: { to: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
      View all
      <ArrowRight className="size-3.5" strokeWidth={1.75} />
    </Link>
  );
}

function Body({ data }: { data: Snapshot }) {
  const { deployed, repaid } = capitalSeries(data.decisions);
  const deployedTotal = deployed.at(-1)?.v ?? 0;
  const repaidTotal = repaid.at(-1)?.v ?? 0;
  const capTotal = data.deals.reduce((sum, d) => sum + d.capAmount, 0);
  const open = data.deals.filter((d) => dealStatus(d).label === "Open").length;
  const pitches = ofType(data.decisions, "PITCH_RECEIVED").length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Investor balance"
          value={data.investorBalance === null ? "n/a" : tusdc(data.investorBalance)}
          unit="tUSDC"
          foot={
            <span className="flex flex-col items-start gap-1">
              {data.investor.hederaAccount && <IdValue value={data.investor.hederaAccount} href={accountLink(data.investor.hederaAccount)} />}
              {data.tokenId && (
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="text-faint">token</span>
                  <IdValue value={data.tokenId} href={tokenLink(data.tokenId)} />
                </span>
              )}
            </span>
          }
        />
        <Stat label="Capital deployed" value={tusdc(deployedTotal)} unit="tUSDC" foot={`${ofType(data.decisions, "TRANCHE_RELEASED").length} tranches across ${data.deals.length} deals`} />
        <Stat label="Repaid to investor" value={tusdc(repaidTotal)} unit="tUSDC" foot={`Caps total ${tusdc(capTotal)} tUSDC`} />
        <Stat label="Open deals" value={open} foot={`${pitches} pitches, ${data.deals.length} funded`} />
      </div>

      <Panel title="Capital deployed and repaid" description="Cumulative tUSDC, from TRANCHE_RELEASED and REPAYMENT messages." action={<Legend items={[DEPLOYED, REPAID]} />}>
        {deployed.length ? (
          <StepChart series={[{ ...DEPLOYED, points: deployed }, { ...REPAID, points: repaid }]} />
        ) : (
          <EmptyState title="No capital deployed yet">Tranches appear here once the investor funds a deal.</EmptyState>
        )}
      </Panel>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel title="Latest decisions" description="Newest messages on the investor's HCS topic." action={<ViewAll to="/dashboard/decisions" />} bodyClassName="">
          {data.decisions.length ? (
            <DecisionList messages={newestFirst(data.decisions).slice(0, 8)} compact />
          ) : (
            <EmptyState title="No decisions yet">The investor posts here when a worker pitches it.</EmptyState>
          )}
        </Panel>
        <Panel title="Agents" description="Discovered from the root ENS name." action={<ViewAll to="/dashboard/agents" />} bodyClassName="">
          <AgentList agents={data.agents} compact />
        </Panel>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Stat key={i} label="Loading" value={null} />
        ))}
      </div>
      <Panel title="Capital deployed and repaid">
        <Skeleton className="h-[240px] w-full" />
      </Panel>
      <Panel title="Latest decisions">
        <SkeletonRows rows={6} />
      </Panel>
    </div>
  );
}

export default function Overview() {
  return (
    <>
      <PageHeader title="Overview" description="Read live from the Hedera mirror node and ENS on Sepolia, refreshed every 10 seconds." />
      <Live skeleton={<OverviewSkeleton />}>{(data) => <Body data={data} />}</Live>
    </>
  );
}
