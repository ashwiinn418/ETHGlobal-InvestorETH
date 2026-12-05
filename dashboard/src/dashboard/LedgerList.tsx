import { useState } from "react";
import Chip from "../components/Chip.tsx";
import ExplorerLinks from "../components/ExplorerLinks.tsx";
import IdValue from "../components/IdValue.tsx";
import type { Ledger } from "../data/snapshot.ts";
import { fullTime, timeAgo, toMs, tusdc } from "../lib/format.ts";
import { accountLink, messageLink, txLink } from "../lib/links.ts";
import { newestFirst } from "./derive.ts";

const PAGE = 20;

// A worker's ledger entries, newest first, each linked to its tUSDC transfer and its HCS message.
export default function LedgerList({ ledger }: { ledger: Ledger }) {
  const [shown, setShown] = useState(PAGE);
  const entries = newestFirst(ledger);
  return (
    <>
      <ul>
        {entries.slice(0, shown).map((e) => {
          const at = toMs(e.consensusTimestamp);
          return (
            <li
              key={e.seq}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-b border-line px-5 py-3 last:border-b-0 md:grid-cols-[76px_80px_96px_minmax(0,1fr)_auto]"
            >
              <time className="num order-2 text-right text-[11.5px] text-faint md:order-none md:text-left" title={fullTime(at)}>
                {timeAgo(at)}
              </time>
              <span className="order-1 md:order-none">
                <Chip tone={e.type === "revenue" ? "good" : "neutral"}>{e.type}</Chip>
              </span>
              <span className={`num order-3 text-[13px] md:order-none ${e.type === "revenue" ? "text-revenue" : "text-muted"}`}>
                {e.type === "revenue" ? "+" : "-"}
                {tusdc(e.amount)}
              </span>
              <span className="order-4 flex min-w-0 items-center gap-2 text-[12px] text-faint md:order-none">
                <span className="shrink-0">{e.type === "revenue" ? "from" : "to"}</span>
                <IdValue value={e.counterparty} href={accountLink(e.counterparty)} />
                {e.paidBy && <span className="truncate">{e.paidBy}</span>}
              </span>
              <ExplorerLinks
                className="order-5 col-span-2 md:order-none md:col-span-1 md:justify-end"
                links={[
                  { label: "Tx", href: txLink(e.txId) },
                  { label: "Message", href: messageLink(e.consensusTimestamp) },
                ]}
              />
            </li>
          );
        })}
      </ul>
      {shown < entries.length && (
        <div className="border-t border-line p-4 text-center">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="h-9 rounded-full border border-line-strong px-4 text-sm text-muted hover:bg-panel-strong hover:text-fg"
          >
            Show {Math.min(PAGE, entries.length - shown)} more of {entries.length - shown}
          </button>
        </div>
      )}
    </>
  );
}
