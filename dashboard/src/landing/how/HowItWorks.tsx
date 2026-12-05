import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ScrollTrigger, gsap, useGSAP } from "../../lib/gsap.ts";
import { useMediaQuery } from "../../lib/useMediaQuery.ts";
import { useReducedMotion } from "../../lib/useReducedMotion.ts";
import { HOW_STEPS, type HowStep } from "./steps.ts";

const pad = (i: number) => String(i + 1).padStart(2, "0");
const COUNT = HOW_STEPS.length;

function LiveLink({ step }: { step: HowStep }) {
  return (
    <Link to={step.live.to} className="inline-flex items-center gap-1 text-[13px] text-accent-ink hover:text-accent">
      See it live in {step.live.label}
      <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
    </Link>
  );
}

function Heading() {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">How it works</p>
      <h2 className="display mt-5 text-[36px] sm:text-[48px] lg:text-[56px]">From first sale to final repayment.</h2>
      <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[17px]">
        Six steps, each one an agent acting on Hedera or ENS and each one posted to HCS, so anyone can check the investor's
        work.
      </p>
    </div>
  );
}

// Desktop: the section is six screens tall; the panel stays put while scroll picks the step.
function Pinned() {
  const [index, setIndex] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const st = ScrollTrigger.create({
        trigger: wrapper.current,
        start: "top 64px",
        end: "bottom bottom",
        onUpdate: (self) => setIndex(Math.min(COUNT - 1, Math.floor(self.progress * COUNT))),
      });
      trigger.current = st;
      gsap.fromTo(".hw-rail", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: wrapper.current, start: "top 64px", end: "bottom bottom", scrub: 0.4 } });
    },
    { scope: wrapper },
  );

  const go = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    window.scrollTo({ top: st.start + ((st.end - st.start) * (i + 0.5)) / COUNT, behavior: reduced ? "auto" : "smooth" });
  };

  const step = HOW_STEPS[index]!;
  return (
    <div ref={wrapper} style={{ height: `${COUNT * 70 + 30}vh` }}>
      <div className="sticky top-16 flex h-[calc(100dvh-64px)] items-center">
        <div className="grid w-full grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-12 xl:gap-16">
          <ol className="relative space-y-1">
            <span className="absolute top-3 bottom-3 left-[19px] w-px bg-line" />
            <span className="hw-rail absolute top-3 bottom-3 left-[19px] w-px origin-top bg-[linear-gradient(180deg,#ff6a26,#ffb27a)]" />
            {HOW_STEPS.map((s, i) => {
              const on = i === index;
              return (
                <li key={s.title} className="relative">
                  <button type="button" onClick={() => go(i)} className="group flex w-full items-start gap-4 rounded-2xl py-2.5 pr-3 text-left" aria-current={on ? "step" : undefined}>
                    <span
                      className={`num relative z-10 grid size-10 shrink-0 place-items-center rounded-full border text-[12px] transition-colors duration-300 ${
                        on ? "border-accent bg-accent-strong text-on-accent shadow-[0_0_24px_-4px_#ff6a26]" : i < index ? "border-accent/40 bg-bg text-accent-ink" : "border-line-strong bg-bg text-faint"
                      }`}
                    >
                      {pad(i)}
                    </span>
                    <span className="min-w-0 pt-2">
                      <span className={`block text-[16px] font-medium tracking-[-0.015em] transition-colors duration-300 ${on ? "text-fg" : "text-muted group-hover:text-fg"}`}>{s.title}</span>
                      <span className={`grid transition-[grid-template-rows,opacity] duration-500 ease-(--ease-out-soft) ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                        <span className="overflow-hidden">
                          <span className="block pt-2 text-[14px] leading-relaxed text-muted">{s.body}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="glass relative overflow-hidden p-5 xl:p-6">
            <div className="pointer-events-none absolute -top-32 -right-32 size-[360px] rounded-full bg-[radial-gradient(closest-side,rgb(242_106_46/0.13),transparent)]" />
            <div className="relative mb-4 flex items-center justify-between gap-4">
              <p className="num text-[11px] tracking-[0.16em] text-faint uppercase">
                <span className="text-accent-ink">{pad(index)}</span> / {pad(COUNT - 1)} · {step.actor}
              </p>
              <LiveLink step={step} />
            </div>
            <div className="relative h-[460px]">
              {HOW_STEPS.map(({ title, Graph }, i) => (
                <div
                  key={title}
                  className={`absolute inset-0 transition-[opacity,translate] duration-500 ease-(--ease-out-soft) ${i === index ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
                  aria-hidden={i !== index}
                >
                  <Graph active={i === index} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Phones and tablets: one card per step; each graph plays when its card scrolls into view.
function StackedStep({ step, i }: { step: HowStep; i: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry?.isIntersecting ?? false), { rootMargin: "-25% 0px -25% 0px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const { Graph } = step;
  return (
    <li ref={ref} className="glass overflow-hidden p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="num grid size-9 shrink-0 place-items-center rounded-full bg-accent-strong text-[12px] text-on-accent">{pad(i)}</span>
        <p className="num truncate text-[11px] tracking-[0.16em] text-faint uppercase">{step.actor}</p>
      </div>
      <h3 className="mt-4 text-[21px] font-medium tracking-[-0.02em]">{step.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{step.body}</p>
      <div className="mt-5">
        <Graph active={active} />
      </div>
      <div className="mt-4">
        <LiveLink step={step} />
      </div>
    </li>
  );
}

export default function HowItWorks() {
  const desktop = useMediaQuery("(min-width: 1024px)");
  return (
    <section id="how-it-works" className="relative scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-7xl px-5 pt-20 pb-16 sm:px-8 sm:pt-28 lg:pb-8">
        <Heading />
        <div className="mt-12 lg:mt-4">
          {desktop ? (
            <Pinned />
          ) : (
            <ol className="space-y-5">
              {HOW_STEPS.map((step, i) => (
                <StackedStep key={step.title} step={step} i={i} />
              ))}
            </ol>
          )}
        </div>
        <p className="mt-8 text-[12.5px] text-faint lg:mt-0">Graphs are schematic. Live figures are on the dashboard, read from Hedera and ENS.</p>
      </div>
    </section>
  );
}
