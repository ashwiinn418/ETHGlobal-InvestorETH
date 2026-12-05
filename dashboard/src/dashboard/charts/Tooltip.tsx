import type { ReactNode } from "react";

// Floating readout that flips to the left of the cursor near the right edge.
export default function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const flip = x > width - 180;
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-36 rounded-xl border border-line-strong bg-bg-raised/95 px-3 py-2 text-xs shadow-[0_12px_32px_-8px_rgb(0_0_0/0.7)] backdrop-blur-md"
      style={{ left: x, top: y, transform: `translate(${flip ? "calc(-100% - 12px)" : "12px"}, -50%)` }}
    >
      {children}
    </div>
  );
}

export function TooltipRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-0.5">
      <span className="flex items-center gap-1.5 text-muted">
        <span className="h-[3px] w-3 rounded-full" style={{ background: color }} />
        {label}
      </span>
      <span className="num text-fg">{value}</span>
    </div>
  );
}
