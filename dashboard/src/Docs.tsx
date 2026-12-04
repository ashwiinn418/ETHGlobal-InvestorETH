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
    </article>
  );
}
