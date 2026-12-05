import type { ReactNode } from "react";

// Inner card of a step graph: mono caption on top, content below.
export function Card({ caption, aside, className = "", children }: { caption: string; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-2xl border border-line bg-bg-raised/70 p-4 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="num truncate text-[10.5px] tracking-[0.16em] text-faint uppercase">{caption}</p>
        {aside}
      </div>
      {children}
    </div>
  );
}

// Small mono pill used inside graphs. Colour comes from a CSS colour so it can match the flow palette.
export function Pill({ color = "var(--color-muted)", className = "", children }: { color?: string; className?: string; children: ReactNode }) {
  return (
    <span
      className={`num inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] whitespace-nowrap ${className}`}
      style={{ color, borderColor: `color-mix(in srgb, ${color} 30%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` }}
    >
      {children}
    </span>
  );
}
