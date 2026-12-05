import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { ReactNode } from "react";
import { STEPS } from "./model.ts";

export const STEP_MS = 4200;

type Props = {
  index: number;
  running: boolean;
  canPlay: boolean;
  playing: boolean;
  onSelect: (index: number) => void;
  onTogglePlay: () => void;
  onDone: () => void;
};

const pad = (n: number) => String(n + 1).padStart(2, "0");

function IconButton({ label, onClick, children, strong = false }: { label: string; onClick: () => void; children: ReactNode; strong?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors ${
        strong ? "bg-fg text-bg hover:bg-white" : "border border-line text-muted hover:border-line-strong hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

// Step controls under the board: title, description, a segmented progress bar and prev / play / next.
export default function StepBar({ index, running, canPlay, playing, onSelect, onTogglePlay, onDone }: Props) {
  const step = STEPS[index]!;
  const count = STEPS.length;

  return (
    <div className="glass rounded-[20px] p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="num text-xs font-medium text-accent">{pad(index)}</span>
        <p className="min-w-0 flex-1 truncate text-[15px] font-medium tracking-[-0.01em]">
          {step.title}
          <span className="ml-2 font-normal text-muted">{step.actor}</span>
        </p>
        <div className="flex items-center gap-1.5">
          <IconButton label="Previous step" onClick={() => onSelect((index - 1 + count) % count)}>
            <ChevronLeft className="size-4" strokeWidth={2} />
          </IconButton>
          {canPlay && (
            <IconButton label={playing ? "Pause" : "Play"} onClick={onTogglePlay} strong>
              {playing ? <Pause className="size-3.5" strokeWidth={2.25} fill="currentColor" /> : <Play className="size-3.5" strokeWidth={2.25} fill="currentColor" />}
            </IconButton>
          )}
          <IconButton label="Next step" onClick={() => onSelect((index + 1) % count)}>
            <ChevronRight className="size-4" strokeWidth={2} />
          </IconButton>
        </div>
      </div>

      <p key={index} className="mt-2 min-h-[2.75rem] text-[13.5px] leading-relaxed text-muted [animation:fade-up_400ms_var(--ease-out-soft)]">
        {step.body}
      </p>

      <ol className="mt-4 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" onClick={() => onSelect(i)} className="group block w-full text-left" aria-label={`Step ${pad(i)}: ${s.title}`} aria-current={i === index ? "step" : undefined}>
              <span className="block h-[3px] overflow-hidden rounded-full bg-line-strong">
                <span
                  key={i === index ? `active-${index}` : i}
                  className="block h-full origin-left rounded-full bg-fg/80"
                  onAnimationEnd={i === index ? onDone : undefined}
                  style={{
                    transform: i < index || (i === index && !canPlay) ? "scaleX(1)" : "scaleX(0)",
                    animation: i === index && canPlay ? `step-fill ${STEP_MS}ms linear both` : undefined,
                    animationPlayState: running && playing ? "running" : "paused",
                  }}
                />
              </span>
              <span
                className={`num mt-2 hidden truncate text-[10.5px] transition-colors sm:block ${i === index ? "text-fg" : "text-faint group-hover:text-muted"}`}
              >
                {pad(i)} {s.title}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
