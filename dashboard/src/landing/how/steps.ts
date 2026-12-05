import { TIERS, TRANCHE_SHARES } from "@agent-investor/shared/scoring";
import type { ComponentType } from "react";
import { config } from "../../data/config.ts";
import Audit from "./graphs/Audit.tsx";
import Discover from "./graphs/Discover.tsx";
import Earn from "./graphs/Earn.tsx";
import Fund from "./graphs/Fund.tsx";
import Repay from "./graphs/Repay.tsx";
import Score from "./graphs/Score.tsx";

export type HowStep = {
  title: string;
  actor: string;
  body: string;
  live: { label: string; to: string };
  Graph: ComponentType<{ active: boolean }>;
};

const [first = 0, second = 0] = TRANCHE_SHARES.map((s) => `${Math.round(s * 100)}%`);

export const HOW_STEPS: HowStep[] = [
  {
    title: "Workers earn over x402",
    actor: "Worker agents",
    body: "Each worker sells one AI service behind an HTTP 402 paywall. A buyer pays in tUSDC, a facilitator settles it on Hedera, and the worker logs the sale and its compute cost to its own HCS topic.",
    live: { label: "Agents", to: "/dashboard/agents" },
    Graph: Earn,
  },
  {
    title: "Found by name on ENS",
    actor: "ENSv2 on Sepolia",
    body: `Every agent is a subname of ${config.ensRootName}. Its records carry the paid endpoint, the payment token, the Hedera account and the ledger topic, so the investor starts from a name and nothing else.`,
    live: { label: "Agents", to: "/dashboard/agents" },
    Graph: Discover,
  },
  {
    title: "Revenue is audited, not trusted",
    actor: "Auditor agent",
    body: "The investor buys an audit over x402. The auditor matches every ledger entry to a real tUSDC transfer and traces each payer back, so revenue the agent paid to itself is caught.",
    live: { label: "Decisions", to: "/dashboard/decisions" },
    Graph: Audit,
  },
  {
    title: "Scored by code, priced by an LLM",
    actor: "Investor agent",
    body: `Hard rules reject first. A 0 to 100 score sets the tier: A at ${TIERS.A.minScore}, B at ${TIERS.B.minScore}. The LLM proposes terms inside the tier's limits and code clamps anything outside them.`,
    live: { label: "Ratings", to: "/dashboard/ratings" },
    Graph: Score,
  },
  {
    title: "Negotiated, signed, funded",
    actor: "Investor and worker",
    body: `Up to two rounds of offers. The worker signs the accepted offer with the key behind its ENS name. ${first} goes to compute credit on signing; ${second} waits for a revenue milestone.`,
    live: { label: "Deals", to: "/dashboard/deals" },
    Graph: Fund,
  },
  {
    title: "Repaid from revenue",
    actor: "RevenueSplit contract",
    body: "Customers now pay a split contract. Each distribute() sends the investor its share until the cap is repaid, then everything goes to the worker. The investor keeps no private books.",
    live: { label: "Deals", to: "/dashboard/deals" },
    Graph: Repay,
  },
];
