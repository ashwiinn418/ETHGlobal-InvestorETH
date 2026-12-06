import { PAYMENT_PREFERENCE_KEY, agentTextKeysFor } from "@agent-investor/shared/records";
import { RULES } from "@agent-investor/shared/scoring";
import { config } from "../../data/config.ts";
import { C, Callout, CodeBlock, H3, Section, Steps, Table } from "../blocks.tsx";

const KEYS = agentTextKeysFor(config.ensRootName);

export function DashboardRef() {
  return (
    <Section id="dashboard">
      <p>
        The dashboard is a static site that holds no keys and writes nothing. Its only settings are three public values:{" "}
        <C>VITE_ENS_ROOT_NAME</C>, <C>VITE_SEPOLIA_RPC_URL</C> and <C>VITE_MIRROR_NODE_URL</C>. Everything else is discovered:
      </p>
      <Steps
        items={[
          <>
            Read <C>{KEYS.agents}</C> on <C>{config.ensRootName}</C> for the agent labels, then each agent's records in one
            batched multicall.
          </>,
          <>
            The investor's <C>{KEYS.hederaLedger}</C> is the decisions topic and its <C>{KEYS.ratingsTopic}</C> the ratings
            topic, and its <C>{KEYS.approver}</C> the address every approval signature is checked against.
          </>,
          <>
            The tUSDC token ID comes from the investor's <C>{PAYMENT_PREFERENCE_KEY}</C> record.
          </>,
          <>Topics are read from the mirror node and every message is checked against the agents' own zod schemas.</>,
          <>Deals are rebuilt with the same <C>dealsFrom()</C> the investor uses.</>,
        ]}
      />
      <p>
        It polls every 10 seconds while the tab is visible and only fetches messages newer than the last one it has. Pages:
        Overview, Agents, Deals, Decisions, Ratings and Approvals. Every account, topic, token, contract, transfer and HCS message links to HashScan, and ENS addresses to Sepolia Etherscan.
      </p>
    </Section>
  );
}

export function Messages() {
  return (
    <Section id="messages">
      <p>
        The investor posts one JSON message per step to its decisions topic. Each has <C>type</C>, <C>ensName</C> and{" "}
        <C>ts</C>; amounts are tUSDC base units. The schemas live in <C>shared/src/types.ts</C>.
      </p>
      <Table
        head={["Type", "Posted when", "Fields"]}
        rows={[
          ["PITCH_RECEIVED", "A worker pitches", "requestedAmount"],
          ["AUDIT_PAID", "The audit is bought over x402", "auditor, price, txId"],
          ["SCORED", "After the audit and ledger metrics", "score, tier, hardReject, revenue, cost, margin, growth, periods"],
          ["DECISION", "The rules or the LLM decide", "by, decision, amount, sharePct, cap, clamped, reason"],
          ["OFFER", "Each offer, round 1 or 2", "offerId, round, amount, sharePct, cap, expiresAt"],
          ["COUNTER", "The worker counters", "offerId, amount, sharePct"],
          ["ACCEPTED", "The worker's signature checks out", "offerId, amount, sharePct, cap, signer, signature"],
          ["REJECTED", "Either side says no", "by, offerId, reason"],
          ["PENDING_APPROVAL", "A deal is above APPROVAL_THRESHOLD", "offerId, amount, threshold, reason"],
          ["APPROVED", "The approver's signature checks out", "offerId, amount, reason, signer, signature"],
          ["APPROVAL_REJECTED", "The approver signs a rejection", "offerId, amount, reason, signer, signature"],
          ["DEAL_OPENED", "The split contract is deployed", "offerId, tier, amount, sharePct, cap, capAmount, contractId, txId"],
          ["TRANCHE_RELEASED", "A tranche is paid as compute credit", "offerId, tranche, of, amount, to, txId, reason"],
          ["REPAYMENT", "distribute() ran", "offerId, contractId, investorAmount, workerAmount, totalRepaid, txId"],
          ["FUNDING_STOPPED", "Stop rule, guardrail or default", "offerId, reason"],
          ["DEFAULT_SUSPECTED", "The worker's payTo moved", "offerId, expected, found, reason"],
          ["DEAL_CLOSED", "The cap is repaid", "offerId, totalRepaid, capAmount"],
        ]}
      />
      <p>
        The ratings topic gets one <C>{"{ ensName, score, tier, flags, ts }"}</C> message per score.
      </p>
    </Section>
  );
}

