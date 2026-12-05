import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { POLL_MS, useData } from "../data/DataProvider.tsx";
import { timeAgo } from "../lib/format.ts";

// "Updated 4s ago" with a status dot: green when fresh, amber when the last poll failed and data is stale.
export default function LastUpdated() {
  const { updatedAt, error, refreshing, refresh } = useData();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stale = Boolean(error) || (updatedAt !== null && now - updatedAt > POLL_MS * 3);
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      <span className={`size-1.5 rounded-full ${stale ? "bg-warn" : "bg-good"} ${refreshing ? "animate-pulse" : ""}`} />
      <span className="num whitespace-nowrap" title={error?.message}>
        {updatedAt === null ? "Loading live data" : `${stale ? "Stale, updated" : "Updated"} ${timeAgo(updatedAt, now)}`}
      </span>
      <button
        type="button"
        onClick={refresh}
        className="grid size-7 place-items-center rounded-full border border-line text-faint transition-colors hover:border-line-strong hover:text-fg"
        aria-label="Refresh now"
      >
        <RotateCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} strokeWidth={1.75} />
      </button>
    </div>
  );
}
