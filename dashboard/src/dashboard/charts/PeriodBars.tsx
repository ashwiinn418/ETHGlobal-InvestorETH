import { useState } from "react";
import { tusdc, tusdcShort } from "../../lib/format.ts";
import { useWidth } from "../../lib/useWidth.ts";
import { linear, niceMax, ticks } from "./scale.ts";
import Tooltip, { TooltipRow } from "./Tooltip.tsx";

export type PeriodBar = { key: number; label: string; revenue: number; cost: number };

const HEIGHT = 220;
const PAD = { top: 14, right: 8, bottom: 28, left: 44 };
export const REVENUE_COLOR = "var(--color-revenue)";
export const COST_COLOR = "#6b6e80";

// Revenue and cost side by side for each ledger period, with a 2px gap between the pair.
export default function PeriodBars({ bars }: { bars: PeriodBar[] }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const max = niceMax(Math.max(...bars.flatMap((b) => [b.revenue, b.cost])));
  const y = linear(0, max, HEIGHT - PAD.bottom, PAD.top);
  const band = (width - PAD.left - PAD.right) / Math.max(bars.length, 1);
  const barWidth = Math.max(3, Math.min(18, (band - 10) / 2));
  const labelEvery = Math.ceil(bars.length / Math.max(1, Math.floor((width - PAD.left) / 64)));
  const hovered = hover === null ? undefined : bars[hover];

  const bar = (cx: number, value: number, color: string) => {
    const top = y(value);
    const h = HEIGHT - PAD.bottom - top;
    const r = Math.min(4, barWidth / 2, h);
    // Rounded at the data end, square on the baseline.
    return (
      <path
        d={`M${cx} ${HEIGHT - PAD.bottom} V${top + r} q0 ${-r} ${r} ${-r} H${cx + barWidth - r} q${r} 0 ${r} ${r} V${HEIGHT - PAD.bottom} Z`}
        fill={color}
      />
    );
  };

  return (
    <div ref={ref} className="relative w-full">
      {width > 0 && (
        <svg width={width} height={HEIGHT} className="block" role="img" aria-label="Revenue and cost per period">
          {ticks(max).map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
              <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="num fill-faint text-[10.5px]">
                {tusdcShort(v)}
              </text>
            </g>
          ))}
          {bars.map((b, i) => {
            const center = PAD.left + band * i + band / 2;
            return (
              <g key={b.key} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                <rect x={PAD.left + band * i} y={PAD.top} width={band} height={HEIGHT - PAD.top - PAD.bottom} fill={hover === i ? "var(--color-panel-strong)" : "transparent"} />
                {bar(center - barWidth - 1, b.revenue, REVENUE_COLOR)}
                {bar(center + 1, b.cost, COST_COLOR)}
                {i % labelEvery === 0 && (
                  <text x={center} y={HEIGHT - 8} textAnchor="middle" className="num fill-faint text-[10.5px]">
                    {b.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hovered && hover !== null && (
        <Tooltip x={PAD.left + band * hover + band / 2} y={HEIGHT / 2} width={width}>
          <p className="num mb-1 text-[11px] text-faint">Period from {hovered.label}</p>
          <TooltipRow color={REVENUE_COLOR} label="Revenue" value={`${tusdc(hovered.revenue)} tUSDC`} />
          <TooltipRow color={COST_COLOR} label="Cost" value={`${tusdc(hovered.cost)} tUSDC`} />
        </Tooltip>
      )}
    </div>
  );
}
