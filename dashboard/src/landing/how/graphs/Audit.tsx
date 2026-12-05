import { RULES } from "@agent-investor/shared/scoring";
import { Check, X } from "lucide-react";
import { useStepTimeline } from "../useStepTimeline.ts";
import { Card, Pill } from "./Frame.tsx";

// The demo's fake worker: every sale is a real transfer, but from two wallets it funded itself.
const ROWS = ["payer A", "payer B", "payer A", "payer B"];

const CHECKS = [
  { label: "Ledger matches chain", pass: true },
  { label: `${RULES.minPayers}+ unique payers`, pass: false },
  { label: `Top 2 payers ${Math.round(RULES.maxTop2Share * 100)}% or less`, pass: false },
  { label: "No circular money", pass: false },
];

function Loop() {
  return (
    <svg viewBox="0 0 220 120" className="block h-auto w-full" aria-hidden>
      <defs>
        <marker id="a-head" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--color-bad)" />
        </marker>
      </defs>
      {[1, -1].map((side) => {
        const x = (v: number) => 110 + side * v;
        return (
          <g key={side}>
            <path className="a-loop" d={`M${x(-26)},26 C${x(-66)},24 ${x(-86)},50 ${x(-80)},80`} fill="none" stroke="var(--color-bad)" strokeWidth="1.5" markerEnd="url(#a-head)" />
            <path className="a-loop" d={`M${x(-52)},84 C${x(-46)},64 ${x(-34)},52 ${x(-16)},42`} fill="none" stroke="var(--color-bad)" strokeWidth="1.5" strokeDasharray="3 3" markerEnd="url(#a-head)" />
          </g>
        );
      })}
      <g className="a-node">
        <rect x="80" y="14" width="60" height="28" rx="14" fill="#0d0e14" stroke="rgb(255 255 255 / 0.13)" />
        <text x="110" y="32" textAnchor="middle" className="fill-fg font-mono text-[10.5px]">
          rentdata
        </text>
      </g>
      <g className="a-node">
        <rect x="14" y="88" width="60" height="26" rx="13" fill="#0d0e14" stroke="rgb(255 255 255 / 0.13)" />
        <text x="44" y="105" textAnchor="middle" className="fill-muted font-mono text-[10px]">
          payer A
        </text>
      </g>
      <g className="a-node">
        <rect x="146" y="88" width="60" height="26" rx="13" fill="#0d0e14" stroke="rgb(255 255 255 / 0.13)" />
        <text x="176" y="105" textAnchor="middle" className="fill-muted font-mono text-[10px]">
          payer B
        </text>
      </g>
      <text x="4" y="50" className="a-label fill-bad font-mono text-[9.5px]">
        funds
      </text>
      <text x="216" y="50" textAnchor="end" className="a-label fill-bad font-mono text-[9.5px]">
        funds
      </text>
      <text x="110" y="74" textAnchor="middle" className="a-label fill-bad font-mono text-[9.5px]">
        pays back
      </text>
    </svg>
  );
}

export default function Audit({ active }: { active: boolean }) {
  const scope = useStepTimeline(active, (tl) => {
    tl.from(".a-head", { autoAlpha: 0, y: 8 })
      .from(".a-left", { autoAlpha: 0, x: -10, stagger: 0.1 }, 0.15)
      .from(".a-right", { autoAlpha: 0, x: 10, stagger: 0.1 }, 0.15)
      .from(".a-wire", { scaleX: 0, transformOrigin: "0% 50%", stagger: 0.1, duration: 0.5, ease: "power2.inOut" }, 0.6)
      .from(".a-ok", { scale: 0, autoAlpha: 0, stagger: 0.1, duration: 0.4, ease: "back.out(3)" }, 0.95)
      .from(".a-node", { autoAlpha: 0, scale: 0.85, transformOrigin: "50% 50%", stagger: 0.1 }, 1.35)
      .from(".a-loop", { drawSVG: 0, duration: 0.8, stagger: 0.25, ease: "power2.inOut" }, 1.6)
      .from(".a-label", { autoAlpha: 0 }, 2.2)
      .from(".a-check", { autoAlpha: 0, x: 8, stagger: 0.12 }, 1.5)
      .from(".a-verdict", { autoAlpha: 0, scale: 0.9, duration: 0.5, ease: "back.out(2.5)" }, 2.5);
  });

  return (
    <div ref={scope} className="flex h-full flex-col gap-3">
      <Card caption="rentdata · ledger vs chain" aside={<Pill className="a-head" color="var(--color-fund)">audit · 0.02 tUSDC via x402</Pill>}>
        <ul className="space-y-1.5">
          {ROWS.map((payer, i) => (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(40px,0.7fr)_minmax(0,1fr)] items-center gap-2">
              <span className="a-left num truncate rounded-md border border-line px-2.5 py-1.5 text-[11.5px] text-muted">
                <span className="text-revenue">+0.05</span> {payer}
              </span>
              <span className="relative flex items-center justify-center">
                <span className="a-wire absolute inset-x-0 top-1/2 h-px bg-good/60" />
                <span className="a-ok relative grid size-4 place-items-center rounded-full bg-good text-bg">
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
              </span>
              <span className="a-right num truncate rounded-md border border-line px-2.5 py-1.5 text-right text-[11.5px] text-muted">
                tUSDC transfer
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid min-h-0 flex-1 gap-3 sm:grid-cols-2">
        <Card caption="Payer trace">
          <Loop />
        </Card>
        <Card caption="Checks">
          <ul className="space-y-2">
            {CHECKS.map((c) => (
              <li key={c.label} className="a-check flex items-center gap-2.5 text-[12.5px]">
                <span className={`grid size-4 shrink-0 place-items-center rounded-full ${c.pass ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>
                  {c.pass ? <Check className="size-2.5" strokeWidth={3} /> : <X className="size-2.5" strokeWidth={3} />}
                </span>
                <span className={c.pass ? "text-fg" : "text-muted"}>{c.label}</span>
              </li>
            ))}
          </ul>
          <div className="a-verdict mt-3">
            <Pill color="var(--color-bad)">hard reject · never reaches the LLM</Pill>
          </div>
        </Card>
      </div>
    </div>
  );
}
