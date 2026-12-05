import { useState } from "react";
import { useOnScreen } from "../../lib/useOnScreen.ts";
import { useReducedMotion } from "../../lib/useReducedMotion.ts";
import FlowBoard from "./FlowBoard.tsx";
import { FLOW_COLOR, type FlowKind, STEPS } from "./model.ts";
import StepBar from "./StepBar.tsx";

const LEGEND: { kind: FlowKind; label: string }[] = [
  { kind: "revenue", label: "Revenue" },
  { kind: "fund", label: "Funding" },
  { kind: "repay", label: "Repayment" },
  { kind: "message", label: "Signed message" },
];

// Hero visual: walks through one deal, step by step, on the isometric board.
export default function MoneyFlow() {
  const reducedMotion = useReducedMotion();
  const { ref, visible } = useOnScreen<HTMLDivElement>();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const animate = visible && !reducedMotion;

  return (
    <div ref={ref} className="relative">
      <div className="pointer-events-none absolute inset-[8%_4%_22%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(242_106_46/0.22),transparent)] blur-2xl" />
      <div className="lg:-mx-[6%]">
        <FlowBoard step={STEPS[index]!} stepKey={index} animate={animate} />
      </div>

      <div className="relative z-10 -mt-[4%] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 pb-3">
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Legend">
          {LEGEND.map(({ kind, label }) => (
            <li key={kind} className="num flex items-center gap-1.5 text-[10.5px] text-muted">
              <span
                className={`h-[3px] w-3.5 rounded-full ${kind === "message" ? "opacity-70" : ""}`}
                style={{ background: kind === "message" ? `repeating-linear-gradient(90deg, ${FLOW_COLOR.message} 0 2px, transparent 2px 4px)` : FLOW_COLOR[kind] }}
              />
              {label}
            </li>
          ))}
        </ul>
        <p className="num text-[10.5px] tracking-[0.14em] text-faint uppercase">Hedera testnet · ENS Sepolia</p>
      </div>

      <StepBar
        index={index}
        running={visible}
        canPlay={!reducedMotion}
        playing={playing}
        onSelect={setIndex}
        onTogglePlay={() => setPlaying((p) => !p)}
        onDone={() => setIndex((i) => (i + 1) % STEPS.length)}
      />
    </div>
  );
}
