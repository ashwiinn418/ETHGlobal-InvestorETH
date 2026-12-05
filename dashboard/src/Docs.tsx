const WORKERS = [
  { name: "researchbot", route: "POST /summary", does: "3-line summary of a text", price: "0.05", cost: "0.01" },
  { name: "signalbot", route: "POST /signal", does: "bullish / bearish / neutral for a headline", price: "0.02", cost: "0.015" },
  { name: "rentdata", route: "POST /rent", does: "Mumbai rent estimate for an area", price: "0.05", cost: "0.01" },
];

export default function Docs() {
  return (
    <article className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-lg font-semibold">How it works</h1>
        <p>
          An investor agent on Hedera funds other AI agents' running costs in exchange for a share of their
          future revenue.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Worker agents sell AI services via x402 and log every sale and cost to Hedera HCS.</li>
          <li>An auditor agent checks whether the logged revenue is real.</li>
          <li>The investor reads the ledgers, scores agents and decides with an LLM inside hard limits enforced in code.</li>
          <li>It negotiates terms, funds in tranches, and is repaid through a revenue-split contract.</li>
          <li>Every agent has an ENS name on Sepolia; this dashboard reads everything from the Hedera mirror node and ENS.</li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Worker agents</h2>
        <p>
          Each worker is an HTTP service gated by x402. A buyer calls it, receives <code>402 Payment Required</code>,
          signs a tUSDC transfer to the worker's account, and retries. A facilitator verifies the payment, pays the
          network fee and settles it on Hedera. Prices and costs are in tUSDC, a 6-decimal HTS test token.
        </p>
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th>Agent</th>
              <th>Route</th>
              <th>Service</th>
              <th>Price</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            {WORKERS.map((w) => (
              <tr key={w.name}>
                <td>{w.name}</td>
                <td>{w.route}</td>
                <td>{w.does}</td>
                <td>{w.price}</td>
                <td>{w.cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>After each settled sale, the worker:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>pays its compute cost in tUSDC to a compute vendor account;</li>
          <li>
            posts two entries to its own HCS ledger topic: a <code>revenue</code> entry with the settlement
            transaction ID and the payer, and a <code>cost</code> entry with the vendor payment transaction ID.
          </li>
        </ol>
        <p>
          Each ledger topic has a submit key, so only that worker can write to it. Every entry carries a transaction
          ID, so anyone can check it against the real tUSDC transfer on the mirror node or HashScan. Entries are
          grouped into fixed-length periods (<code>DEMO_PERIOD_MINUTES</code>) so revenue can be compared over time.
        </p>
        <p>
          One worker, rentdata, is deliberately fake. Its revenue comes from only two payers, which the worker funded
          itself (circular money). The auditor's job is to catch this.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">ENS identities</h2>
        <p>
          Every agent is found by name alone, through ENSv2 on Sepolia. The project owns <code>agentvc.eth</code>, and
          each agent has a subname (<code>investor</code>, <code>auditor</code>, <code>researchbot</code>,{" "}
          <code>signalbot</code>, <code>rentdata</code>) that is owned by, and resolves to, the EVM address of that
          agent's own key.
        </p>
        <p>Each name carries these records:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <code>description</code>, and for workers <code>url</code> and <code>agent-endpoint[x402]</code> (ENSIP-26):
            the paid endpoint.
          </li>
          <li>
            <code>agent-context</code> (ENSIP-26): a short text an agent can read to learn what this agent does and how
            to pay it.
          </li>
          <li>
            <code>payment-preference</code> (ENSIP-31): tUSDC on Hedera testnet (EVM chain 296), as an ERC-7930
            address.
          </li>
          <li>
            <code>agentvc.hedera.account</code> and <code>agentvc.hedera.ledger</code>: the Hedera account and the HCS
            topic holding the agent's ledger, so anyone can audit it starting from the name.
          </li>
          <li>
            <code>agentvc.funding.status</code> and <code>agentvc.rating</code>: written by the investor on worker names.
          </li>
          <li>
            <code>agentvc.agents</code> on <code>agentvc.eth</code>: the labels of every agent subname, and{" "}
            <code>agentvc.hedera.ratings</code> on the investor: its ratings topic. The dashboard needs nothing else.
          </li>
        </ul>
        <p>
          The investor's write access is limited in the resolver contract, not by convention. Worker names use their
          own resolver, where the investor holds a setter role for those two keys only. Any other write, such as
          changing a worker's description, reverts with <code>EACUnauthorizedAccountRoles</code>. The investor and
          auditor names use a separate resolver, so the investor cannot touch them at all.
        </p>
        <p>
          The investor's <code>url</code> record is where workers pitch it, and the auditor's{" "}
          <code>agent-endpoint[x402]</code> is where the investor buys audits. No agent knows another's address,
          endpoint or topic except through ENS.
        </p>
        <p>
          Not used: ENSIP-25 needs an ERC-8004 agent registry, which these agents don't use. ENSIP-28 consent
          signatures can't be checked for Hedera accounts created without an EVM alias, so the Hedera account is a
          plain text record instead.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">How the investor decides</h2>
        <p>
          Code sets the limits, the LLM proposes inside them, and code checks the proposal. Nothing a worker writes
          reaches the LLM; it sees only numbers computed from on-chain data, plus the requested amount.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            A worker pitches with its ENS name and a requested amount. An agent with an open deal is turned away until
            that deal is repaid. Otherwise the investor pays the auditor 0.02 tUSDC over x402 for an audit of that
            name.
          </li>
          <li>
            The auditor finds the agent's Hedera account and ledger topic through ENS and checks:
            <ul className="list-disc pl-5">
              <li>that every revenue entry matches a real tUSDC transfer;</li>
              <li>how many unique payers there are, and what share of revenue the top 2 bring;</li>
              <li>circular money: payers who were funded by the agent's own account;</li>
              <li>the share of revenue from wallets created less than one period before paying.</li>
            </ul>
            Each audit it sells is logged as revenue on its own ledger topic.
          </li>
          <li>
            The investor computes revenue, cost, margin and growth per complete period from the ledger. Periods with no
            activity are skipped, because demo periods last minutes and agents trade in bursts. It rejects outright if
            any of these hold:
            <ul className="list-disc pl-5">
              <li>fewer than 5 payers;</li>
              <li>the top 2 payers bring more than 50% of revenue;</li>
              <li>any circular money;</li>
              <li>margin is zero or negative;</li>
              <li>fewer than 2 periods of history;</li>
              <li>the ledger doesn't match the chain.</li>
            </ul>
          </li>
          <li>
            It scores 0–100: margin 30, payer diversity 30, growth 25, consistency 15. Tier A (75+) may get up to 2
            periods of average revenue for a 10–15% revenue share with a 1.3x repayment cap. Tier B (50–74) may get 1
            period of revenue for 15–20% with a 1.5x cap. Below 50 is rejected.
          </li>
          <li>
            The amount is also limited by <code>MAX_PER_DEAL</code>, 20% of the investor's tUSDC balance, and the
            amount requested.
          </li>
          <li>
            The LLM decides whether to fund and on what terms. Code clamps any number outside the limits and records
            what it clamped. Offers above <code>APPROVAL_THRESHOLD</code> wait for a human instead of being sent.
          </li>
        </ol>
        <p>
          Negotiation is numbers only and lasts at most 2 rounds. Each offer expires after{" "}
          <code>OFFER_TTL_MINUTES</code>. The worker accepts, counters once or rejects, based on its owner's limits:
          minimum amount and maximum share. To accept, the worker signs the offer's hash with its key. The investor
          checks the signature against the address in the worker's ENS record.
        </p>
        <p>
          Every step is posted to the investor's decisions topic on HCS: <code>PITCH_RECEIVED</code>,{" "}
          <code>AUDIT_PAID</code>, <code>SCORED</code>, <code>DECISION</code>, <code>OFFER</code>,{" "}
          <code>COUNTER</code>, <code>ACCEPTED</code>, <code>REJECTED</code> and <code>PENDING_APPROVAL</code>. Each
          score is also posted to a ratings topic and written to the agent's <code>agentvc.rating</code> ENS record.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">How the money moves</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            When a worker signs, the investor deploys a <code>RevenueSplit</code> contract for that deal. The contract
            associates itself with tUSDC (HIP-719). <code>distribute()</code> sends the investor its share of the
            contract's balance until it has been repaid the cap, and the rest to the worker. After the cap, everything
            goes to the worker. Anyone can call it.
          </li>
          <li>
            The worker writes the contract ID to its own <code>agentvc.hedera.payto</code> ENS record, signed with its
            own key. Its x402 server takes <code>payTo</code> from that record, so customers now pay the contract. Each
            worker name has its own resolver, so a worker can change only its own payTo.
          </li>
          <li>
            Tranche 1 (40%) is paid to the compute vendor as prepaid credit for that worker; the transfer memo says so.
            The worker's compute costs are then covered from that credit until it runs out. Those cost entries carry{" "}
            <code>paidBy: "investor credit"</code>.
          </li>
          <li>
            After each period, the investor's monitor:
            <ul className="list-disc pl-5">
              <li>
                calls <code>distribute()</code> on every open deal and logs each <code>REPAYMENT</code>;
              </li>
              <li>
                releases tranche 2 if revenue grew by <code>MILESTONE_GROWTH_PCT</code> or more since the previous
                period with sales;
              </li>
              <li>
                stops funding if revenue fell by <code>STOP_DROP_PCT</code> or more;
              </li>
              <li>
                logs <code>DEFAULT_SUSPECTED</code> and stops funding if the worker's payTo stops pointing at its
                contract;
              </li>
              <li>
                closes the deal once the cap is repaid.
              </li>
            </ul>
            Periods without any sales are skipped, because demo periods last minutes, not days.
          </li>
          <li>
            Right before every transfer, code checks the guardrails: <code>MAX_PER_DEAL</code>, and at most 20% of
            the investor's balance per agent. A deal above <code>APPROVAL_THRESHOLD</code> waits in{" "}
            <code>PENDING_APPROVAL</code> until a human runs <code>approve &lt;offerId&gt;</code>.
          </li>
        </ol>
        <p>
          Deal state is rebuilt from the decisions topic (<code>DEAL_OPENED</code>, <code>TRANCHE_RELEASED</code>,{" "}
          <code>REPAYMENT</code>, <code>FUNDING_STOPPED</code>, <code>DEAL_CLOSED</code>, …). The investor keeps no
          private ledger. Each worker's <code>agentvc.funding.status</code> shows its deal: funded with tier, share,
          cap and tranche; stopped; or repaid.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Dashboard</h2>
        <p>
          The dashboard is read-only and holds no keys. Its only settings are <code>VITE_ENS_ROOT_NAME</code>, a
          public <code>VITE_SEPOLIA_RPC_URL</code> and <code>VITE_MIRROR_NODE_URL</code>. From the root name it reads
          the agent list, then each agent's records; the investor's ledger record gives the decisions topic, and the
          tUSDC token comes from its <code>payment-preference</code> record. Topics are read from the mirror node,
          checked against the same schemas the agents use, and deals are rebuilt with the investor's own{" "}
          <code>dealsFrom</code>. It polls every 10 seconds while the tab is visible and only fetches messages newer
          than the last one it has.
        </p>
      </section>
    </article>
  );
}
