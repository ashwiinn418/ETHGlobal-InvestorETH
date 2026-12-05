import { TIERS } from "@agent-investor/shared/scoring";
import { Fragment } from "react";
import { useStepTimeline } from "../useStepTimeline.ts";
import { Card, Pill } from "./Frame.tsx";

// The score's real weights; `got` is an example agent's fraction of each, adding up to EXAMPLE.
const WEIGHTS = [
  { label: "Margin", max: 30, got: 0.9 },
  { label: "Payer diversity", max: 30, got: 0.8 },
  { label: "Growth", max: 25, got: 0.68 },
  { label: "Consistency", max: 15, got: 0.9 },
];
const EXAMPLE = Math.round(WEIGHTS.reduce((sum, w) => sum + w.max * w.got, 0));

const CX = 120;
const CY = 118;
const R = 94;
const point = (f: number) => [CX + R * Math.cos(Math.PI * (1 - f)), CY - R * Math.sin(Math.PI * (1 - f))] as const;
const arc = (from: number, to: number) => {
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 0 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
};

const BANDS = [
  { from: 0, to: TIERS.B.minScore / 100, color: "var(--color-bad)", label: "Reject" },
  { from: TIERS.B.minScore / 100, to: TIERS.A.minScore / 100, color: "var(--color-warn)", label: "B" },
  { from: TIERS.A.minScore / 100, to: 1, color: "var(--color-good)", label: "A" },
];

function Gauge() {
  return (
    <svg viewBox="0 0 240 132" className="block h-auto w-full max-w-[260px]" aria-hidden>
      <defs>
        <linearGradient id="s-fill" x1="0" x2="1">
          <stop offset="0" stopColor="#ff8a52" />
          <stop offset="1" stopColor="#ffd0ad" />
        </linearGradient>
      </defs>
      {BANDS.map((b) => (
        <path key={b.label} d={arc(b.from + 0.006, b.to - 0.006)} fill="none" stroke={b.color} strokeOpacity="0.22" strokeWidth="14" />
      ))}
      <path className="s-arc" d={arc(0.001, EXAMPLE / 100)} fill="none" stroke="url(#s-fill)" strokeWidth="4" strokeLinecap="round" />
      {[TIERS.B.minScore, TIERS.A.minScore].map((v) => {
        const [x, y] = point(v / 100);
        return (
          <text key={v} x={x} y={y - 12} textAnchor="middle" className="fill-faint font-mono text-[9px]">
            {v}
          </text>
        );
      })}
      <g className="s-needle">
        <line x1={CX} y1={CY} x2={CX} y2={CY - R + 22} stroke="var(--color-fg)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <circle cx={CX} cy={CY} r="5" fill="var(--color-bg)" stroke="var(--color-fg)" strokeWidth="2" />
    </svg>
  );
}

export default function Score({ active }: { active: boolean }) {
  const scope = useStepTimeline(active, (tl) => {
    tl.from(".s-card", { autoAlpha: 0, y: 12, stagger: 0.1 })
      .fromTo(".s-needle", { rotation: -90, svgOrigin: `${CX} ${CY}` }, { rotation: -90 + 1.8 * EXAMPLE, svgOrigin: `${CX} ${CY}`, duration: 1.6, ease: "power3.inOut" }, 0.3)
      .from(".s-arc", { drawSVG: 0, duration: 1.6, ease: "power3.inOut" }, 0.3)
      .from(".s-num", { textContent: 0, snap: { textContent: 1 }, duration: 1.6, ease: "power3.inOut" }, 0.3)
      .from(".s-fill", { scaleX: 0, transformOrigin: "0% 50%", stagger: 0.12, duration: 0.9, ease: "power3.out" }, 0.5)
      .from(".s-pts", { textContent: 0, snap: { textContent: 1 }, stagger: 0.12, duration: 0.9 }, 0.5)
      .from(".s-tier", { autoAlpha: 0, scale: 0.85, duration: 0.45, ease: "back.out(2.5)" }, 1.8)
      .from(".s-cell", { autoAlpha: 0, y: 6, stagger: 0.04 }, 1.9);
  });

  return (
    <div ref={scope} className="flex h-full flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <Card caption="Score · example" className="s-card">
          <div className="flex flex-col items-center">
            <Gauge />
            <p className="-mt-3 flex items-baseline gap-1">
              <span className="s-num num text-[40px] leading-none font-medium tracking-[-0.04em]">{EXAMPLE}</span>
              <span className="num text-[13px] text-faint">/ 100</span>
            </p>
            <div className="s-tier mt-3">
              <Pill color="var(--color-good)">tier A</Pill>
            </div>
          </div>
        </Card>
        <Card caption="Weights" className="s-card">
          <ul className="space-y-3.5">
            {WEIGHTS.map((w) => (
              <li key={w.label}>
                <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px]">
                  <span className="text-muted">{w.label}</span>
                  <span className="num text-[11.5px] text-faint">
                    <span className="s-pts text-fg">{Math.round(w.max * w.got)}</span> / {w.max}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-panel-strong">
                  <div className="s-fill h-full rounded-full bg-[linear-gradient(90deg,#f26a2e,#ffb27a)]" style={{ width: `${w.got * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card caption="Tier limits · set in code" className="s-card">
        <div className="num grid grid-cols-[auto_repeat(3,minmax(0,1fr))] gap-x-3 gap-y-2 text-[11.5px]">
          <span className="text-faint">Tier</span>
          <span className="text-faint">Share</span>
          <span className="text-faint">Cap</span>
          <span className="truncate text-faint">Max amount</span>
          {(["A", "B"] as const).map((t) => (
            <Fragment key={t}>
              <span className="s-cell text-fg">
                {t} · {TIERS[t].minScore}+
              </span>
              <span className="s-cell text-muted">
                {TIERS[t].shareMin}-{TIERS[t].shareMax}%
              </span>
              <span className="s-cell text-muted">{TIERS[t].cap}x</span>
              <span className="s-cell truncate text-muted">
                {TIERS[t].revenuePeriods} period{TIERS[t].revenuePeriods > 1 ? "s" : ""} rev.
              </span>
            </Fragment>
          ))}
        </div>
      </Card>
    </div>
  );
}