export function Api() {
  return (
    <Section id="api">
      <p>
        The investor listens on port 4031. Workers find it through the investor's <C>url</C> record. Bodies are JSON and
        checked with zod; amounts are tUSDC base units.
      </p>
      <Table
        head={["Route", "Body", "Returns"]}
        rows={[
          ["POST /pitch", "{ ensName, requestedAmount }", "OFFER with the offer, or REJECTED with the reason"],
          ["POST /respond", "{ action: ACCEPT, offerId, signature }", "ACCEPTED with the offer and splitContract"],
          ["POST /respond", "{ action: COUNTER, offerId, amount, sharePct }", "OFFER for round 2, or REJECTED"],
          ["POST /respond", "{ action: REJECT, offerId, reason }", "REJECTED"],
          ["POST /deals/ready", "{ offerId }", "FUNDED with tranche and txId, PENDING_APPROVAL or REJECTED"],
          ["POST /approvals", "{ action: APPROVE | REJECT, offerId, reason, signature }", "FUNDED, or REJECTED; a wrong signer is refused"],
        ]}
      />
      <CodeBlock
        caption="POST /pitch"
        code={`curl -X POST http://localhost:4031/pitch \\
  -H "content-type: application/json" \\
  -d '{ "ensName": "researchbot.${config.ensRootName}", "requestedAmount": 2000000 }'`}
      />
      <H3>Auditor</H3>
      <p>
        <C>POST /audit</C> on port 4030 with <C>{"{ ensName }"}</C>, paid through x402 at 0.02 tUSDC. It returns the
        AuditReport described under Audit.
      </p>
    </Section>
  );
}

export function Scripts() {
  return (
    <Section id="scripts">
      <p>
        Run from the repo root with <C>pnpm --filter @agent-investor/scripts &lt;name&gt;</C>; approve and reject need{" "}
        <C>run</C> in front, because pnpm has a built-in <C>approve</C> command. Agents run with{" "}
        <C>pnpm --filter @agent-investor/agents investor | auditor | worker &lt;name&gt;</C>.
      </p>
      <Table
        head={["Script", "What it does"]}
        rows={[
          ["create-token", "Mints tUSDC, a 6-decimal HTS token, and prints its ID for USDC_TOKEN_ID"],
          ["setup-accounts", "Creates any missing accounts: investor, auditor, compute vendor, five workers and 15 payers, with HBAR and tUSDC"],
          ["create-topics", "Creates any missing ledger, decisions and ratings topics; existing ones keep their history"],
          ["seed-payments [worker ...]", "Three periods of customers paying the workers over x402, including rentdata's circular money"],
          ["ens-register", "Registers the root name on ENSv2 Sepolia"],
          ["ens-setup-agents", "Mints agent subnames, sets every record and grants the scoped setter roles"],
          ["ens-whois", "Prints every agent's records, then proves the investor's scope: a status write succeeds, a description write reverts"],
          ["fund-investor", "Sends the investor tUSDC for audits and deals and HBAR for contract gas"],
          ["demo-pitches [worker ...]", "Workers pitch and negotiate; checks each outcome on the decisions topic"],
          ["deploy-split <worker> <sharePct> <capTusdc>", "Deploys a RevenueSplit by hand"],
          ["seed-period", "One more period of payments: researchbot grows, signalbot drops"],
          ["run approve <offerId> [reason]", "Signs an approval of a held deal with APPROVER_PRIVATE_KEY; the investor releases the tranche"],
          ["run reject <offerId> <reason>", "Signs a rejection of a held deal; the deal closes and the worker reclaims its payTo"],
        ]}
      />
      <CodeBlock
        caption="terminal · checks"
        code={`pnpm typecheck
pnpm test
cd contracts && forge test`}
      />
    </Section>
  );
}

