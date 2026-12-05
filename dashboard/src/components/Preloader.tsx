import { useRef, useState } from "react";
import { gsap, useGSAP } from "../lib/gsap.ts";
import { useReducedMotion } from "../lib/useReducedMotion.ts";
import Logo from "./Logo.tsx";

const STATUS = ["Reading HCS ledgers", "Auditing revenue", "Scoring agents", "Funding compute", "Collecting repayments"];

// A decorative candlestick series: a seeded walk that trends up toward the cap line. Not data.
const W = 480;
const H = 200;
const COUNT = 22;
const CANDLES = (() => {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let close = 30;
  return Array.from({ length: COUNT }, (_, i) => {
    const open = close;
    close = open + (rand() - 0.32) * 14 + i * 0.35;
    const high = Math.max(open, close) + rand() * 6;
    const low = Math.min(open, close) - rand() * 6;
    return { open, close, high, low };
  });
})();
const LO = Math.min(...CANDLES.map((c) => c.low));
const HI = Math.max(...CANDLES.map((c) => c.high));
const CAP_Y = 26;
const y = (v: number) => H - 14 - ((v - LO) / (HI - LO)) * (H - 14 - CAP_Y - 8);
const STEP = W / COUNT;
const x = (i: number) => STEP * i + STEP / 2;
const TREND = CANDLES.map((_, i) => {
  const window = CANDLES.slice(Math.max(0, i - 2), i + 1);
  return window.reduce((sum, c) => sum + c.close, 0) / window.length;
});
const TREND_PATH = `${TREND.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("")}L${W},${CAP_Y}`;

function Chart() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="pl-area" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ff6a26" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ff6a26" stopOpacity="0" />
        </linearGradient>
        <filter id="pl-glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="0" x2={W} y1={CAP_Y + (H - CAP_Y) * f} y2={CAP_Y + (H - CAP_Y) * f} stroke="rgb(255 255 255 / 0.05)" />
      ))}
      <g className="pl-cap">
        <line x1="0" x2={W} y1={CAP_Y} y2={CAP_Y} stroke="#a07ef0" strokeDasharray="3 5" strokeWidth="1.25" />
        <text x={W} y={CAP_Y - 8} textAnchor="end" className="fill-[#a07ef0] font-mono text-[10px] tracking-[0.14em]">
          REPAYMENT CAP
        </text>
      </g>
      <path className="pl-area" d={`${TREND_PATH}L${W},${H}L${x(0)},${H}Z`} fill="url(#pl-area)" />
      {CANDLES.map((c, i) => {
        const up = c.close >= c.open;
        const top = y(Math.max(c.open, c.close));
        const body = Math.max(2, Math.abs(y(c.open) - y(c.close)));
        return (
          <g key={i} className="pl-candle" style={{ transformOrigin: `${x(i)}px ${top + body / 2}px` }}>
            <line x1={x(i)} x2={x(i)} y1={y(c.high)} y2={y(c.low)} stroke={up ? "#ff8a52" : "rgb(255 255 255 / 0.28)"} strokeWidth="1" />
            <rect
              x={x(i) - STEP * 0.28}
              y={top}
              width={STEP * 0.56}
              height={body}
              rx="1.5"
              fill={up ? "#ff6a26" : "#0d0e14"}
              stroke={up ? "#ff6a26" : "rgb(255 255 255 / 0.32)"}
            />
          </g>
        );
      })}
      <path className="pl-trend" d={TREND_PATH} fill="none" stroke="#ffb27a" strokeWidth="5" opacity="0.5" filter="url(#pl-glow)" />
      <path className="pl-trend" d={TREND_PATH} fill="none" stroke="#ffd0ad" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="pl-hit" cx={W} cy={CAP_Y} r="4" fill="#a07ef0" />
    </svg>
  );
}

