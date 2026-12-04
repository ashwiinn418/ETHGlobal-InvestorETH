import { Output, generateText } from "ai";
import { z } from "zod";
import { type AuditReport, type Limits, type Metrics, type Terms, validateTerms } from "@agent-investor/shared";
import { llm, llmTimeout } from "../llm.ts";

const TUSDC = 1_000_000;
const tusdc = (units: number) => Math.round(units) / TUSDC;
const ratio = (x: number) => Math.round(x * 1000) / 1000;

const Decision = z.object({
  decision: z.enum(["fund", "reject"]),
  amount: z.number().describe("tUSDC to invest, 0 when rejecting"),
  sharePct: z.number().describe("Percent of the agent's revenue paid to the investor until the cap is reached"),
  cap: z.number().describe("Total repayment as a multiple of the amount, e.g. 1.3"),
  reason: z.string().describe("One or two sentences citing the numbers, at most 280 characters"),
});

const SYSTEM = `You are the investment committee of an investor agent. It funds AI agents' running costs in tUSDC and is repaid with a share of their revenue until a repayment cap is reached.
Decide from the numbers given only. The agent already passed the hard rules and earned the tier shown; a request above limits.maxAmountTusdc is normal and is not a reason to reject, since you offer at most that limit.
Reject only if the numbers show the agent is a poor investment. Periods with zero revenue are gaps in activity, not missing data.
If you fund: amount <= limits.maxAmountTusdc, sharePct between limits.shareMinPct and limits.shareMaxPct, cap between 1 and limits.maxCap.
Offer less than the maximum when growth is weak, margins are thin or revenue depends on few payers.`;

export type DecisionInput = {
  tier: "A" | "B";
  score: number;
  requestedAmount: number;
  metrics: Metrics;
  audit: AuditReport;
  limits: Limits;
};

// The prompt carries only numbers computed from on-chain data and code-written flags; nothing the worker wrote.
export async function decide(input: DecisionInput): Promise<Terms> {
  const { metrics, audit, limits } = input;
  const facts = {
    tier: input.tier,
    score: input.score,
    requestedAmountTusdc: tusdc(input.requestedAmount),
    limits: {
      maxAmountTusdc: tusdc(limits.maxAmount),
      shareMinPct: limits.shareMin,
      shareMaxPct: limits.shareMax,
      maxCap: limits.maxCap,
    },
    ledger: {
      periods: metrics.periods.length,
      revenuePerPeriodTusdc: metrics.periods.map((p) => tusdc(p.revenue)),
      costPerPeriodTusdc: metrics.periods.map((p) => tusdc(p.cost)),
      margin: ratio(metrics.margin),
      growthLastPeriod: ratio(metrics.growth),
    },
    audit: {
      ledgerMatchesChain: audit.ledgerMatchesChain,
      uniquePayers: audit.uniquePayers,
      top2Share: ratio(audit.top2Share),
      newWalletShare: ratio(audit.newWalletShare),
      flags: audit.flags,
    },
  };

  const { output } = await generateText({
    model: llm(),
    abortSignal: llmTimeout(),
    output: Output.object({ schema: Decision }),
    system: SYSTEM,
    prompt: JSON.stringify(facts),
  });
  return validateTerms({ ...output, amount: output.amount * TUSDC }, limits);
}
