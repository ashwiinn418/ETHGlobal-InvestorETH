import type { Deal } from "@agent-investor/shared/deals";
import type { Decision, Ledger, RatingEntry } from "../data/snapshot.ts";
import { toMs } from "../lib/format.ts";
import type { PeriodBar } from "./charts/PeriodBars.tsx";

type Of<T extends Decision["type"]> = Extract<Decision, { type: T }>;
export const ofType = <T extends Decision["type"]>(decisions: Decision[], type: T) => decisions.filter((m): m is Of<T> => m.type === type);

function cumulative(events: { t: number; v: number }[]) {
  let total = 0;
  return events.map((e) => ({ t: e.t, v: (total += e.v) }));
}

// Capital out (tranches) and capital back (the investor's share of each split distribution).
export function capitalSeries(decisions: Decision[]) {
  const deployed = cumulative(ofType(decisions, "TRANCHE_RELEASED").map((m) => ({ t: toMs(m.consensusTimestamp), v: m.amount })));
  const repaid = cumulative(ofType(decisions, "REPAYMENT").map((m) => ({ t: toMs(m.consensusTimestamp), v: m.investorAmount })));
  return { deployed, repaid };
}

export function ledgerTotals(ledger: Ledger) {
  const revenueEntries = ledger.filter((e) => e.type === "revenue");
  const revenue = revenueEntries.reduce((sum, e) => sum + e.amount, 0);
  const cost = ledger.filter((e) => e.type === "cost").reduce((sum, e) => sum + e.amount, 0);
  return { revenue, cost, margin: revenue > 0 ? (revenue - cost) / revenue : 0, payers: new Set(revenueEntries.map((e) => e.counterparty)).size };
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

// Ledger entries grouped by the period the worker stamped on them, labelled with the period's first entry time.
export function periodBars(ledger: Ledger): PeriodBar[] {
  const byPeriod = new Map<number, PeriodBar>();
  for (const e of ledger) {
    const bar = byPeriod.get(e.period) ?? { key: e.period, label: clock.format(toMs(e.ts)), revenue: 0, cost: 0 };
    bar[e.type === "revenue" ? "revenue" : "cost"] += e.amount;
    byPeriod.set(e.period, bar);
  }
  return [...byPeriod.values()].sort((a, b) => a.key - b.key);
}

export function latestRatings(ratings: RatingEntry[]): RatingEntry[] {
  const latest = new Map<string, RatingEntry>();
  for (const r of ratings) latest.set(r.ensName, r);
  return [...latest.values()].sort((a, b) => b.score - a.score);
}

// A deal's story: the agent's pitch, audit and scoring that led to it, then every message about the offer.
export function dealHistory(decisions: Decision[], deal: Deal): Decision[] {
  const first = decisions.findIndex((m) => "offerId" in m && m.offerId === deal.offerId);
  if (first < 0) return [];
  const pitch = decisions.findLastIndex((m, i) => i < first && m.type === "PITCH_RECEIVED" && m.ensName === deal.ensName);
  return decisions.filter((m, i) =>
    "offerId" in m && m.offerId === deal.offerId ? true : pitch >= 0 && i >= pitch && i < first && m.ensName === deal.ensName,
  );
}

export const newestFirst = <T extends { consensusTimestamp: string }>(items: T[]) =>
  [...items].sort((a, b) => toMs(b.consensusTimestamp) - toMs(a.consensusTimestamp));
