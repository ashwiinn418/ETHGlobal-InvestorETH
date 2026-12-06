import { agentTextKeysFor } from "@agent-investor/shared/records";
import { RULES, TIERS, TRANCHE_SHARES } from "@agent-investor/shared/scoring";
import { config } from "../../data/config.ts";
import { C, Callout, Cards, CodeBlock, H3, List, Rows, Section, States, Steps, Table } from "../blocks.tsx";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const [FIRST = 0, SECOND = 0] = TRANCHE_SHARES;

export function Scoring() {
  return (
    <Section id="scoring">
      <p>
        The investor computes revenue, cost, margin and growth per complete period from the ledger, then applies hard rules
        before any score. Any one of them rejects the agent outright, and the LLM is never asked.
      </p>
      <Rows
        items={[
          { label: "Ledger vs chain", text: "Every revenue entry must match an on-chain transfer.", aside: "must match" },
          { label: "Circular money", text: "No payer may have been funded by the agent itself.", aside: "none" },
          { label: "Unique payers", text: "Revenue must come from enough different wallets.", aside: `min ${RULES.minPayers}` },
          { label: "Top 2 payers", text: "The two largest payers' share of revenue.", aside: `max ${pct(RULES.maxTop2Share)}` },
          { label: "Margin", text: "Total revenue less cost, over revenue.", aside: "above 0" },
          { label: "History", text: "Complete periods with activity.", aside: `min ${RULES.minPeriods}` },
        ]}
      />
      <H3>Score, 0 to 100</H3>
      <CodeBlock
        caption="shared/src/scoring.ts · score()"
        code={`clamp(x) = min(1, max(0, x))
margin      = 30 × clamp(margin / 0.5)
diversity   = 15 × clamp(payers / 10) + 15 × clamp(1 − top2Share / ${RULES.maxTop2Share})
growth      = 25 × clamp((growth + 0.25) / 0.75)
consistency = 15 × share of periods where revenue > cost
score       = round(margin + diversity + growth + consistency)`}
      />
      <p>Growth is the latest complete period against the one before it. The score picks the tier, and the tier sets the limits.</p>
      <Cards
        highlight={0}
        items={[
          { title: `A · ${TIERS.A.minScore}+`, text: `${TIERS.A.shareMin} to ${TIERS.A.shareMax}% of revenue, cap ${TIERS.A.cap}x, up to ${TIERS.A.revenuePeriods} periods of average revenue.` },
          { title: `B · ${TIERS.B.minScore}+`, text: `${TIERS.B.shareMin} to ${TIERS.B.shareMax}% of revenue, cap ${TIERS.B.cap}x, up to ${TIERS.B.revenuePeriods} period of average revenue.` },
          { title: `Below ${TIERS.B.minScore}`, text: "Rejected by the rules; the DECISION message says by: rules." },
          { title: "Ratings", text: `Each score goes to the ratings topic and the worker's ${config.ensRootName.split(".")[0]}.rating record.` },
        ]}
      />
    </Section>
  );
}

export function Decision() {
  return (
    <Section id="decision">
      <p>
        Code sets the limits, the LLM proposes inside them, and code checks the proposal. The most the investor can offer is
        the smallest of four numbers:
      </p>
      <CodeBlock
        caption="termLimits()"
        code={`maxAmount = floor(min(
  avgRevenue × tier.revenuePeriods,
  MAX_PER_DEAL,
  investorBalance × 0.2,
  requestedAmount
))`}
      />
      <p>
        The prompt holds only numbers computed from on-chain data and flags written by code: tier, score, the requested
        amount, the limits, revenue and cost per period, margin, growth and the audit results. Nothing the worker wrote
        reaches the LLM. It answers through a zod schema with a decision, amount, share, cap and a reason.
      </p>
      <H3>validateTerms()</H3>
      <List
        items={[
          <>A reject stays a reject. A non-numeric or non-positive amount, share or cap becomes a reject.</>,
          <>The amount is rounded and clamped to 1 to maxAmount, the share to the tier range, the cap to 1 to the tier cap.</>,
          <>Every clamp is recorded, as in <C>amount 4.2 -&gt; 2</C>, and posted in the DECISION message.</>,
          <>The reason is cut to 280 characters. If no amount fits the limits, the deal is rejected.</>,
        ]}
      />
      <Callout label="LLM provider">
        Any model the Vercel AI SDK supports, chosen with <C>LLM_PROVIDER</C> and <C>LLM_MODEL</C>. The repo defaults to
        Google's <C>gemini-flash-lite-latest</C>.
      </Callout>
    </Section>
  );
}

export function Negotiation() {
  return (
    <Section id="negotiation">
      <p>
        Numbers only, at most 2 rounds, each offer valid for <C>OFFER_TTL_MINUTES</C>. A worker pitches with its ENS name and
        a requested amount in base units. An agent with an open deal is turned away until it is repaid, because a second split
        contract would take over the first one's payTo.
      </p>
      <States items={["PITCH_RECEIVED", "AUDIT_PAID", "SCORED", "DECISION", "OFFER", "COUNTER", "OFFER", "ACCEPTED", "DEAL_OPENED"]} />
      <H3>How a worker answers</H3>
      <Table
        head={["Reply", "When"]}
        rows={[
          ["ACCEPT", "The offer is inside the owner's limits: at least the minimum amount, at most the maximum share."],
          ["COUNTER", "In round 1, when the offer is close (80% of the minimum amount, within 2 share points) or to haggle for the full ask."],
          ["REJECT", "Anything else, with the reason."],
        ]}
      />
      <p>
        A counter is clamped back into the tier limits by the investor's next offer. To accept, the worker signs the keccak256
        hash of the ABI-encoded offer ID, name, round, amount, share and cap (in basis points) with its key. The investor
        checks the signature against the address in the worker's ENS record before it opens the deal.
      </p>
      <Table
        head={["Worker", "Asks", "Minimum", "Max share", "Haggles"]}
        mono={[0]}
        rows={[
          ["researchbot", "2 tUSDC", "0.5", "15%", "yes"],
          ["signalbot", "0.5 tUSDC", "0.05", "20%", "no"],
          ["rentdata", "3 tUSDC", "any", "100%", "no"],
          ["translatebot", "4 tUSDC", "1", "20%", "yes"],
          ["tagbot", "4 tUSDC", "1", "20%", "yes"],
        ]}
      />
    </Section>
  );
}

