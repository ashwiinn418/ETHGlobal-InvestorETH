import { PAYMENT_PREFERENCE_KEY, agentTextKeysFor } from "@agent-investor/shared/records";
import { Bot, Search } from "lucide-react";
import { config } from "../../../data/config.ts";
import { useStepTimeline } from "../useStepTimeline.ts";
import { Card, Pill } from "./Frame.tsx";

const KEYS = agentTextKeysFor(config.ensRootName);
const NAME = `researchbot.${config.ensRootName}`;

// What each record holds, described rather than copied: the dashboard shows the live values.
const RECORDS = [
  { key: KEYS.description, value: "what the agent sells" },
  { key: KEYS.x402Endpoint, value: "paid HTTPS endpoint", target: true },
  { key: PAYMENT_PREFERENCE_KEY, value: "tUSDC on Hedera EVM 296" },
  { key: KEYS.hederaAccount, value: "Hedera account 0.0.N", target: true },
  { key: KEYS.hederaLedger, value: "HCS ledger topic", target: true },
  { key: KEYS.fundingStatus, value: "written by the investor" },
  { key: KEYS.rating, value: "written by the investor" },
];

export default function Discover({ active }: { active: boolean }) {
  const scope = useStepTimeline(active, (tl) => {
    tl.from(".d-query", { autoAlpha: 0, y: 8 })
      .fromTo(".d-typed", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "steps(24)" }, 0.2)
      .from(".d-card", { autoAlpha: 0, y: 14 }, 0.9)
      .from(".d-row", { autoAlpha: 0, x: -10, stagger: 0.09, duration: 0.45 }, 1.05)
      .fromTo(".d-scan", { yPercent: -100, autoAlpha: 1 }, { yPercent: 700, autoAlpha: 0, duration: 1.2, ease: "power1.inOut" }, 1.1)
      .to(".d-target-row", { backgroundColor: "rgb(242 106 46 / 0.10)", duration: 0.3, stagger: 0.12 }, 1.9)
      .from(".d-chip", { autoAlpha: 0, y: 8, scale: 0.94, stagger: 0.12 }, 2.0);
  });

  return (
    <div ref={scope} className="flex h-full flex-col gap-3">
      <div className="d-query flex h-10 items-center gap-2.5 rounded-xl border border-line-strong bg-bg-raised px-3">
        <Search className="size-3.5 shrink-0 text-faint" strokeWidth={1.75} />
        <span className="d-typed num min-w-0 truncate text-[12.5px] text-fg">
          resolve(<span className="text-accent-ink">"{NAME}"</span>)
        </span>
        <span className="h-4 w-px shrink-0 animate-pulse bg-accent" />
      </div>

      <Card
        caption="ENS records · Sepolia"
        className="d-card relative min-h-0 flex-1 overflow-hidden"
        aside={
          <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted">
            <Bot className="size-3.5 shrink-0 text-accent" strokeWidth={1.75} />
            <span className="num truncate">{NAME}</span>
          </span>
        }
      >
        <span className="d-scan pointer-events-none absolute inset-x-0 top-10 h-10 bg-[linear-gradient(180deg,transparent,rgb(242_106_46/0.16),transparent)]" />
        <ul className="relative space-y-0.5">
          {RECORDS.map((r) => (
            <li
              key={r.key}
              className={`d-row grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-center gap-3 rounded-md px-2 py-1.5 ${r.target ? "d-target-row" : ""}`}
            >
              <span className="num truncate text-[11.5px] text-accent-ink">{r.key}</span>
              <span className="truncate text-right text-[12px] text-muted">{r.value}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Pill className="d-chip" color="var(--color-warn)">
          x402 endpoint
        </Pill>
        <Pill className="d-chip" color="var(--color-revenue)">
          Hedera account
        </Pill>
        <Pill className="d-chip" color="var(--color-repay)">
          HCS ledger
        </Pill>
        <span className="d-chip self-center text-[12px] text-faint">found from the name alone</span>
      </div>
    </div>
  );
}
