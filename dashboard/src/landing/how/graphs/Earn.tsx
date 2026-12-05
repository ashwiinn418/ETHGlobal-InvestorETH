import { ArrowRight } from "lucide-react";
import { useStepTimeline } from "../useStepTimeline.ts";
import { Card, Pill } from "./Frame.tsx";

// Schematic revenue and cost per period, as fractions of the chart height.
const PERIODS = [
  [0.3, 0.1],
  [0.36, 0.11],
  [0.33, 0.11],
  [0.48, 0.13],
  [0.6, 0.14],
  [0.78, 0.16],
];

const ENTRIES = [
  { type: "revenue", amount: "+0.05", party: "payer", color: "var(--color-revenue)" },
  { type: "cost", amount: "-0.01", party: "compute vendor", color: "var(--color-muted)" },
];

export default function Earn({ active }: { active: boolean }) {
  const scope = useStepTimeline(active, (tl) => {
    tl.from(".e-hop", { autoAlpha: 0, y: 10, stagger: 0.22 })
      .from(".e-arrow", { autoAlpha: 0, x: -6, stagger: 0.22 }, 0.15)
      .from(".e-bar", { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.06, duration: 0.7, ease: "power4.out" }, 0.45)
      .from(".e-row", { autoAlpha: 0, x: -12, stagger: 0.16 }, 0.95)
      .fromTo(".e-flash", { autoAlpha: 0.9 }, { autoAlpha: 0, duration: 1.1, stagger: 0.16 }, 1.05);
  });

  return (
    <div ref={scope} className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Pill className="e-hop">POST /summary</Pill>
        <ArrowRight className="e-arrow size-3.5 text-faint" strokeWidth={1.75} />
        <Pill className="e-hop" color="var(--color-warn)">
          402 · 0.05 tUSDC
        </Pill>
        <ArrowRight className="e-arrow size-3.5 text-faint" strokeWidth={1.75} />
        <Pill className="e-hop" color="var(--color-revenue)">
          settled on Hedera
        </Pill>
      </div>

      <Card
        caption="Worker ledger · per period"
        className="flex min-h-0 flex-1 flex-col"
        aside={
          <span className="flex items-center gap-3 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-revenue" />
              Revenue
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-[2px] bg-faint" />
              Cost
            </span>
          </span>
        }
      >
        <div className="relative flex min-h-[120px] flex-1 items-end gap-[6%] border-b border-line px-1">
          {[0.25, 0.5, 0.75].map((f) => (
            <span key={f} className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${f * 100}%` }} />
          ))}
          {PERIODS.map(([revenue, cost], i) => (
            <div key={i} className="relative flex h-full flex-1 items-end justify-center gap-[10%]">
              <span className="e-bar w-[46%] rounded-t-[4px] bg-revenue/85 shadow-[0_0_18px_-4px_var(--color-revenue)]" style={{ height: `${revenue! * 100}%` }} />
              <span className="e-bar w-[26%] rounded-t-[3px] bg-faint/70" style={{ height: `${cost! * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-[6%] px-1">
          {PERIODS.map((_, i) => (
            <span key={i} className="num flex-1 text-center text-[10.5px] text-faint">
              P{i + 1}
            </span>
          ))}
        </div>
      </Card>

      <Card caption="HCS ledger topic · each sale">
        <ul className="space-y-1.5">
          {ENTRIES.map((e) => (
            <li key={e.type} className="e-row relative flex items-center gap-3 overflow-hidden rounded-lg border border-line px-3 py-2">
              <span className="e-flash pointer-events-none absolute inset-0" style={{ background: `color-mix(in srgb, ${e.color} 18%, transparent)` }} />
              <span className="num w-14 shrink-0 text-[11.5px]" style={{ color: e.color }}>
                {e.type}
              </span>
              <span className="num w-12 shrink-0 text-[12.5px] text-fg">{e.amount}</span>
              <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{e.party}</span>
              <span className="num shrink-0 text-[11px] text-faint">txId</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
