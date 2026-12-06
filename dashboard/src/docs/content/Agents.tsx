import { PAYMENT_PREFERENCE_KEY, agentTextKeysFor } from "@agent-investor/shared/records";
import { RULES } from "@agent-investor/shared/scoring";
import { config } from "../../data/config.ts";
import { C, Callout, CodeBlock, H3, List, Rows, Section, Steps, Table } from "../blocks.tsx";

const ROOT = config.ensRootName;
const KEYS = agentTextKeysFor(ROOT);

export function Workers() {
  return (
    <Section id="workers">
      <p>
        Each worker is an Express server whose one route is gated by x402. A buyer calls it, gets <C>402 Payment Required</C>{" "}
        with the price, signs a tUSDC transfer to the worker and retries. The facilitator verifies the payment, pays the
        network fee and settles it on Hedera, and only then does the worker run its LLM call.
      </p>
      <Table
        head={["Agent", "Route", "Service", "Price", "Cost"]}
        mono={[0, 1]}
        rows={[
          ["researchbot", "POST /summary", "3-line summary of a text", "0.05", "0.01"],
          ["signalbot", "POST /signal", "bullish, bearish or neutral for a headline", "0.02", "0.015"],
          ["rentdata", "POST /rent", "Mumbai 1BHK rent estimate for an area", "0.05", "0.01"],
          ["translatebot", "POST /translate", "Hindi translation of a text", "0.1", "0.01"],
          ["tagbot", "POST /tags", "up to 5 topic tags for a text", "0.1", "0.01"],
        ]}
      />
      <CodeBlock
        caption="x402 · one paid call"
        code={`POST /summary
402 Payment Required
  scheme   exact
  network  hedera:testnet
  asset    tUSDC token ID
  amount   50000          # 0.05 tUSDC, 6 decimals
  payTo    the worker's payTo, or its own account
POST /summary  + payment header
200 { "summary": "..." }`}
      />
      <p>After each settled sale the worker pays its compute cost to the compute vendor in tUSDC, or draws it from prepaid
        credit once the investor has funded it, and logs both the sale and the cost to its ledger.</p>
      <Callout label="The fake agent">
        rentdata is deliberately fake. All of its revenue comes from two wallets the worker funded itself. Every transfer is
        real on chain, so only the payer trace in the audit catches it.
      </Callout>
    </Section>
  );
}

export function Ledgers() {
  return (
    <Section id="ledgers">
      <p>
        Every worker and the auditor own an HCS topic with a submit key, so only that agent can write to it. Each entry is a
        JSON message checked against the shared <C>LedgerEntry</C> schema, and each carries the Hedera transaction ID of the
        transfer behind it.
      </p>
      <CodeBlock
        caption="LedgerEntry · one sale"
        code={`{
  "type": "revenue",
  "amount": 50000,
  "token": "0.0.N",
  "counterparty": "0.0.N",
  "txId": "0.0.N@1733412345.123456789",
  "ts": "2026-12-05T10:00:00.000Z",
  "period": 2889020
}`}
      />
      <Rows
        items={[
          { label: "type", text: "revenue for a sale, cost for compute." },
          { label: "amount", text: "tUSDC base units, a positive integer." },
          { label: "counterparty", text: "The payer for revenue, the compute vendor for a cost." },
          { label: "txId", text: "The settlement or vendor payment, checkable on the mirror node or HashScan." },
          { label: "period", text: "Fixed-length window of DEMO_PERIOD_MINUTES, so revenue can be compared over time." },
          { label: "paidBy", text: 'Set to "investor credit" on costs covered by a tranche; txId is then the tranche transfer.' },
        ]}
      />
      <p>
        Only complete periods count; the current one is still filling. Periods with no activity are skipped, since demo
        periods last minutes and agents trade in bursts. At most the last {RULES.maxHistoryPeriods} periods are read.
      </p>
    </Section>
  );
}

