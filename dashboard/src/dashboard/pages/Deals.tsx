import { TRANCHE_SHARES } from "@agent-investor/shared/scoring";
import type { Deal } from "@agent-investor/shared/deals";
import { Link } from "react-router";
import Chip from "../../components/Chip.tsx";
import IdValue from "../../components/IdValue.tsx";
import Panel from "../../components/Panel.tsx";
import Progress from "../../components/Progress.tsx";
import { EmptyState, Skeleton } from "../../components/States.tsx";
import type { Snapshot } from "../../data/snapshot.ts";
import { fullTime, shortName, timeAgo, tusdc } from "../../lib/format.ts";
import { contractLink } from "../../lib/links.ts";
import { Live, PageHeader } from "../Live.tsx";
import { dealStatus } from "../messages.ts";

export function DealCard({ deal }: { deal: Deal }) {
  const status = dealStatus(deal);
  const released = deal.tranches.reduce((sum, a) => sum + a, 0);
  return (
    <article className="glass flex min-w-0 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/dashboard/deals/${deal.offerId}`} className="block truncate text-[15px] font-medium hover:text-accent-ink">
            {shortName(deal.ensName)}
            <span className="text-muted"> · {tusdc(deal.amount)} tUSDC</span>
          </Link>
          <p className="num mt-1 text-[12px] text-faint" title={fullTime(deal.openedAt)}>
            opened {timeAgo(deal.openedAt)}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Chip>tier {deal.tier}</Chip>
          <Chip tone={status.tone}>{status.label}</Chip>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-line bg-bg/40 p-3">
        {[
          ["Share", `${deal.sharePct}%`],
          ["Cap", `${deal.cap}x`],
          ["Tranches", `${deal.tranches.length}/${TRANCHE_SHARES.length}`],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] text-faint">{label}</dt>
            <dd className="num mt-0.5 text-sm">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 space-y-3">
        <div>
          <div className="mb-1.5 flex justify-between text-[12px]">
            <span className="text-muted">Released</span>
            <span className="num">
              {tusdc(released)} <span className="text-faint">/ {tusdc(deal.amount)}</span>
            </span>
          </div>
          <Progress value={released} max={deal.amount} color="var(--color-fund)" label="Capital released" />
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-[12px]">
            <span className="text-muted">Repaid</span>
            <span className="num">
              {tusdc(deal.totalRepaid)} <span className="text-faint">/ {tusdc(deal.capAmount)}</span>
            </span>
          </div>
          <Progress value={deal.totalRepaid} max={deal.capAmount} color="var(--color-repay)" label="Repaid toward cap" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="shrink-0 text-[12px] text-muted">Split contract</span>
        <IdValue value={deal.contractId} href={contractLink(deal.contractId)} />
      </div>
    </article>
  );
}

function List({ data }: { data: Snapshot }) {
  if (!data.deals.length) {
    return (
      <Panel>
        <EmptyState title="No deals yet">A deal opens when a worker signs an offer and the investor deploys its split contract.</EmptyState>
      </Panel>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {[...data.deals].reverse().map((deal) => (
        <DealCard key={deal.offerId} deal={deal} />
      ))}
    </div>
  );
}

export default function Deals() {
  return (
    <>
      <PageHeader title="Deals" description="Rebuilt from the decisions topic: terms, tranches released to compute credit, and repayments toward the cap." />
      <Live
        skeleton={
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-80 rounded-[var(--radius-panel)]" />
            ))}
          </div>
        }
      >
        {(data) => <List data={data} />}
      </Live>
    </>
  );
}
