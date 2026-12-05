import type { ReactNode } from "react";
import { Skeleton } from "./States.tsx";

// KPI tile: label, a large tabular number and an optional unit and footnote.
export default function Stat({ label, value, unit, foot }: { label: string; value: ReactNode | null; unit?: string; foot?: ReactNode }) {
  return (
    <div className="glass min-w-0 p-5">
      <p className="text-[13px] text-muted">{label}</p>
      {value === null ? (
        <Skeleton className="mt-3 h-8 w-28" />
      ) : (
        <p className="mt-2 flex min-w-0 items-baseline gap-1.5">
          <span className="num truncate text-[28px] leading-none font-medium tracking-[-0.03em]">{value}</span>
          {unit && <span className="num text-xs text-faint">{unit}</span>}
        </p>
      )}
      {foot && <div className="mt-3 text-xs text-muted">{foot}</div>}
    </div>
  );
}
