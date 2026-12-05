import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import Chip from "../components/Chip.tsx";
import type { Decision } from "../data/snapshot.ts";
import { fullTime, shortName, timeAgo, toMs } from "../lib/format.ts";
import { txLink } from "../lib/links.ts";
import { TYPE_TONE, describe, offerIdOf, txIdOf } from "./messages.ts";

// One HCS decision: when, what type, which agent, what happened, and the on-chain transaction if any.
export default function DecisionRow({ message, showAgent = true, compact = false }: { message: Decision; showAgent?: boolean; compact?: boolean }) {
  const { summary, detail } = describe(message);
  const at = toMs(message.consensusTimestamp);
  const txId = txIdOf(message);
  const offerId = offerIdOf(message);

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 border-b border-line px-5 py-3.5 last:border-b-0 md:grid-cols-[76px_152px_minmax(0,1fr)_auto] md:items-start">
      <time className="num order-2 text-right text-[11.5px] text-faint md:order-none md:pt-0.5 md:text-left" dateTime={new Date(at).toISOString()} title={fullTime(at)}>
        {timeAgo(at)}
      </time>
      <div className="order-1 flex min-w-0 items-center gap-2 md:order-none">
        <Chip tone={TYPE_TONE[message.type]}>{message.type}</Chip>
      </div>
      <div className="order-3 col-span-2 min-w-0 md:order-none md:col-span-1">
        <p className="text-sm text-fg/90">
          {showAgent && (
            <Link to={`/dashboard/agents/${shortName(message.ensName)}`} className="mr-1.5 font-medium text-fg hover:text-accent-ink">
              {shortName(message.ensName)}
            </Link>
          )}
          {summary}
        </p>
        {detail && <p className={`mt-1 text-[12.5px] leading-relaxed text-muted ${compact ? "line-clamp-2" : ""}`}>{detail}</p>}
        {offerId && (
          <Link to={`/dashboard/deals/${offerId}`} className="num mt-1 inline-block text-[11.5px] text-faint hover:text-accent-ink">
            deal {offerId.slice(0, 8)}
          </Link>
        )}
      </div>
      <div className="order-4 col-span-2 md:order-none md:col-span-1 md:pt-0.5">
        {txId && (
          <a href={txLink(txId)} target="_blank" rel="noreferrer" className="num inline-flex items-center gap-1 text-[11.5px] text-faint hover:text-accent-ink">
            HashScan
            <ExternalLink className="size-3" strokeWidth={1.75} />
          </a>
        )}
      </div>
    </li>
  );
}

const PAGE = 25;

// A paged list of decisions, so long timelines stay quick to scan.
export function DecisionList({ messages, showAgent = true, compact = false }: { messages: Decision[]; showAgent?: boolean; compact?: boolean }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <ul>
        {messages.slice(0, shown).map((m) => (
          <DecisionRow key={m.seq} message={m} showAgent={showAgent} compact={compact} />
        ))}
      </ul>
      {shown < messages.length && (
        <div className="border-t border-line p-4 text-center">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="h-9 rounded-full border border-line-strong px-4 text-sm text-muted hover:bg-panel-strong hover:text-fg"
          >
            Show {Math.min(PAGE, messages.length - shown)} more of {messages.length - shown}
          </button>
        </div>
      )}
    </>
  );
}
