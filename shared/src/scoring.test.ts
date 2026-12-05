import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  type Guardrails,
  type Limits,
  hardRejectReasons,
  ledgerMetrics,
  score,
  termLimits,
  tierFor,
  validateTerms,
} from "./scoring.ts";
import type { AuditReport, LedgerEntry } from "./types.ts";

const entry = (type: LedgerEntry["type"], amount: number, period: number): LedgerEntry => ({
  type,
  amount,
  period,
  token: "0.0.1",
  counterparty: "0.0.2",
  txId: `0.0.2@${period}.${amount}`,
  ts: "2026-01-01T00:00:00.000Z",
});

const audit = (overrides: Partial<AuditReport> = {}): AuditReport => ({
  ensName: "bot.agentvc.eth",
  hederaAccount: "0.0.9",
  ledgerTopic: "0.0.10",
  revenueEntries: 40,
  ledgerMatchesChain: true,
  uniquePayers: 12,
  top2Share: 0.2,
  circularFunding: [],
  newWalletShare: 0,
  flags: [],
  ...overrides,
});

const healthy = [
  entry("revenue", 400, 10),
  entry("cost", 80, 10),
  entry("revenue", 650, 11),
  entry("cost", 130, 11),
  entry("revenue", 950, 12),
  entry("cost", 190, 12),
];

describe("ledgerMetrics", () => {
  it("totals complete periods and measures growth from the last two", () => {
    const m = ledgerMetrics(healthy, 13);
    assert.equal(m.periods.length, 3);
    assert.equal(m.revenue, 2000);
    assert.equal(m.cost, 400);
    assert.equal(m.margin, 0.8);
    assert.ok(Math.abs(m.growth - (950 / 650 - 1)) < 1e-9);
    assert.ok(Math.abs(m.avgRevenue - 2000 / 3) < 1e-9);
  });

  it("ignores the current period and skips periods without activity", () => {
    const m = ledgerMetrics([...healthy, entry("revenue", 1300, 30), entry("revenue", 100, 31)], 31);
    assert.deepEqual(
      m.periods.map((p) => p.period),
      [10, 11, 12, 30],
    );
    assert.equal(m.revenue, 3300);
    assert.ok(Math.abs(m.growth - (1300 / 950 - 1)) < 1e-9);
    assert.equal(m.avgRevenue, 3300 / 4);
  });

  it("is empty without complete periods", () => {
    assert.equal(ledgerMetrics(healthy, 10).periods.length, 0);
  });
});

describe("hardRejectReasons", () => {
  const m = ledgerMetrics(healthy, 13);

  it("passes a healthy agent", () => {
    assert.deepEqual(hardRejectReasons(m, audit()), []);
  });

  it("rejects each rule", () => {
    const cases: [Partial<AuditReport>, RegExp][] = [
      [{ uniquePayers: 4 }, /unique payers/],
      [{ top2Share: 0.51 }, /Top 2 payers/],
      [{ circularFunding: ["0.0.7"] }, /Circular money/],
      [{ ledgerMatchesChain: false }, /does not match/],
    ];
    for (const [overrides, reason] of cases) assert.match(hardRejectReasons(m, audit(overrides)).join(), reason);
  });

  it("rejects non-positive margin and short history", () => {
    const loss = ledgerMetrics([entry("revenue", 100, 10), entry("cost", 100, 10), entry("revenue", 1, 11), entry("cost", 1, 11)], 12);
    assert.match(hardRejectReasons(loss, audit()).join(), /margin/);
    assert.match(hardRejectReasons(ledgerMetrics(healthy.slice(0, 2), 13), audit()).join(), /period\(s\) of history/);
  });
});

describe("score and tier", () => {
  it("stays within 0-100", () => {
    const best = score(ledgerMetrics(healthy, 13), audit({ top2Share: 0 }));
    assert.ok(best.score <= 100 && best.score >= 90);
    const worst = score(ledgerMetrics([], 13), audit({ uniquePayers: 0, top2Share: 1 }));
    assert.equal(worst.score, 8); // flat growth alone earns 25 * 0.25 / 0.75
  });

  it("maps score to tier, and any hard reject to REJECT", () => {
    assert.equal(tierFor(75, []), "A");
    assert.equal(tierFor(74, []), "B");
    assert.equal(tierFor(50, []), "B");
    assert.equal(tierFor(49, []), "REJECT");
    assert.equal(tierFor(99, ["circular"]), "REJECT");
  });
});

describe("termLimits", () => {
  const m = ledgerMetrics(healthy, 13);
  const guardrails: Guardrails = { maxPerDeal: 10_000, maxBalanceShare: 0.2, approvalThreshold: 5_000 };

  it("uses periods of average revenue per tier", () => {
    assert.equal(termLimits("A", m, guardrails, 99_999, 99_999).maxAmount, 1333);
    assert.equal(termLimits("B", m, guardrails, 99_999, 99_999).maxAmount, 666);
  });

  it("is capped by request, deal size and 20% of the investor balance", () => {
    assert.equal(termLimits("A", m, guardrails, 500, 99_999).maxAmount, 500);
    assert.equal(termLimits("A", m, { ...guardrails, maxPerDeal: 300 }, 99_999, 99_999).maxAmount, 300);
    assert.equal(termLimits("A", m, guardrails, 99_999, 1000).maxAmount, 200);
  });
});

describe("validateTerms", () => {
  const limits: Limits = { maxAmount: 1000, shareMin: 10, shareMax: 15, maxCap: 1.3 };

  it("keeps a proposal inside the limits unchanged", () => {
    const terms = validateTerms({ decision: "fund", amount: 800, sharePct: 12.5, cap: 1.3, reason: "ok" }, limits);
    assert.deepEqual(terms, { decision: "fund", amount: 800, sharePct: 12.5, cap: 1.3, reason: "ok", clamped: [] });
  });

  it("clamps amount, share and cap to the limits and notes it", () => {
    const terms = validateTerms({ decision: "fund", amount: 5000, sharePct: 30, cap: 2, reason: "greedy" }, limits);
    assert.equal(terms.amount, 1000);
    assert.equal(terms.sharePct, 15);
    assert.equal(terms.cap, 1.3);
    assert.equal(terms.clamped.length, 3);
    assert.equal(validateTerms({ decision: "fund", amount: 500, sharePct: 5, cap: 1.1, reason: "" }, limits).sharePct, 10);
  });

  it("rejects invalid numbers and respects an LLM reject", () => {
    for (const bad of [0, -1, Number.NaN]) {
      assert.equal(validateTerms({ decision: "fund", amount: bad, sharePct: 12, cap: 1.2, reason: "" }, limits).decision, "reject");
    }
    const reject = validateTerms({ decision: "reject", amount: 900, sharePct: 12, cap: 1.2, reason: "weak" }, limits);
    assert.deepEqual([reject.decision, reject.amount, reject.reason], ["reject", 0, "weak"]);
  });

  it("rejects when the limits leave no room, and truncates the reason", () => {
    assert.equal(validateTerms({ decision: "fund", amount: 1, sharePct: 12, cap: 1.2, reason: "" }, { ...limits, maxAmount: 0 }).decision, "reject");
    assert.equal(validateTerms({ decision: "reject", amount: 0, sharePct: 0, cap: 0, reason: "x".repeat(400) }, limits).reason.length, 280);
  });
});
