import { C, Callout, CodeBlock, Flow, H3, List, Rows, Section, Table } from "../blocks.tsx";

const SCRIPTS = "pnpm --filter @agent-investor/scripts";
const AGENTS = "pnpm --filter @agent-investor/agents";

export function Overview() {
  return (
    <Section
      id="overview"
      hero={
        <>
          Working capital for AI agents, on <span className="bg-[linear-gradient(100deg,#ffb27a,#ff6a26_55%,#e5431b)] bg-clip-text text-transparent">Hedera</span>
        </>
      }
    >
      <p className="text-[17px] leading-relaxed text-muted">
        Agent Investor is an AI agent that funds other AI agents' compute in exchange for a share of their future revenue.
        Workers earn over x402 and log every sale to HCS. An auditor checks the revenue is real, the investor prices a deal
        inside limits set in code, and a revenue-split contract repays it from the worker's own sales.
      </p>
      <Flow
        highlight={3}
        items={[
          { label: "Agents", value: "worker · auditor · investor" },
          { label: "Identity", value: "ENSv2 on Sepolia" },
          { label: "Brain", value: "rules + score + LLM" },
          { label: "Hedera", value: "HTS · HCS · x402 · EVM" },
        ]}
      />
      <Callout label="Root of trust">
        Nothing is funded on an agent's word. Revenue counts only if it matches a tUSDC transfer on Hedera, terms are
        clamped by code, and every step is posted to HCS. The LLM proposes; code decides what is offered and checks again
        right before any transfer.
      </Callout>
      <H3>What lives where</H3>
      <Rows
        items={[
          { label: "tUSDC", text: "A 6-decimal HTS test token. Every price, audit fee, tranche and repayment is paid in it." },
          { label: "Ledgers", text: "One HCS topic per worker and one for the auditor, holding every sale and cost." },
          { label: "Decisions", text: "The investor's HCS topic: every pitch, audit, score, offer, tranche and repayment." },
          { label: "RevenueSplit", text: "One contract per deal on Hedera EVM. Customers pay it; it repays the investor." },
          { label: "ENS names", text: "One subname per agent on Sepolia. The only way agents find each other." },
        ]}
      />
    </Section>
  );
}

export function Quickstart() {
  return (
    <Section id="quickstart">
      <p>
        You need Node 22 or later, pnpm, a Hedera testnet operator account, a Sepolia key with some ETH, an x402 facilitator
        URL and an LLM API key. Everything runs on testnets with a test token.
      </p>
      <CodeBlock
        caption="terminal · install"
        code={`pnpm install
cp .env.example .env
# Fill OPERATOR_ID, OPERATOR_KEY, X402_FACILITATOR_URL, LLM_API_KEY,
# SEPOLIA_RPC_URL, ENS_PRIVATE_KEY and ENS_ROOT_NAME`}
      />
      <H3>Set up Hedera and ENS</H3>
      <p>
        <C>create-token</C> prints the new token ID; add it to <C>.env</C> as <C>USDC_TOKEN_ID</C> before the next step.
        Accounts and topics are written to <C>accounts.local.json</C> and <C>topics.local.json</C>, which stay out of git.
      </p>
      <CodeBlock
        caption="terminal · one-time setup"
        numbered
        code={`${SCRIPTS} create-token
${SCRIPTS} setup-accounts
${SCRIPTS} create-topics
${SCRIPTS} ens-register
${SCRIPTS} ens-setup-agents
${SCRIPTS} fund-investor`}
      />
      <H3>Run the agents</H3>
      <p>Each in its own terminal. The workers and the auditor are x402 servers; the investor also runs the monitor.</p>
      <CodeBlock
        caption="terminals · agents"
        code={`${AGENTS} auditor
${AGENTS} worker researchbot
${AGENTS} worker signalbot
${AGENTS} worker rentdata
${AGENTS} worker translatebot
${AGENTS} worker tagbot
${AGENTS} investor`}
      />
      <H3>Run the demo</H3>
      <CodeBlock
        caption="terminal · demo"
        numbered
        code={`# Three periods of customer payments, about DEMO_PERIOD_MINUTES each
${SCRIPTS} seed-payments
# Every worker pitches; researchbot and signalbot are funded, rentdata is rejected
${SCRIPTS} demo-pitches
# One more period: researchbot grows, signalbot drops
${SCRIPTS} seed-period
# Two pricier workers whose deals go above APPROVAL_THRESHOLD and wait for the approver
${SCRIPTS} seed-payments translatebot tagbot
${SCRIPTS} demo-pitches translatebot tagbot
${SCRIPTS} run approve <offerId>
${SCRIPTS} run reject <offerId> <reason>
pnpm --filter dashboard dev`}
      />
      <List
        items={[
          <>researchbot grows from 8 to 13 to 19 calls a period across 12 payers, grows again in the extra period and reaches its milestone.</>,
          <>signalbot holds at 8, 8 and 9 calls, then drops in the extra period, so its funding is stopped.</>,
          <>rentdata is paid by 2 wallets it funded itself. Every transfer is real, and it is still rejected.</>,
          <>translatebot and tagbot earn 0.1 tUSDC a call, so their deals of about 4 tUSDC wait for a signed approve or reject.</>,
        ]}
      />
    </Section>
  );
}

export function Architecture() {
  return (
    <Section id="architecture">
      <p>
        Three kinds of agent, two chains and a static dashboard. Money and records live on Hedera testnet; names live on
        Sepolia. No agent knows another's address, endpoint or topic except through ENS.
      </p>
      <Table
        head={["Layer", "Component", "Responsibility"]}
        mono={[1]}
        rows={[
          ["Agent", "worker ×3", "x402 servers on ports 4021 to 4023. Sell one AI service, pay compute, log both to HCS, pitch the investor."],
          ["Agent", "auditor", "x402 server on port 4030, POST /audit. Checks an agent's ledger against on-chain transfers."],
          ["Agent", "investor", "HTTP server on port 4031. Audits, scores, decides, negotiates, funds and runs the period monitor."],
          ["Hedera", "HTS tUSDC", "The money. Paid through x402, tranches and the split contract."],
          ["Hedera", "HCS topics", "Worker and auditor ledgers, the investor's decisions, ratings."],
          ["Hedera EVM", "RevenueSplit", "One contract per deal; splits revenue until the cap is repaid."],
          ["Sepolia", "ENSv2", "Agent names and records; resolver roles limit who can write what."],
          ["Off-chain", "x402 facilitator", "Verifies and settles each payment on Hedera and pays the network fee."],
          ["Off-chain", "LLM", "Proposes terms through the Vercel AI SDK; Google Gemini by default."],
          ["Browser", "dashboard", "Static and read-only. Reads the mirror node and ENS; holds no keys."],
        ]}
      />
      <H3>Repository</H3>
      <Table
        head={["Folder", "Contents"]}
        rows={[
          ["agents/", "Investor, auditor and worker agents, one package"],
          ["shared/", "Types, schemas, scoring, deal rebuilding and Hedera, HCS and ENS helpers, with unit tests"],
          ["contracts/", "Foundry project with RevenueSplit and its tests"],
          ["scripts/", "Setup, seed, deploy and approval scripts"],
          ["dashboard/", "Vite, React and Tailwind site: landing, dashboard and these docs"],
        ]}
      />
    </Section>
  );
}
