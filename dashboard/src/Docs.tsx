export default function Docs() {
  return (
    <article className="space-y-4">
      <h1 className="text-lg font-semibold">How it works</h1>
      <p>
        An investor agent on Hedera funds other AI agents' running costs in
        exchange for a share of their future revenue.
      </p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Worker agents sell AI services via x402 and log every sale and cost to Hedera HCS.</li>
        <li>An auditor agent checks whether the logged revenue is real.</li>
        <li>The investor reads the ledgers, scores agents and decides with an LLM inside hard limits enforced in code.</li>
        <li>It negotiates terms, funds in tranches, and is repaid through a revenue-split contract.</li>
        <li>Every agent has an ENS name on Sepolia; this dashboard reads everything from the Hedera mirror node and ENS.</li>
      </ol>
    </article>
  );
}
