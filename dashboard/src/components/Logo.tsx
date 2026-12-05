import { Orbit } from "lucide-react";
import { Link } from "react-router";

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="Agent Investor home">
      <span className="grid size-8 shrink-0 place-items-center rounded-[0.6rem] border border-line-strong bg-accent-soft">
        <Orbit className="size-4 text-accent" strokeWidth={1.75} />
      </span>
      {!compact && <span className="truncate text-[15px] font-semibold tracking-tight">Agent Investor</span>}
    </Link>
  );
}