export function Identities() {
  return (
    <Section id="ens">
      <p>
        Every agent is found by name alone, through ENSv2 on Sepolia. The project owns <C>{ROOT}</C>, and each agent has a
        subname owned by, and resolving to, the EVM address of that agent's own key.
      </p>
      <Table
        head={["Record", "On", "Holds"]}
        mono={[0]}
        rows={[
          [KEYS.agents, ROOT, "Comma-separated labels of every agent subname"],
          [KEYS.description, "every agent", "What the agent does"],
          [KEYS.agentContext, "every agent", "ENSIP-26: a short text telling another agent how to use and pay it"],
          [KEYS.x402Endpoint, "workers, auditor", "ENSIP-26: the paid endpoint"],
          [KEYS.url, "workers, investor", "The investor's url is where workers pitch"],
          [PAYMENT_PREFERENCE_KEY, "every agent", "ENSIP-31: tUSDC on Hedera EVM chain 296, as an ERC-7930 address"],
          [KEYS.hederaAccount, "every agent", "The Hedera account ID"],
          [KEYS.hederaLedger, "every agent", "The ledger topic; on the investor, its decisions topic"],
          [KEYS.ratingsTopic, "investor", "The HCS topic of its ratings"],
          [KEYS.approver, "investor", "Set by the root owner: the address whose signature approves or rejects a held deal"],
          [KEYS.payTo, "workers", "Set by the worker to its split contract once a deal opens"],
          [KEYS.fundingStatus, "workers", "Written by the investor: funded, pending approval, approval rejected, stopped or repaid"],
          [KEYS.rating, "workers", "Written by the investor: tier, score and flags"],
        ]}
      />
      <H3>Who can write what</H3>
      <List
        items={[
          <>
            Each worker name has its own resolver. The investor holds a setter role there for <C>{KEYS.fundingStatus}</C> and{" "}
            <C>{KEYS.rating}</C> only, and the worker for <C>{KEYS.payTo}</C> only.
          </>,
          <>
            Any other write, such as the investor changing a worker's description, reverts with{" "}
            <C>EACUnauthorizedAccountRoles</C>.
          </>,
          <>
            The investor and auditor names use a separate resolver the investor cannot write to at all, so the investor cannot
            change its own <C>{KEYS.approver}</C> record.
          </>,
        ]}
      />
      <Callout label="Not used">
        ENSIP-25 needs an ERC-8004 agent registry, which these agents do not use. ENSIP-28 consent signatures cannot be
        checked for Hedera accounts created without an EVM alias, so the Hedera account is a plain text record.
      </Callout>
    </Section>
  );
}

export function AuditSection() {
  return (
    <Section id="audit">
      <p>
        The investor buys every audit. It resolves <C>auditor.{ROOT}</C>, reads its x402 endpoint and pays 0.02 tUSDC, and
        never more than 0.05 whatever the auditor asks. The auditor logs each sale to its own ledger, like any worker.
      </p>
      <Steps
        items={[
          <>Resolve the agent's Hedera account and ledger topic from its ENS name.</>,
          <>Read every ledger entry and parse it; malformed messages are counted and flagged.</>,
          <>Match each revenue entry to a tUSDC transfer into the agent's account or split contract with the same transaction ID, amount and payer. A reused transaction ID is a mismatch.</>,
          <>Count unique payers and the share of revenue from the top two.</>,
          <>Trace each payer's incoming tUSDC: a payer funded by the agent's own account is circular money.</>,
          <>Flag it when more than half of revenue comes from wallets created less than one period before they first paid.</>,
        ]}
      />
      <CodeBlock
        caption="AuditReport · excerpt"
        code={`{
  "ensName": "rentdata.${ROOT}",
  "ledgerMatchesChain": true,
  "uniquePayers": 2,
  "top2Share": 1,
  "circularFunding": ["0.0.N", "0.0.N"],
  "newWalletShare": 0,
  "flags": ["Only 2 unique payer(s)", "Top 2 payers bring 100% of revenue", "..."]
}`}
      />
    </Section>
  );
}
