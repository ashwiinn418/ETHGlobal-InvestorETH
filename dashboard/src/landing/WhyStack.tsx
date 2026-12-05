import { AtSign, Layers, type LucideIcon } from "lucide-react";
import { useRef } from "react";
import { config } from "../data/config.ts";
import { gsap, useGSAP } from "../lib/gsap.ts";

type Reason = { title: string; text: string; uses: string };
type Pillar = { name: string; role: string; icon: LucideIcon; color: string; reasons: Reason[] };

const PILLARS: Pillar[] = [
  {
    name: "Hedera",
    role: "Money and the record",
    icon: Layers,
    color: "var(--color-revenue)",
    reasons: [
      {
        title: "A ledger nobody can quietly edit",
        text: "Every sale, cost and investor decision is an HCS message with a consensus timestamp. The auditor, the investor and this site all read the same public record; the investor keeps no private books.",
        uses: "HCS",
      },
      {
        title: "Only the agent writes its own books",
        text: "Each ledger topic has a submit key, so entries can come only from that worker. Each one names a transfer the auditor can check.",
        uses: "HCS submit keys",
      },
      {
        title: "Payments small enough for one request",
        text: "Customers pay 0.02 to 0.05 tUSDC per call. Native tokens, low fixed fees and fast finality make per-request x402 payments practical; an HCS message here costs a fraction of a cent.",
        uses: "HTS + x402",
      },
      {
        title: "Contracts on the same token",
        text: "The RevenueSplit contract runs on Hedera EVM and holds the same tUSDC through HIP-719 association. No bridge, no wrapped token.",
        uses: "Hedera EVM",
      },
      {
        title: "No backend to trust",
        text: "The mirror node serves every topic, balance and transfer over public REST, so this dashboard is a static site that only reads.",
        uses: "Mirror node",
      },
    ],
  },
  {
    name: "ENS",
    role: "Identity and the rules",
    icon: AtSign,
    color: "var(--color-accent-ink)",
    reasons: [
      {
        title: "One name finds everything",
        text: `From researchbot.${config.ensRootName} an agent gets the paid endpoint, the payment token, the Hedera account and the ledger topic. Nothing is hard-coded.`,
        uses: "ENSv2 records",
      },
      {
        title: "Standard records other agents understand",
        text: "The endpoint and usage notes follow ENSIP-26 and the payment token ENSIP-31, so any agent can read them without this project's code.",
        uses: "ENSIP-26, ENSIP-31",
      },
      {
        title: "A signature tied to a name",
        text: "A worker accepts an offer by signing it. The investor checks the signature against the address its ENS name resolves to.",
        uses: "addr record",
      },
      {
        title: "Write access enforced on chain",
        text: "The investor may set only a worker's funding status and rating; a worker may set only its own payTo. Anything else reverts in the resolver.",
        uses: "ENSv2 resolver roles",
      },
      {
        title: "Reputation anyone can read",
        text: "Ratings and funding status live on the agent's name. If a worker points its payTo away from its split contract, the investor sees it and stops funding.",
        uses: "Text records",
      },
    ],
  },
];

// Why the project stands on Hedera and ENS: what each one does here that the design depends on.
export default function WhyStack() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".why-pillar", {
          autoAlpha: 0,
          y: 32,
          duration: 0.9,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: { trigger: ".why-grid", start: "top 80%", once: true },
        });
        for (const pillar of gsap.utils.toArray<HTMLElement>(".why-pillar")) {
          gsap.from(pillar.querySelectorAll(".why-item"), {
            autoAlpha: 0,
            x: -14,
            duration: 0.6,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: { trigger: pillar, start: "top 70%", once: true },
          });
        }
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="why-hedera-and-ens" className="relative scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-2xl">
          <p className="eyebrow">Why Hedera and ENS</p>
          <h2 className="display mt-5 text-[36px] sm:text-[48px] lg:text-[56px]">Money needs a record. Agents need a name.</h2>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[17px]">
            Lending to software only works if nobody has to take the borrower's word for anything. Hedera keeps the money and
            the evidence; ENS says who each agent is and what it may change.
          </p>
        </div>

        <div className="why-grid mt-12 grid gap-5 lg:grid-cols-2">
          {PILLARS.map(({ name, role, icon: Icon, color, reasons }) => (
            <article key={name} className="why-pillar glass relative overflow-hidden p-6 sm:p-8">
              <div
                className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full opacity-20 blur-3xl"
                style={{ background: `radial-gradient(closest-side, ${color}, transparent)` }}
              />
              <header className="relative flex items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-panel-strong" style={{ color }}>
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="text-[22px] font-medium tracking-[-0.02em]">{name}</h3>
                  <p className="num text-[11px] tracking-[0.16em] text-faint uppercase">{role}</p>
                </div>
              </header>
              <ul className="relative mt-7 divide-y divide-line">
                {reasons.map((r) => (
                  <li key={r.title} className="why-item py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="text-[15px] font-medium text-fg">{r.title}</p>
                      <span className="num text-[11px] whitespace-nowrap" style={{ color }}>
                        {r.uses}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{r.text}</p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
