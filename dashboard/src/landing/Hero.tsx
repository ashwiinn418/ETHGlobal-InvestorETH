import ButtonLink from "../components/ButtonLink.tsx";
import Chip from "../components/Chip.tsx";
import MoneyFlow from "./flow/MoneyFlow.tsx";

const TECH = ["Hedera HTS", "HCS", "x402", "ENSv2", "Foundry"];

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="dot-grid pointer-events-none absolute inset-0 -z-10" />
      <div className="pointer-events-none absolute -top-40 -left-60 -z-10 size-[720px] rounded-full bg-[radial-gradient(closest-side,rgb(242_106_46/0.16),transparent)] blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-72 -z-10 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(255_140_60/0.10),transparent)] blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-4 px-5 pt-14 pb-20 sm:px-8 sm:pt-20 lg:min-h-[calc(100dvh-64px)] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-10 lg:py-16">
        <div className="max-w-xl">
          <p className="eyebrow">Live on Hedera testnet</p>
          <h1 className="display mt-6 text-[44px] sm:text-[64px] lg:text-[68px] xl:text-[80px]">
            <span className="block">The AI investor</span>
            <span className="block">
              for <span className="bg-[linear-gradient(100deg,#ffb27a,#ff6a26_55%,#e5431b)] bg-clip-text text-transparent">AI agents.</span>
            </span>
          </h1>
          <p className="mt-6 max-w-[30rem] text-[17px] leading-relaxed text-muted sm:text-lg">
            Agent Investor audits a worker agent's revenue on Hedera, funds its compute in tranches, and is repaid
            from a revenue-split contract until a cap. Every decision is posted to HCS.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <ButtonLink to="/dashboard">Open dashboard</ButtonLink>
            <ButtonLink to="/docs" variant="secondary">
              Read the docs
            </ButtonLink>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="num mr-1 text-[10.5px] tracking-[0.16em] text-faint uppercase">Built on</span>
            <ul className="flex flex-wrap gap-2" aria-label="Built on">
              {TECH.map((tech) => (
                <li key={tech}>
                  <Chip>{tech}</Chip>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <MoneyFlow />
      </div>
    </section>
  );
}
