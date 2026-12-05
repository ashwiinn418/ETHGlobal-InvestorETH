import { type PointerEvent, useState } from "react";
import { tusdc, tusdcShort } from "../../lib/format.ts";
import { useWidth } from "../../lib/useWidth.ts";
import { linear, niceMax, ticks } from "./scale.ts";
import Tooltip, { TooltipRow } from "./Tooltip.tsx";

export type StepSeries = { label: string; color: string; points: { t: number; v: number }[] };

const HEIGHT = 240;
const PAD = { top: 14, right: 14, bottom: 28, left: 44 };
const axisTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const valueAt = (s: StepSeries, t: number) => s.points.findLast((p) => p.t <= t)?.v ?? 0;

// Cumulative amounts over time as step lines: values only change when a transfer lands on chain.
// The axis ends just after the last event, so idle hours do not squash the activity into a sliver.
export default function StepChart({ series }: { series: StepSeries[] }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const all = series.flatMap((s) => s.points);
  const t0 = Math.min(...all.map((p) => p.t));
  const last = Math.max(...all.map((p) => p.t));
  const end = last + Math.max((last - t0) * 0.06, 60_000);
  const max = niceMax(Math.max(...all.map((p) => p.v)));
  const x = linear(t0, end, PAD.left, Math.max(PAD.left + 1, width - PAD.right));
  const y = linear(0, max, HEIGHT - PAD.bottom, PAD.top);

  const path = (s: StepSeries) =>
    s.points.reduce((d, p) => `${d} H${x(p.t)} V${y(p.v)}`, `M${x(t0)} ${y(0)}`) + ` H${x(end)}`;
  const xTicks = width > 520 ? [0, 0.33, 0.66, 1] : [0, 1];

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const t = t0 + ((px - PAD.left) / (x(end) - PAD.left)) * (end - t0);
    setHover(Math.min(end, Math.max(t0, t)));
  };

  return (
    <div ref={ref} className="relative w-full">
      {width > 0 && (
        <svg width={width} height={HEIGHT} className="block touch-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={series.map((s) => s.label).join(" and ") + " over time"}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.label} id={`step-fill-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity="0.22" />
                <stop offset="1" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks(max).map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
              <text x={PAD.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="num fill-faint text-[10.5px]">
                {tusdcShort(v)}
              </text>
            </g>
          ))}
          {xTicks.map((f) => {
            const t = t0 + f * (end - t0);
            return (
              <text key={f} x={x(t)} y={HEIGHT - 8} textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"} className="num fill-faint text-[10.5px]">
                {axisTime.format(t)}
              </text>
            );
          })}
          {series.map((s, i) => (
            <g key={s.label}>
              <path d={`${path(s)} V${y(0)} H${x(t0)} Z`} fill={`url(#step-fill-${i})`} />
              <path d={path(s)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
            </g>
          ))}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--color-line-strong)" />
              {series.map((s) => (
                <circle key={s.label} cx={x(hover)} cy={y(valueAt(s, hover))} r={4} fill={s.color} stroke="var(--color-bg)" strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
      )}
      {hover !== null && (
        <Tooltip x={x(hover)} y={HEIGHT / 2} width={width}>
          <p className="num mb-1 text-[11px] text-faint">{axisTime.format(hover)}</p>
          {series.map((s) => (
            <TooltipRow key={s.label} color={s.color} label={s.label} value={`${tusdc(valueAt(s, hover))} tUSDC`} />
          ))}
        </Tooltip>
      )}
    </div>
  );
}
