import { TRANCHE_SHARES } from "@agent-investor/shared/scoring";
import { Lock, LockOpen } from "lucide-react";
import { useStepTimeline } from "../useStepTimeline.ts";
import { Card, Pill } from "./Frame.tsx";

const [FIRST = 0, SECOND = 0] = TRANCHE_SHARES.map((s) => Math.round(s * 100));

const ROUNDS = [
  { type: "OFFER", who: "Investor", text: "round 1: amount, share and cap inside the tier limits", color: "var(--color-fund)" },
  { type: "COUNTER", who: "Worker", text: "asks for more or a lower share, within its owner's limits", color: "var(--color-warn)" },
  { type: "OFFER", who: "Investor", text: "round 2, the last one", color: "var(--color-fund)" },
  { type: "ACCEPTED", who: "Worker", text: "signs the offer hash; checked against its ENS address", color: "var(--color-good)" },
];

const GUARDRAILS = ["MAX_PER_DEAL", "20% of balance", "APPROVAL_THRESHOLD"];

export default function Fund({ active }: { active: boolean }) {
  const scope = useStepTimeline(active, (tl) => {
    tl.from(".f-card", { autoAlpha: 0, y: 12, stagger: 0.1 })
      .from(".f-rail", { scaleY: 0, transformOrigin: "50% 0%", duration: 1.3, ease: "power2.inOut" }, 0.25)
      .from(".f-round", { autoAlpha: 0, x: -10, stagger: 0.3 }, 0.25)
      .from(".f-t1", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.8, ease: "power3.inOut" }, 1.5)
      .from(".f-t1-label", { autoAlpha: 0, y: 4 }, 1.9)
      .from(".f-milestone", { autoAlpha: 0, scale: 0.9, ease: "back.out(2.5)" }, 2.3)
      .to(".f-lock", { autoAlpha: 0, scale: 0.6, duration: 0.25 }, 2.6)
      .from(".f-unlock", { autoAlpha: 0, scale: 0.6, duration: 0.35, ease: "back.out(3)" }, 2.7)
      .from(".f-t2", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.9, ease: "power3.inOut" }, 2.75)
      .from(".f-guard", { autoAlpha: 0, y: 6, stagger: 0.08 }, 1.2);
  });

  return (
    <div ref={scope} className="flex h-full flex-col gap-3">
      <Card caption="Negotiation · numbers only, 2 rounds max" className="f-card">
        <ol className="relative space-y-2.5 pl-5">
          <span className="f-rail absolute top-2 bottom-2 left-[5px] w-px bg-line-strong" />
          {ROUNDS.map((r, i) => (
            <li key={i} className="f-round relative flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="absolute top-1/2 -left-5 size-[11px] -translate-y-1/2 rounded-full border-2 border-bg" style={{ background: r.color }} />
              <Pill color={r.color}>{r.type}</Pill>
              <span className="text-[12px] text-fg">{r.who}</span>
              <span className="min-w-0 text-[12px] text-muted">{r.text}</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card caption="Tranches" className="f-card">
        <div className="flex h-9 gap-1.5">
          <div className="relative overflow-hidden rounded-lg bg-panel-strong" style={{ width: `${FIRST}%` }}>
            <div className="f-t1 absolute inset-0 bg-[linear-gradient(90deg,#f26a2e,#ff8a52)] shadow-[0_0_24px_-6px_#ff6a26]" />
            <span className="num relative flex h-full items-center px-2.5 text-[11.5px] font-medium text-on-accent">{FIRST}%</span>
          </div>
          <div className="relative flex-1 overflow-hidden rounded-lg border border-dashed border-line-strong bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(255_255_255/0.03)_6px_12px)]">
            <div className="f-t2 absolute inset-0 bg-[linear-gradient(90deg,#ff8a52,#ffb27a)]" />
            <span className="num relative flex h-full items-center gap-1.5 px-2.5 text-[11.5px] font-medium">
              <span className="relative grid size-3.5 place-items-center">
                <Lock className="f-lock absolute size-3.5 text-muted" strokeWidth={2} />
                <LockOpen className="f-unlock absolute size-3.5 text-on-accent" strokeWidth={2} />
              </span>
              <span className="f-unlock text-on-accent">{SECOND}%</span>
            </span>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-3 text-[11.5px]">
          <p className="f-t1-label text-muted">
            <span className="text-fg">Tranche 1</span> on signing, paid to the compute vendor as credit
          </p>
          <div className="text-muted">
            <span className="f-milestone inline-block">
              <Pill color="var(--color-good)">revenue milestone hit</Pill>
            </span>
            <p className="mt-1.5">
              <span className="text-fg">Tranche 2</span> after growth
            </p>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <span className="f-guard text-[12px] text-faint">Checked before every transfer</span>
        {GUARDRAILS.map((g) => (
          <span key={g} className="f-guard">
            <Pill>{g}</Pill>
          </span>
        ))}
      </div>
    </div>
  );
}