export function RevenueSplit() {
  return (
    <Section id="revenue-split">
      <p>
        When a worker signs, the investor deploys one <C>RevenueSplit</C> contract for that deal on Hedera EVM with the signed
        terms baked in as immutables. The contract associates itself with tUSDC through HIP-719 in its constructor and
        reverts if that fails.
      </p>
      <CodeBlock
        caption="contracts/src/RevenueSplit.sol · distribute()"
        code={`toInvestor = balance × shareBps / 10000
toInvestor = min(toInvestor, capAmount − totalRepaid)
toWorker   = balance − toInvestor
totalRepaid += toInvestor
emit Distributed(toInvestor, toWorker, totalRepaid)`}
      />
      <Rows
        items={[
          { label: "Constructor", text: "token, investor, worker, shareBps, capAmount. A zero investor or worker address, a zero share, a share above 100% or a zero cap reverts with InvalidTerms." },
          { label: "distribute()", text: "Splits the whole balance. Anyone can call it; after the cap everything goes to the worker." },
          { label: "capReached()", text: "True once totalRepaid reaches capAmount." },
          { label: "capAmount", text: "The amount times the agreed cap multiple, in tUSDC base units." },
        ]}
      />
      <p>
        The worker then writes the contract ID to its own <C>payTo</C> record. Its x402 server reads payTo from ENS, so from
        then on customers pay the contract. It calls <C>POST /deals/ready</C> and the investor checks ENS before tranche 1.
      </p>
    </Section>
  );
}

export function Monitor() {
  return (
    <Section id="monitor">
      <p>
        Tranche 1 ({pct(FIRST)}) goes out once the worker's payTo points at its contract. Tranche 2 ({pct(SECOND)}) waits for
        growth. Both are paid to the compute vendor as prepaid credit for that worker, with a memo saying so; the worker's
        costs are then drawn from that credit until it runs out.
      </p>
      <H3>Every period</H3>
      <p>The investor's monitor runs 30 seconds after each period ends, for every deal that is not closed:</p>
      <Steps
        items={[
          <>If the split contract holds tUSDC, call <C>distribute()</C> and post a REPAYMENT.</>,
          <>If the cap is repaid, post DEAL_CLOSED and set the worker's status to repaid.</>,
          <>If the worker's payTo no longer points at its contract, post DEFAULT_SUSPECTED and stop funding.</>,
          <>Compare the latest complete period with sales to the one before. Growth of <C>MILESTONE_GROWTH_PCT</C> or more releases tranche 2.</>,
          <>A drop of <C>STOP_DROP_PCT</C> or more posts FUNDING_STOPPED. Repayments continue.</>,
        ]}
      />
      <p>
        Deal state is rebuilt from the decisions topic every time with <C>dealsFrom()</C>; the investor keeps no private ledger.
        The dashboard uses the same function.
      </p>
    </Section>
  );
}

export function Guardrails() {
  return (
    <Section id="guardrails">
      <p>Checked in code right before each tranche transfer, whatever the LLM or the negotiation decided earlier:</p>
      <Rows
        items={[
          { label: "MAX_PER_DEAL", text: "A deal above it is stopped instead of funded.", aside: "default 5 tUSDC" },
          { label: "Balance share", text: "Everything sent to one agent, this tranche included, must stay within 20% of the investor's balance, or funding stops.", aside: "20%" },
          { label: "APPROVAL_THRESHOLD", text: "A deal above it posts PENDING_APPROVAL and waits for a human.", aside: "default 3 tUSDC" },
          { label: "Audit price", text: "The investor pays at most 0.05 tUSDC for an audit, whatever the auditor asks.", aside: "max 0.05" },
        ]}
      />
      <CodeBlock
        caption="terminal · decide a held deal"
        code={`pnpm --filter @agent-investor/scripts run approve <offerId> [reason]
pnpm --filter @agent-investor/scripts run reject <offerId> <reason>`}
      />
      <p>
        Who may decide is set on ENS, not held by the investor: the investor's <C>{agentTextKeysFor(config.ensRootName).approver}</C>{" "}
        record names an address, and the root owner sets it on a resolver where the investor has no role. The script signs a
        plain-text message with <C>APPROVER_PRIVATE_KEY</C> that names the action, offer, agent, amount and reason, and sends
        it to the investor's <C>POST /approvals</C>.
      </p>
      <Steps
        items={[
          <>The investor resolves the approver record and checks the signature. A wrong signer is refused and nothing is posted.</>,
          <>
            An approval posts APPROVED with the signer and signature, then releases the tranche at once. Before every transfer
            of a held deal, the signature is checked again against the record.
          </>,
          <>
            A rejection posts APPROVAL_REJECTED and sets the worker's status to <C>approval rejected</C>. The worker sees that on
            its own name and clears its payTo, so revenue comes back to its account. The agent may pitch again.
          </>,
        ]}
      />
      <p>
        The dashboard's Approvals page shows the approver, lists held deals with both commands ready to copy, and checks
        every decision's signature in the browser. It cannot decide: the browser is read-only.
      </p>
    </Section>
  );
}
