import type { ReactNode } from "react";

const TONES = {
  neutral: "border-line bg-panel text-muted",
  accent: "border-accent/25 bg-accent-soft text-accent-ink",
  good: "border-good/25 bg-good-soft text-good",
  bad: "border-bad/25 bg-bad-soft text-bad",
  warn: "border-warn/25 bg-warn-soft text-warn",
};

export type Tone = keyof typeof TONES;

// Mono chip for HCS message types, tech names and statuses.
export default function Chip({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`num inline-flex items-center gap-1.5 rounded-chip border px-2 py-0.5 text-xs whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}