// Intro: candles print, a trend line climbs to the repayment cap, then a curtain lifts. Plays on every page load.
export default function Preloader() {
  const [show, setShow] = useState(true);
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (!show) return;
      document.documentElement.style.overflow = "hidden";
      const finish = () => {
        document.documentElement.style.overflow = "";
        setShow(false);
      };

      if (reduced) {
        gsap.to(root.current, { autoAlpha: 0, duration: 0.3, delay: 0.5, onComplete: finish });
        return;
      }

      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" }, onComplete: finish });
      const meter = { v: 0 };
      tl.from(".pl-frame", { autoAlpha: 0, y: 14, duration: 0.6 })
        .from(".pl-candle", { scaleY: 0, autoAlpha: 0, duration: 0.5, stagger: 0.055, ease: "back.out(2)" }, 0.15)
        .from(".pl-trend", { drawSVG: 0, duration: 1.55, ease: "power2.inOut" }, 0.45)
        .fromTo(".pl-area", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.55, ease: "power2.inOut" }, 0.45)
        .from(".pl-cap", { autoAlpha: 0, x: -12, duration: 0.6 }, 0.35)
        .to(
          meter,
          {
            v: 100,
            duration: 1.9,
            ease: "power2.inOut",
            onUpdate: () => {
              if (counter.current) counter.current.textContent = String(Math.round(meter.v)).padStart(3, "0");
              const line = STATUS[Math.min(STATUS.length - 1, Math.floor((meter.v / 100) * STATUS.length))]!;
              if (status.current && status.current.textContent !== line) status.current.textContent = line;
            },
          },
          0.15,
        )
        .from(".pl-bar", { scaleX: 0, duration: 1.9, ease: "power2.inOut" }, 0.15)
        .from(".pl-hit", { scale: 0, transformOrigin: "50% 50%", duration: 0.45, ease: "back.out(3)" }, 1.95)
        .to(".pl-hit", { scale: 2.6, autoAlpha: 0, transformOrigin: "50% 50%", duration: 0.6, ease: "power2.out" }, 2.2)
        .to(".pl-frame", { y: -24, autoAlpha: 0, duration: 0.5, ease: "power2.in" }, 2.45)
        .to(".pl-curtain", { clipPath: "inset(0% 0% 100% 0%)", duration: 0.9, ease: "expo.inOut", stagger: { each: 0.1, from: "end" } }, 2.6);

      // Start once the fonts are in, so the counter and wordmark never swap typefaces mid-animation.
      let live = true;
      document.fonts.ready.then(() => {
        if (live) tl.play();
      });
      return () => {
        live = false;
        document.documentElement.style.overflow = "";
      };
    },
    { scope: root, dependencies: [show, reduced] },
  );

  if (!show) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[100]" role="status" aria-label="Loading Agent Investor">
      <div className="pl-curtain absolute inset-0 bg-accent-strong [clip-path:inset(0%_0%_0%_0%)]" />
      <div className="pl-curtain absolute inset-0 overflow-hidden bg-bg [clip-path:inset(0%_0%_0%_0%)]">
        <div className="dot-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 size-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(242_106_46/0.14),transparent)] blur-2xl" />

        <div className="pl-frame relative mx-auto flex h-full w-full max-w-[560px] flex-col justify-center px-5">
          <div className="mb-8 flex items-center justify-between gap-4">
            <div className="pointer-events-none">
              <Logo />
            </div>
            <span className="num text-[11px] tracking-[0.16em] text-faint uppercase">Hedera testnet</span>
          </div>

          <Chart />

          <div className="mt-8 flex items-end justify-between gap-6">
            <div className="min-w-0">
              <p className="num text-[10.5px] tracking-[0.18em] text-faint uppercase">Investor agent</p>
              <span ref={status} className="mt-2 block truncate text-[15px] text-muted">
                {reduced ? STATUS.at(-1) : STATUS[0]}
              </span>
            </div>
            <p className="num shrink-0 text-[44px] leading-none font-medium tracking-[-0.04em] text-fg sm:text-[56px]">
              <span ref={counter}>{reduced ? "100" : "000"}</span>
              <span className="text-accent">%</span>
            </p>
          </div>
          <div className="mt-5 h-px w-full bg-line">
            <div className="pl-bar h-px w-full origin-left bg-[linear-gradient(90deg,#ff6a26,#ffb27a)] shadow-[0_0_12px_#ff6a26]" />
          </div>
        </div>
      </div>
    </div>
  );
}
