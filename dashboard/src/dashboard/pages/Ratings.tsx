import { TIERS } from "@agent-investor/shared/scoring";
import { Link } from "react-router";
import Chip from "../../components/Chip.tsx";
import ExplorerLinks from "../../components/ExplorerLinks.tsx";
import IdValue from "../../components/IdValue.tsx";
import Panel from "../../components/Panel.tsx";
import Progress from "../../components/Progress.tsx";
import { EmptyState, Skeleton } from "../../components/States.tsx";
import type { RatingEntry, Snapshot } from "../../data/snapshot.ts";
import { fullTime, shortName, timeAgo, toMs } from "../../lib/format.ts";
import { messageLink, topicLink } from "../../lib/links.ts";
import { Live, PageHeader } from "../Live.tsx";
import { latestRatings, newestFirst } from "../derive.ts";

const tierTone = (tier: RatingEntry["tier"]) => (tier === "REJECT" ? "bad" : "good");

function RatingCard({ rating, rank }: { rating: RatingEntry; rank: number }) {
  return (
    <article className="glass min-w-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="num grid size-8 shrink-0 place-items-center rounded-lg border border-line text-xs text-muted">{rank}</span>
          <Link to={`/dashboard/agents/${shortName(rating.ensName)}`} className="truncate text-[15px] font-medium hover:text-accent-ink">
            {shortName(rating.ensName)}
          </Link>
        </div>
        <Chip tone={tierTone(rating.tier)}>{rating.tier}</Chip>
      </div>
      <p className="mt-4 flex items-baseline gap-1">
        <span className="num text-[32px] leading-none font-medium tracking-[-0.03em]">{rating.score}</span>
        <span className="num text-sm text-faint">/100</span>
      </p>
      <div className="mt-3">
        <Progress value={rating.score} max={100} color={rating.tier === "REJECT" ? "var(--color-bad)" : "var(--color-good)"} label={`Score ${rating.score} of 100`} />
      </div>
      {rating.flags.length > 0 ? (
        <ul className="mt-4 space-y-1.5">
          {rating.flags.map((flag) => (
            <li key={flag} className="flex gap-2 text-[12.5px] leading-snug text-muted">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warn" />
              {flag}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[12.5px] text-muted">No audit flags.</p>
      )}
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="num text-[11.5px] text-faint" title={fullTime(toMs(rating.ts))}>
          rated {timeAgo(toMs(rating.ts))}
        </p>
        <ExplorerLinks links={[{ label: "Message", href: messageLink(rating.consensusTimestamp) }]} />
      </div>
    </article>
  );
}

function Body({ data }: { data: Snapshot }) {
  const latest = latestRatings(data.ratings);
  if (!latest.length) {
    return (
      <Panel>
        <EmptyState title="No ratings yet">The investor posts a rating after each audit.</EmptyState>
      </Panel>
    );
  }
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {latest.map((r, i) => (
          <RatingCard key={r.ensName} rating={r} rank={i + 1} />
        ))}
      </div>
      <Panel
        title="Rating history"
        description={
          <span className="inline-flex items-center gap-1.5">
            Ratings topic <IdValue value={data.ratingsTopic} href={topicLink(data.ratingsTopic)} />
          </span>
        }
        bodyClassName=""
      >
        <ul>
          {newestFirst(data.ratings).map((r) => (
            <li key={r.seq} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-line px-5 py-3 last:border-b-0 sm:grid-cols-[96px_minmax(0,1fr)_80px_auto_auto]">
              <span className="num order-3 text-[11.5px] text-faint sm:order-none" title={fullTime(toMs(r.ts))}>
                {timeAgo(toMs(r.ts))}
              </span>
              <span className="truncate text-sm">{shortName(r.ensName)}</span>
              <span className="num order-4 text-right text-sm sm:order-none sm:text-left">{r.score}/100</span>
              <Chip tone={tierTone(r.tier)}>{r.tier}</Chip>
              <ExplorerLinks className="order-5 sm:order-none" links={[{ label: "Message", href: messageLink(r.consensusTimestamp) }]} />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export default function Ratings() {
  return (
    <>
      <PageHeader
        title="Ratings"
        description={`Latest score per agent with the auditor's flags. Tier A from ${TIERS.A.minScore}, tier B from ${TIERS.B.minScore}; hard rejects never fund.`}
      />
      <Live
        skeleton={
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-60 rounded-[var(--radius-panel)]" />
            ))}
          </div>
        }
      >
        {(data) => <Body data={data} />}
      </Live>
    </>
  );
}
