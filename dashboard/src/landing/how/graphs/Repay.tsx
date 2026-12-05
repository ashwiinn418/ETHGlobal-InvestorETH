import { TIERS } from "@agent-investor/shared/scoring";
import { useStepTimeline } from "../useStepTimeline.ts";
import { Card, Pill } from "./Frame.tsx";

// Schematic cumulative repayment, as a fraction of the cap, after each distribute() call.
const REPAID = [0, 0.07, 0.16, 0.26, 0.39, 0.5, 0.63, 0.77, 0.9, 1];
const W = 400;
const H = 170;
const TOP = 26;
const BOTTOM = 160;
const px = (i: number) => (i / (REPAID.length - 1)) * W;
const py = (v: number) => BOTTOM - v * (BOTTOM - TOP);
const LINE = REPAID.map((v, i) => (i ? `H${px(i)}V${py(v)}` : `M0,${py(v)}`)).join("");
const AREA = `${LINE}V${BOTTOM}H0Z`;
const SHARE = (TIERS.A.shareMin + TIERS.A.shareMax) / 2;

export default function Repay({ active }: { active: boolean }) {
  const scope = useStepTimeline(active, (tl) => {
    tl.from(".r-card", { autoAlpha: 0, y: 12, stagger: 0.1 })
      .from(".r-cap", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.7, ease: "power2.inOut" }, 0.2)
      .fromTo(".r-plot", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 2.2, ease: "power1.inOut" }, 0.4)
      .from(".r-dot", { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%", stagger: 2.2 / REPAID.length, duration: 0.3, ease: "back.out(3)" }, 0.5)
      .from(".r-investor", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.6 }, 0.9)
      .from(".r-worker", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.8 }, 1.1)
      .from(".r-split-label", { autoAlpha: 0, y: 4, stagger: 0.1 }, 1.4)
      .from(".r-closed", { autoAlpha: 0, scale: 0.8, duration: 0.5, ease: "back.out(2.5)" }, 2.6)
      .to(".r-cap", { boxShadow: "0 0 16px 1px #a07ef0", duration: 0.5, yoyo: true, repeat: 1 }, 2.6);
  });

  return (
    <div ref={scope} className="flex h-full flex-col gap-3">
      <Card
        caption="Repaid to the investor · cumulative"
        className="r-card flex min-h-0 flex-1 flex-col"
        aside={
          <span className="r-closed">
            <Pill color="var(--color-repay)">DEAL_CLOSED</Pill>
          </span>
        }
      >
        <div className="relative min-h-[150px] flex-1">
          <span className="r-cap absolute inset-x-0 border-t border-dashed border-repay" style={{ top: `${(TOP / H) * 100}%` }} />
          <span className="num absolute left-0 text-[10.5px] tracking-[0.12em] text-repay uppercase" style={{ top: `calc(${(TOP / H) * 100}% - 18px)` }}>
            cap · up to {TIERS.B.cap}x the amount
          </span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="r-plot absolute inset-0 size-full" aria-hidden>
            <defs>
              <linearGradient id="r-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#a07ef0" stopOpacity="0.35" />
                <stop offset="1" stopColor="#a07ef0" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={AREA} fill="url(#r-area)" />
            <path d={LINE} fill="none" stroke="#a07ef0" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          {REPAID.slice(1).map((v, i) => (
            <span
              key={i}
              className="r-dot absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-repay shadow-[0_0_10px_#a07ef0]"
              style={{ left: `${(px(i + 1) / W) * 100}%`, top: `${(py(v) / H) * 100}%` }}
            />
          ))}
        </div>
        <p className="mt-2 text-[11.5px] text-faint">Each step is one distribute() call on the split contract. Anyone can make it.</p>
      </Card>

      <Card caption="One customer payment, split by the contract" className="r-card">
        <div className="flex h-7 gap-1">
          <div className="r-investor rounded-md bg-repay" style={{ width: `${SHARE}%` }} />
          <div className="r-worker flex-1 rounded-md bg-revenue/80" />
        </div>
        <div className="mt-2 flex justify-between gap-3 text-[11.5px]">
          <span className="r-split-label text-muted">
            <span className="text-repay">Investor</span> · its share, {TIERS.A.shareMin}-{TIERS.B.shareMax}%
          </span>
          <span className="r-split-label text-right text-muted">
            <span className="text-revenue">Worker</span> · the rest, all of it after the cap
          </span>
        </div>
      </Card>
    </div>
  );
}