export function Configuration() {
  return (
    <Section id="configuration">
      <p>
        All configuration comes from <C>.env</C> at the repo root; <C>.env.example</C> lists every variable. Only the three{" "}
        <C>VITE_</C> values reach the browser.
      </p>
      <Table
        head={["Variable", "Default", "Use"]}
        mono={[0, 1]}
        rows={[
          ["HEDERA_NETWORK", "testnet", "Hedera network for every client"],
          ["OPERATOR_ID, OPERATOR_KEY", "required", "Pays for setup: token, accounts, topics"],
          ["USDC_TOKEN_ID", "from create-token", "The tUSDC token"],
          ["X402_FACILITATOR_URL", "required", "Verifies and settles x402 payments"],
          ["LLM_PROVIDER, LLM_MODEL", "google, gemini-flash-lite-latest", "Model for the worker services and the decision"],
          ["LLM_API_KEY", "required", "Key for that provider"],
          ["DEMO_PERIOD_MINUTES", "10", "Length of one ledger period"],
          ["SEPOLIA_RPC_URL", "required", "ENS reads and writes from the agents"],
          ["ENS_PRIVATE_KEY", "required", "Owner of the root name, for the ENS scripts"],
          ["ENS_ROOT_NAME", "required", "The root name, such as " + config.ensRootName],
          ["MAX_PER_DEAL", "5", "Largest deal in tUSDC"],
          ["APPROVAL_THRESHOLD", "3", "Deals above this tUSDC amount wait for a human"],
          ["APPROVER_PRIVATE_KEY", "required", "The human approver; its address goes on the investor's approver record"],
          ["OFFER_TTL_MINUTES", "10", "How long an offer stays open"],
          ["MILESTONE_GROWTH_PCT", "20", "Period growth that releases tranche 2"],
          ["STOP_DROP_PCT", "30", "Period drop that stops funding"],
          ["VITE_ENS_ROOT_NAME", "required", "Root name the dashboard starts from"],
          ["VITE_SEPOLIA_RPC_URL", "publicnode Sepolia", "Public RPC for the dashboard's ENS reads"],
          ["VITE_MIRROR_NODE_URL", "testnet mirror node", "Mirror node for the dashboard"],
        ]}
      />
      <p>
        Keys for the agents' Hedera accounts are created by setup-accounts and stored in <C>accounts.local.json</C>, never in
        the repo.
      </p>
    </Section>
  );
}

export function Errors() {
  return (
    <Section id="errors">
      <H3>Hard rejects</H3>
      <p>Posted in the DECISION message with by: rules, in these words:</p>
      <CodeBlock
        caption="hardRejectReasons()"
        code={`Ledger does not match on-chain tUSDC transfers
Circular money: N payer(s) were funded by the agent's own account (...)
Only N unique payers (minimum ${RULES.minPayers})
Top 2 payers bring N% of revenue (maximum ${Math.round(RULES.maxTop2Share * 100)}%)
Total margin is N% (must be positive)
Only N period(s) of history (minimum ${RULES.minPeriods})`}
      />
      <H3>HTTP</H3>
      <Table
        head={["Status", "Where", "Meaning"]}
        rows={[
          ["402", "workers, auditor", "Payment required; the body lists the x402 requirements"],
          ["400", "all servers", "The body does not match the schema"],
          ["404", "investor /respond, /deals/ready", "Unknown offer, or already answered"],
          ["422", "auditor", "The audit failed, such as a name without ledger records"],
          ["500", "investor", "Anything else; the message says what"],
        ]}
      />
      <H3>On chain</H3>
      <Table
        head={["Error", "Raised by", "Meaning"]}
        rows={[
          ["InvalidTerms()", "RevenueSplit constructor", "Zero address, zero share, share above 100% or zero cap"],
          ["AssociateFailed(rc)", "RevenueSplit constructor", "HIP-719 association with tUSDC did not return SUCCESS (22)"],
          ["TransferFailed()", "distribute()", "A tUSDC transfer out of the contract failed"],
          ["EACUnauthorizedAccountRoles", "ENSv2 resolver", "A write outside the caller's setter role"],
        ]}
      />
      <Callout label="Not production">
        Everything here runs on Hedera testnet and Sepolia with a test token. It is a demo of agent finance, not a lending
        product.
      </Callout>
    </Section>
  );
}
