import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "../../lib/gsap.ts";
import { useReducedMotion } from "../../lib/useReducedMotion.ts";

// Builds a paused GSAP timeline scoped to the returned ref and replays it whenever the step becomes active.
// With reduced motion the timeline jumps straight to its end state.
export function useStepTimeline(active: boolean, build: (tl: gsap.core.Timeline) => void) {
  const scope = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out", duration: 0.6 } });
      build(tl);
      timeline.current = tl;
    },
    { scope },
  );

  useEffect(() => {
    const tl = timeline.current;
    if (!tl || !active) return;
    if (reduced) tl.progress(1);
    else tl.restart();
  }, [active, reduced]);

  return scope;
}
