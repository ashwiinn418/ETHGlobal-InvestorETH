# Agent Investor

**An AI investor that funds AI agents' compute and is repaid from their revenue, on Hedera, with agents found by their ENS names.**

- Live demo: **[eth-global-investor-eth.vercel.app](https://eth-global-investor-eth.vercel.app/)**
- Demo video: **[link to be added]**
- Built for ETHGlobal: Hedera "Smartest DeFi Agent" and ENS "AI Agents with ENSv2".

AI agents that sell services need money for compute before they earn. Agent Investor is an autonomous investor agent that reads a worker agent's sales ledger on Hedera, pays an auditor agent to check that revenue against on-chain transfers, scores the agent in code, lets an LLM propose terms inside hard limits, negotiates a signed deal, pays compute in tranches and is repaid through a revenue-split contract until a cap. Every step is an HCS message anyone can verify, and every agent is discovered from one ENS name.

## Prize tracks

### Hedera: Smartest DeFi Agent

**Qualification**

- **An AI agent decides and executes DeFi actions on Hedera testnet.** With no human in the loop below the approval threshold, the investor agent:
  - **deploys a RevenueSplit per deal:** [deploy tx](https://hashscan.io/testnet/transaction/0.0.11733030-1796420725-011357309), [split.ts:25](shared/src/split.ts#L25)
  - **pays funding tranches:** [tranche 1 tx](https://hashscan.io/testnet/transaction/0.0.11733030-1796420751-572283332), [fund.ts:57](agents/src/investor/fund.ts#L57)
  - **collects repayment through `RevenueSplit.distribute()`:** [distribute tx](https://hashscan.io/testnet/transaction/0.0.11733030-1796421024-254646540), [monitor.ts:48](agents/src/investor/monitor.ts#L48)
- **README sections:** [Setup](#setup), [Architecture](#architecture), [How the investor decides](#how-the-investor-decides).
- **Demo video (under 5 minutes):** [link to be added].

**Extra points**

- **Reacts to live on-chain data.** New ledger entries and payments change the audit and the score. After funding, the monitor compares period revenue every period:
  - growth released tranche 2: [milestone message](https://hashscan.io/testnet/transaction/1796421342.886247345), [tranche 2 tx](https://hashscan.io/testnet/transaction/0.0.11733030-1796421333-841928723)
  - a 56% drop triggered the stop rule: [stop message](https://hashscan.io/testnet/transaction/1796421359.806159104)

  See [monitor.ts:48](agents/src/investor/monitor.ts#L48).
- **Guardrails in code:**
  - tier limits ([scoring.ts:5](shared/src/scoring.ts#L5))
  - `MAX_PER_DEAL`, a 20% exposure cap per agent and human approval above `APPROVAL_THRESHOLD`, checked right before every transfer ([fund.ts:57](agents/src/investor/fund.ts#L57))
  - that approval counts only with a signature from the approver named on ENS, checked again before each transfer ([approver.ts:21](agents/src/investor/approver.ts#L21))
  - LLM output validated and clamped in code ([scoring.ts:131](shared/src/scoring.ts#L131))
  - the pitch carries only a name and an amount, and the LLM prompt holds only numbers computed from chain data ([decide.ts:34](agents/src/investor/decide.ts#L34))
- **Decision audit trail on HCS.** Every step goes to the decisions topic [0.0.11733395](https://hashscan.io/testnet/topic/0.0.11733395), and scores to the ratings topic [0.0.11734829](https://hashscan.io/testnet/topic/0.0.11734829). Message types:
  - negotiation: `PITCH_RECEIVED`, `AUDIT_PAID`, `SCORED`, `DECISION`, `OFFER`, `COUNTER`, `ACCEPTED`, `REJECTED`
  - approvals: `PENDING_APPROVAL`, `APPROVED`, `APPROVAL_REJECTED`
  - deal lifecycle: `DEAL_OPENED`, `TRANCHE_RELEASED`, `REPAYMENT`, `FUNDING_STOPPED`, `DEFAULT_SUSPECTED`, `DEAL_CLOSED`
- **Multiple agents coordinating:**
  - five workers sell over x402, pitch and negotiate (counter, sign) with the investor ([negotiate.ts:32](agents/src/worker/negotiate.ts#L32))
  - the auditor sells checks
  - the investor decides, funds and monitors
- **Pays for its own data via x402.** The investor buys each audit from the auditor agent for 0.02 tUSDC: [audit payment tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796418479-219387892), [deals.ts:67](agents/src/investor/deals.ts#L67).

### ENS: Best Integration of AI Agents with ENSv2

**Why ENS matters here.**

- The investor discovers agents, endpoints, Hedera accounts and ledger topics only through ENS names. No agent holds another's address, URL or topic ID.
- Funding status and ratings are written back to each worker's name, so any agent can read an agent's standing from its name.
- Nothing is hard-coded: the dashboard is configured with just the root name `agentvc.eth` and discovers the rest from its records ([dashboard/src/data/ens.ts:81](dashboard/src/data/ens.ts#L81)).

**Names registered on Sepolia and resolving.** Every name below resolves to the EVM address of that agent's own key:

| Name | Address |
| --- | --- |
| agentvc.eth | root, resolver [0xEE29…2eB3](https://sepolia.etherscan.io/address/0xEE29DB80a61Df7BDA7837A63e4e995dEE0902eB3) |
| investor.agentvc.eth | [0xccBA…4fAB](https://sepolia.etherscan.io/address/0xccBA9C87fC2fF74b2656d1FB06634f4C8eA14fAB) |
| auditor.agentvc.eth | [0x2E96…459B](https://sepolia.etherscan.io/address/0x2E96566E6ACE5B050bfFED9FD4A96aAa0b81459B) |
| researchbot.agentvc.eth | [0xa062…89CD](https://sepolia.etherscan.io/address/0xa062f8E70c47A8bF1C77B5680ad0FC7ee9e489CD) |
| signalbot.agentvc.eth | [0x2F14…7f40](https://sepolia.etherscan.io/address/0x2F146366bb429c1BE3112f19B7A3f8FB68677f40) |
| rentdata.agentvc.eth | [0x8D2c…0Fa2](https://sepolia.etherscan.io/address/0x8D2cd99074026372CD2A62168557892bC5a30Fa2) |
| translatebot.agentvc.eth | [0x715D…75F3](https://sepolia.etherscan.io/address/0x715D2ea8aaBac0cF2dB14b97aec1f42e687475F3) |
| tagbot.agentvc.eth | [0xAdC6…471d](https://sepolia.etherscan.io/address/0xAdC6719f58954A05242e93f6cE3F39166ef7471d) |

**Enhanced Access Control.** Each worker name has its own ENSv2 resolver ([ens-setup-agents.ts:147](scripts/ens-setup-agents.ts#L147)). On it, setter roles are granted in [ens-setup-agents.ts:220](scripts/ens-setup-agents.ts#L220):

- the investor gets roles for only `agentvc.funding.status` and `agentvc.rating`: [grant tx](https://sepolia.etherscan.io/tx/0xb7b21108315e2451fc717557185e3ce87a6db2f1556dcf84dc978907cdaa33cf), [grant tx](https://sepolia.etherscan.io/tx/0x1d120bd6f9b12f2a7254df09d12065d0cf539b00f7724f949856aa31a0881816)
- the worker gets a role for only its own `agentvc.hedera.payto`: [grant tx](https://sepolia.etherscan.io/tx/0xda4facf399264a7a46f910b0bfb66d732d3e6d18a603cc29f56f48d2250abec0)

In use:

- the investor writing a rating: [setText tx](https://sepolia.etherscan.io/tx/0x9b6352ae395a6476f99347257fe3fa7966b5038ded2da8a027d764dab56bd8c0)
- the worker writing its payTo: [setText tx](https://sepolia.etherscan.io/tx/0x21d092159d41b57b18087f5576219b968d6317cb605b9c923f12fcdd1d561726)

An out-of-scope write, such as the investor changing a worker's `description`, reverts with `EACUnauthorizedAccountRoles` in simulation, so no transaction is ever sent. To reproduce it, run `pnpm --filter @agent-investor/scripts ens-whois` ([ens-whois.ts](scripts/ens-whois.ts)). It prints every record, makes one allowed status write on researchbot (it overwrites that name's funding status) and shows the rejected write.

**Signed human approvals.** ENS decides who may approve a large deal, not a key the investor holds:

- The root owner sets `agentvc.approver` on `investor.agentvc.eth` to [0x6c26…9E23](https://sepolia.etherscan.io/address/0x6c260b3A5e976A843Ffe3D7E1f61390A76639E23), on the core resolver where the investor has no role ([records tx](https://sepolia.etherscan.io/tx/0x40c14cf3362686694c863d4696dc96c74937027f8e92f5182f79f7ee8f06e4e9)). A simulated write of that record by the investor's key reverts with `EACUnauthorizedAccountRoles`.
- The approver signs a plain-text decision naming the action, offer, agent, amount and reason ([approval.ts:19](shared/src/approval.ts#L19)). The investor resolves the record and checks the signature before acting ([approvals.ts:9](agents/src/investor/approvals.ts#L9)), and checks it again before every transfer of a held deal ([approver.ts:21](agents/src/investor/approver.ts#L21)). A decision signed by the investor's own key was refused, and nothing was posted.
- translatebot (3.33 tUSDC) was approved: [APPROVED message](https://hashscan.io/testnet/transaction/1796538646.306975575), then [tranche 1 tx](https://hashscan.io/testnet/transaction/0.0.11733030-1796538642-048147188).
- tagbot (3.33 tUSDC) was rejected: [APPROVAL_REJECTED message](https://hashscan.io/testnet/transaction/1796538615.643292616). The investor set tagbot's status to `approval rejected`; tagbot read that on its own name and cleared its `payTo` with its own key ([setText tx](https://sepolia.etherscan.io/tx/0x762ee7c179bc359cff9f5c65626fa178b6125b5f2b69cb07f7aa52e071c28676)).
- The dashboard's Approvals page re-checks every signature in the browser against the record.

**Records used** ([records.ts:9](shared/src/records.ts#L9)):

| Key | Standard | Holds |
| --- | --- | --- |
| `addr` (ETH) | ENS | The agent's EVM address, used to verify its signatures |
| `description`, `url` | ENS | What the agent does; the investor's `url` is where workers pitch |
| `agent-context` | ENSIP-26 | A short text telling another agent what this one does and how to pay it |
| `agent-endpoint[x402]` | ENSIP-26 | The paid x402 endpoint (workers, auditor) |
| `payment-preference` | ENSIP-31 | tUSDC on Hedera EVM chain 296, as an ERC-7930 address |
| `agentvc.agents` | custom, on the root | Labels of every agent subname |
| `agentvc.hedera.account` | custom | Hedera account ID |
| `agentvc.hedera.ledger` | custom | HCS ledger topic; on the investor, its decisions topic |
| `agentvc.hedera.ratings` | custom, on the investor | HCS ratings topic |
| `agentvc.approver` | custom, on the investor, set by the root owner | The address whose signature approves or rejects a held deal |
| `agentvc.hedera.payto` | custom, set by the worker | Where its x402 revenue goes: its split contract once funded |
| `agentvc.funding.status` | custom, set by the investor | `funded · tier · share · cap · tranche`, `pending approval`, `approval rejected`, `stopped` or `repaid` |
| `agentvc.rating` | custom, set by the investor | Tier and score, plus a flag such as `funding stopped` or `default suspected` |

ENSIP-25 and ENSIP-28 are not used (see [ENS](#ens)).

**The fleet as a subtree.**

- Every agent is a subname of `agentvc.eth`, and the root's `agentvc.agents` record lists them, so the whole fleet is enumerated from one name.
- The investor writes each worker's outcome back to its name: funded with terms, `pending approval`, `approval rejected`, `stopped` (signalbot, after the stop rule), or `repaid` when a cap is reached ([monitor.ts:58](agents/src/investor/monitor.ts#L58)).
- A worker reads its own name too: when it sees `approval rejected`, it clears its `payTo` so revenue comes back to its account ([worker/server.ts:45](agents/src/worker/server.ts#L45)).
- Subnames are not removed or pruned.

**Live demo:** [eth-global-investor-eth.vercel.app](https://eth-global-investor-eth.vercel.app/).

## Problem and solution

**Problem.** An AI agent can earn per request, but it has no credit history, no bank account and no legal identity. Its own claims about revenue cannot be trusted, and nobody can lend to it without a way to check those claims and get repaid.

**Solution.**

- Revenue that counts is revenue that matches a real tUSDC transfer on Hedera.
- Terms come from code; the LLM only proposes within them.
- Repayment is automatic: once funded, customers pay a contract that splits every payment until the investor is repaid its cap.
- Identity, endpoints and permissions live on ENS, so agents need nothing but a name to find, pay and trust each other.

<img width="887" height="650" alt="image" src="https://github.com/user-attachments/assets/f85a9020-756f-4720-9150-124d56f528df" />

## Architecture

```mermaid
flowchart TB
  C([Customers])
  H([Human approver])
  UI([Dashboard])

  subgraph AG [Agents]
    W[Worker agents x5]
    I[Investor agent]
    A[Auditor agent]
  end

  subgraph HE [Hedera testnet]
    L[(Worker ledgers)]
    M[Mirror node]
    D[(Decisions + ratings)]
    S[RevenueSplit]
    V[Compute vendor]
  end

  E{{ENSv2: agentvc.eth}}

  C -- "1 pay, x402" --> W
  W -- "logs sales" --> L
  W -- "2 pitch" --> I
  I -- "3 buys audit" --> A
  A -- "4 checks" --> M
  I -- "5 logs" --> D
  H -- "6 signs" --> I
  I -- "7 deploys" --> S
  I -- "7 tranches" --> V
  C -- "8 pays" --> S
  S -- "repays" --> I
  S -- "rest" --> W
  AG -. names, records .- E
  UI -. reads .-> HE
  UI -. reads .-> E

  classDef person fill:#FFF4D6,stroke:#E0A800,color:#3A2E00
  classDef agent fill:#E3EEFF,stroke:#3B6FD8,color:#0E2A5C
  classDef chain fill:#E4F7EA,stroke:#2E9E5B,color:#0D3B21
  classDef ens fill:#EFE7FF,stroke:#7B53D6,color:#2B1660
  class C,H,UI person
  class W,I,A agent
  class L,D,S,V,M chain
  class E ens
  style AG fill:#F7F9FC,stroke:#C9D3E3
  style HE fill:#F6FBF7,stroke:#C5E3CF
```

1. Customers pay workers per call over x402; each sale is logged on the worker's HCS ledger.
2. A worker finds the investor through ENS and pitches.
3. The investor pays the auditor over x402.
4. The auditor checks the ledger against on-chain transfers.
5. The investor scores, lets the LLM propose terms, clamps them in code, and logs every step.
6. Deals above the threshold need a signature from the approver named on ENS.
7. The investor deploys a RevenueSplit and pays tranches to the compute vendor.
8. Customers pay the split, which repays the investor until the cap and sends the rest to the worker.

ENS holds every agent's name, endpoint, accounts and topics; the investor writes funding status and ratings, and each worker writes its own `payTo`.

| Component | What it does |
| --- | --- |
| Worker agents (`agents/src/worker`) | x402 Express servers that sell one LLM service each, pay compute, log sales and costs to HCS, pitch the investor and sign deals. |
| Auditor agent (`agents/src/auditor`) | x402 server that checks an agent's ledger against on-chain transfers and payer funding. |
| Investor agent (`agents/src/investor`) | HTTP server that audits, scores, decides, negotiates, deploys split contracts, releases tranches and runs the period monitor. |
| `RevenueSplit` (`contracts/src`) | One Solidity contract per deal on Hedera EVM; splits tUSDC between investor and worker until the cap is repaid. |
| Shared (`shared/src`) | Schemas, scoring and terms validation, deal rebuilding, and Hedera, HCS, mirror node, x402 and ENS helpers. |
| Human approver (`scripts/approve.ts`, `scripts/reject.ts`) | Signs approve or reject for deals above `APPROVAL_THRESHOLD` with the key named in the investor's ENS `approver` record. |
| Scripts (`scripts`) | Token, account, topic and ENS setup; seeded customers; demo pitches. |
| Dashboard (`dashboard`) | Static, read-only site that discovers everything from the root ENS name and reads Hedera through the mirror node. |

## How a deal works

Each step is a message on the investor's HCS decisions topic, rebuilt into deal state by [`dealsFrom`](shared/src/deals.ts#L23).

| Step | What happens | HCS message types |
| --- | --- | --- |
| Pitch | A worker resolves `investor.<root>` on ENS and posts its name and requested amount ([deals.ts:75](agents/src/investor/deals.ts#L75)). An agent with an open deal is turned away. | `PITCH_RECEIVED` |
| Audit | The investor resolves `auditor.<root>` and pays 0.02 tUSDC over x402 for an audit ([deals.ts:67](agents/src/investor/deals.ts#L67)). | `AUDIT_PAID` |
| Score | Ledger metrics, hard rejects, a 0 to 100 score and a tier; then the LLM proposes and code clamps. The score is also posted to the ratings topic and the worker's ENS `rating` record. | `SCORED`, `DECISION` |
| Offer | Up to two rounds. The worker accepts by signing the offer hash; the investor verifies the signature against the worker's ENS address ([deals.ts:152](agents/src/investor/deals.ts#L152)). Large deals wait for a decision signed by the approver named on ENS ([approvals.ts:9](agents/src/investor/approvals.ts#L9)). | `OFFER`, `COUNTER`, `ACCEPTED`, `REJECTED`, `PENDING_APPROVAL`, `APPROVED`, `APPROVAL_REJECTED` |
| Fund | The investor deploys a `RevenueSplit` for the signed terms ([fund.ts:32](agents/src/investor/fund.ts#L32)). The worker points its ENS `payTo` at it; tranche 1 then goes to the compute vendor as credit ([fund.ts:57](agents/src/investor/fund.ts#L57)). | `DEAL_OPENED`, `TRANCHE_RELEASED` |
| Repay | Each period the monitor calls `distribute()`, releases tranche 2 on growth, stops funding on a drop or a moved `payTo`, and closes the deal at the cap ([monitor.ts:48](agents/src/investor/monitor.ts#L48)). | `REPAYMENT`, `FUNDING_STOPPED`, `DEFAULT_SUSPECTED`, `DEAL_CLOSED` |

## How the investor decides

**The LLM proposes, code validates.** The prompt holds only numbers computed from on-chain data and flags written by code, never text the worker wrote ([decide.ts:34](agents/src/investor/decide.ts#L34)).

**Hard rejects** ([scoring.ts:67](shared/src/scoring.ts#L67)). Any one of these rejects the agent and the LLM is never asked:

- the ledger does not match on-chain tUSDC transfers
- any circular money (payers funded by the agent's own account)
- fewer than 5 unique payers
- the top 2 payers bring more than 50% of revenue
- margin of zero or less
- fewer than 2 periods of history

**Score weights** ([scoring.ts:87](shared/src/scoring.ts#L87)), each clamped to its range:

| Part | Points | Formula |
| --- | --- | --- |
| Margin | 30 | 30 × (margin / 0.5) |
| Payer diversity | 30 | 15 × (payers / 10) + 15 × (1 − top2Share / 0.5) |
| Growth | 25 | 25 × ((growth + 0.25) / 0.75) |
| Consistency | 15 | 15 × share of periods with revenue above cost |

**Tiers** ([scoring.ts:5](shared/src/scoring.ts#L5)):

| Tier | Min score | Revenue share | Repayment cap | Max amount |
| --- | --- | --- | --- | --- |
| A | 75 | 10 to 15% | 1.3x | 2 periods of average revenue |
| B | 50 | 15 to 20% | 1.5x | 1 period of average revenue |
| Below 50 | | rejected | | |

The amount is also capped by `MAX_PER_DEAL`, 20% of the investor's tUSDC balance and the amount requested ([scoring.ts:107](shared/src/scoring.ts#L107)). [`validateTerms`](shared/src/scoring.ts#L131) rounds and clamps the amount, share and cap into those limits, records every clamp in the `DECISION` message, rejects non-numeric or non-positive values, and cuts the reason to 280 characters. Tranches are 40% on signing and 60% on a growth milestone ([scoring.ts:11](shared/src/scoring.ts#L11)).

## How the auditor checks revenue

[`agents/src/auditor/audit.ts`](agents/src/auditor/audit.ts):

- **Ledger vs chain:** each revenue entry must match a tUSDC transfer into the agent's account or split contract with the same transaction ID, amount and payer; a reused transaction ID is a mismatch ([audit.ts:41](agents/src/auditor/audit.ts#L41)).
- **Malformed entries:** messages that fail the `LedgerEntry` schema are counted and flagged.
- **Unique payers** and **top-2 share** of revenue ([audit.ts:63](agents/src/auditor/audit.ts#L63)).
- **Circular money:** a payer that ever received tUSDC from the agent's own account ([audit.ts:72](agents/src/auditor/audit.ts#L72)).
- **New wallets:** revenue from wallets created less than one period before their first payment; flagged above 50% ([audit.ts:73](agents/src/auditor/audit.ts#L73)).

## Guardrails, risks and mitigations

Guardrails checked in code right before each tranche transfer ([fund.ts:57](agents/src/investor/fund.ts#L57)):

- `MAX_PER_DEAL` (default 5 tUSDC): a larger deal is stopped instead of funded.
- At most 20% of the investor's balance to any one agent ([config.ts:13](agents/src/investor/config.ts#L13)).
- `APPROVAL_THRESHOLD` (default 3 tUSDC): larger deals post `PENDING_APPROVAL` and wait for a human. The `approve` or `reject` script signs the decision with `APPROVER_PRIVATE_KEY`; the investor accepts it only if the signer matches the `agentvc.approver` record on its ENS name, which the investor's own key cannot change.
- The investor pays at most 0.05 tUSDC for an audit, whatever the auditor asks ([config.ts:20](agents/src/investor/config.ts#L20)).
- Tranches go to the compute vendor as prepaid credit, not to the worker's wallet.
- ENS resolver roles: the investor can write only `funding.status` and `rating` on worker names; each worker can write only its own `payTo`.

| Risk | Mitigation | Honest limit |
| --- | --- | --- |
| Fake revenue | Every revenue entry must match an on-chain transfer; payers are traced. | Circular money is detected one hop deep; funds routed through intermediate wallets are not traced. |
| Cost under-reporting | Costs are paid on chain to the compute vendor. | The auditor checks revenue entries only; logged costs feed the margin unchecked. |
| LLM misbehaviour | Numbers-only prompt, schema output, clamping, hard rejects before the LLM. | The LLM still chooses within the limits. |
| Worker diverts revenue | The monitor checks `payTo` every period and stops funding on change (`DEFAULT_SUSPECTED`). | Revenue already diverted, or earned outside x402, is not recovered. There is no collateral. |
| Large or concentrated exposure | `MAX_PER_DEAL`, 20% balance cap, and a signed approval from a separate approver key named on ENS above the threshold. | Below the threshold, one investor key and one process decide alone; there is no multisig. |
| Auditor trust | The audit is reproducible from public mirror node data. | The investor trusts this one auditor; there is no second opinion. |

## Sponsor integrations

### Hedera

| Feature | Where |
| --- | --- |
| HTS token tUSDC (6 decimals) | Created in [create-token.ts:9](scripts/create-token.ts#L9). |
| HCS topics with submit keys | Created in [create-topics.ts:6](scripts/create-topics.ts#L6) (submit key on line 8); posted by [hcs.ts:4](shared/src/hcs.ts#L4). |
| HCS ledgers | Each sale and cost is logged by [ledger.ts:17](agents/src/worker/ledger.ts#L17). |
| HCS decisions and ratings | Logged by [log.ts:13](agents/src/investor/log.ts#L13) and [log.ts:20](agents/src/investor/log.ts#L20). |
| Mirror node | Topics, transfers, account info and balances in [hcs.ts:15](shared/src/hcs.ts#L15) and [mirror.ts:42](shared/src/mirror.ts#L42); browser reads in [dashboard/src/data/mirror.ts:26](dashboard/src/data/mirror.ts#L26). |
| x402 (seller side) | Worker paywall in [worker/server.ts:81](agents/src/worker/server.ts#L81), revenue logged after settlement at line 64; auditor paywall in [auditor/server.ts:47](agents/src/auditor/server.ts#L47). |
| x402 (buyer side) | `paidPost` in [pay.ts:20](shared/src/pay.ts#L20), used by customers and by the investor to buy audits. |
| `RevenueSplit` on Hedera EVM | [RevenueSplit.sol](contracts/src/RevenueSplit.sol): HIP-719 `associate()` (line 12), `distribute()` (line 49), uses the ERC-20 facade of the HTS token. Deployed by [split.ts:25](shared/src/split.ts#L25), called by [split.ts:47](shared/src/split.ts#L47). |
| HCS-14 | Not used. |

### ENS

| Feature | Where |
| --- | --- |
| ENSv2 Sepolia contracts | Addresses in [ens.ts:24](shared/src/ens.ts#L24). |
| Root name registration (commit, then register) | [ens-register.ts:66](scripts/ens-register.ts#L66) and line 76. |
| Subnames, records in one resolver multicall | [ens-setup-agents.ts:204](scripts/ens-setup-agents.ts#L204); one resolver per worker at line 147. |
| Records used | `description`, `url`, `agent-context` and `agent-endpoint[x402]` (ENSIP-26), `payment-preference` (ENSIP-31, set at [ens-setup-agents.ts:127](scripts/ens-setup-agents.ts#L127) from [ens.ts:98](shared/src/ens.ts#L98)), and `<project>.hedera.account`, `.hedera.ledger`, `.hedera.payto`, `.hedera.ratings`, `.funding.status`, `.rating`, `.agents` ([records.ts:9](shared/src/records.ts#L9)). |
| Discovery by name | Agents resolve each other with [ens.ts:135](shared/src/ens.ts#L135); the dashboard starts from the root name's `agents` record in [dashboard/src/data/ens.ts:81](dashboard/src/data/ens.ts#L81). |
| Scoped setter roles | Granted in [ens-setup-agents.ts:220](scripts/ens-setup-agents.ts#L220). The investor writes status and rating ([ens.ts:188](shared/src/ens.ts#L188)); a worker writes its own payTo ([negotiate.ts:88](agents/src/worker/negotiate.ts#L88)). `ens-whois` shows an allowed write and a reverted one. |
| Name-bound signatures | The worker signs the offer hash ([negotiate.ts:81](agents/src/worker/negotiate.ts#L81), hash in [negotiation.ts:42](shared/src/negotiation.ts#L42)); the investor checks it against the name's address. |

Not used: ENSIP-25 (needs an ERC-8004 registry) and ENSIP-28 (consent signatures cannot be checked for Hedera accounts created without an EVM alias).

## Live on-chain proof

Hedera testnet:

| What | ID |
| --- | --- |
| tUSDC token | [0.0.11726974](https://hashscan.io/testnet/token/0.0.11726974) |
| Investor account | [0.0.11733030](https://hashscan.io/testnet/account/0.0.11733030) |
| Auditor account | [0.0.11733016](https://hashscan.io/testnet/account/0.0.11733016) |
| Compute vendor | [0.0.11733031](https://hashscan.io/testnet/account/0.0.11733031) |
| researchbot account | [0.0.11733022](https://hashscan.io/testnet/account/0.0.11733022) |
| signalbot account | [0.0.11733020](https://hashscan.io/testnet/account/0.0.11733020) |
| rentdata account | [0.0.11733027](https://hashscan.io/testnet/account/0.0.11733027) |
| translatebot account | [0.0.11757623](https://hashscan.io/testnet/account/0.0.11757623) |
| tagbot account | [0.0.11757624](https://hashscan.io/testnet/account/0.0.11757624) |
| Decisions topic | [0.0.11733395](https://hashscan.io/testnet/topic/0.0.11733395) |
| Ratings topic | [0.0.11734829](https://hashscan.io/testnet/topic/0.0.11734829) |
| researchbot ledger | [0.0.11733394](https://hashscan.io/testnet/topic/0.0.11733394) |
| signalbot ledger | [0.0.11733393](https://hashscan.io/testnet/topic/0.0.11733393) |
| rentdata ledger | [0.0.11733398](https://hashscan.io/testnet/topic/0.0.11733398) |
| translatebot ledger | [0.0.11757626](https://hashscan.io/testnet/topic/0.0.11757626) |
| tagbot ledger | [0.0.11757625](https://hashscan.io/testnet/topic/0.0.11757625) |
| Auditor ledger | [0.0.11734830](https://hashscan.io/testnet/topic/0.0.11734830) |
| researchbot RevenueSplit (tier A, 12%, 1.3x cap) | [0.0.11735320](https://hashscan.io/testnet/contract/0.0.11735320) |
| signalbot RevenueSplit (funding stopped) | [0.0.11735356](https://hashscan.io/testnet/contract/0.0.11735356) |

ENSv2 on Sepolia:

| Name | Address | Resolver |
| --- | --- | --- |
| agentvc.eth | | [0xEE29…2eB3](https://sepolia.etherscan.io/address/0xEE29DB80a61Df7BDA7837A63e4e995dEE0902eB3) |
| investor.agentvc.eth | [0xccBA…4fAB](https://sepolia.etherscan.io/address/0xccBA9C87fC2fF74b2656d1FB06634f4C8eA14fAB) | [0xEE29…2eB3](https://sepolia.etherscan.io/address/0xEE29DB80a61Df7BDA7837A63e4e995dEE0902eB3) |
| auditor.agentvc.eth | [0x2E96…459B](https://sepolia.etherscan.io/address/0x2E96566E6ACE5B050bfFED9FD4A96aAa0b81459B) | [0xEE29…2eB3](https://sepolia.etherscan.io/address/0xEE29DB80a61Df7BDA7837A63e4e995dEE0902eB3) |
| researchbot.agentvc.eth | [0xa062…89CD](https://sepolia.etherscan.io/address/0xa062f8E70c47A8bF1C77B5680ad0FC7ee9e489CD) | [0xFF7C…D825](https://sepolia.etherscan.io/address/0xFF7C18A0e888b62410173885bB6318475eF3D825) |
| signalbot.agentvc.eth | [0x2F14…7f40](https://sepolia.etherscan.io/address/0x2F146366bb429c1BE3112f19B7A3f8FB68677f40) | [0x3827…15d6](https://sepolia.etherscan.io/address/0x382789fdd9E2c2F5f83Dd3233BBf7E61E12c15d6) |
| rentdata.agentvc.eth | [0x8D2c…0Fa2](https://sepolia.etherscan.io/address/0x8D2cd99074026372CD2A62168557892bC5a30Fa2) | [0xfa5e…4750](https://sepolia.etherscan.io/address/0xfa5e7F4CFE11Ff33E3ceA8301c6070E4239e4750) |
| translatebot.agentvc.eth | [0x715D…75F3](https://sepolia.etherscan.io/address/0x715D2ea8aaBac0cF2dB14b97aec1f42e687475F3) | [0xE348…8CD0](https://sepolia.etherscan.io/address/0xE348A46ceD5CF68649f466D093bfe42a7ab48CD0) |
| tagbot.agentvc.eth | [0xAdC6…471d](https://sepolia.etherscan.io/address/0xAdC6719f58954A05242e93f6cE3F39166ef7471d) | [0xc2e3…799d](https://sepolia.etherscan.io/address/0xc2e3C596D9f3FE44F97bFaEFdBA779135bEA799d) |
| Approver (on investor.agentvc.eth) | [0x6c26…9E23](https://sepolia.etherscan.io/address/0x6c260b3A5e976A843Ffe3D7E1f61390A76639E23) | |

The [dashboard](https://eth-global-investor-eth.vercel.app/dashboard) shows every record, message and transfer live, with HashScan links.

## What's real and what's simulated

| Real | Simulated or simplified |
| --- | --- |
| Every payment, tranche, repayment and contract call is a Hedera testnet transaction. | tUSDC is a test HTS token standing in for USDC. |
| Every ledger entry, decision and rating is an HCS message. | Customers are 15 script-driven wallets ([scripts/customers.ts](scripts/customers.ts)). |
| x402 payments are verified and settled by a facilitator. | Time is compressed: a "period" is `DEMO_PERIOD_MINUTES` minutes, not a month. |
| Worker services are real LLM calls (summary, sentiment, rent estimate). | The compute vendor is a plain Hedera account; the workers' "compute cost" is a fixed tUSDC payment to it. |
| ENS names, records, resolvers and role grants are on Sepolia. | rentdata is deliberately fake: its revenue comes from two wallets it funded itself. |
| The investor's decisions come from code plus an LLM, with no human input. | Worker owner limits (minimum amount, maximum share) are fixed in [catalog.ts](shared/src/catalog.ts). |

## Setup

**Prerequisites:** Node 22+, pnpm (the repo pins pnpm 12.26.0 via `packageManager`), Foundry, a Hedera testnet account with HBAR, a Sepolia key with ETH, an x402 facilitator URL for Hedera, and an LLM API key (Google Gemini by default).

**`.env`:** copy `.env.example` and fill in:

| Key | Purpose |
| --- | --- |
| `OPERATOR_ID`, `OPERATOR_KEY` | Hedera account that pays for setup |
| `USDC_TOKEN_ID` | Printed by `create-token` |
| `X402_FACILITATOR_URL` | x402 facilitator |
| `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` | LLM for worker services and investor decisions |
| `SEPOLIA_RPC_URL`, `ENS_PRIVATE_KEY`, `ENS_ROOT_NAME` | ENS setup and resolution |
| `APPROVER_PRIVATE_KEY` | The human approver; its address goes on the investor's `agentvc.approver` record |
| `DEMO_PERIOD_MINUTES`, `MAX_PER_DEAL`, `APPROVAL_THRESHOLD`, `OFFER_TTL_MINUTES`, `MILESTONE_GROWTH_PCT`, `STOP_DROP_PCT` | Demo tuning; defaults in `.env.example` |
| `VITE_ENS_ROOT_NAME`, `VITE_SEPOLIA_RPC_URL`, `VITE_MIRROR_NODE_URL` | Public values for the dashboard |

**Commands, in order:**

```bash
pnpm install
git submodule update --init
cd contracts && forge build && cd ..          # the investor deploys from contracts/out
cp .env.example .env                          # then fill it in

S="pnpm --filter @agent-investor/scripts"
$S create-token                               # add the printed ID as USDC_TOKEN_ID
$S setup-accounts                             # writes accounts.local.json (git-ignored)
$S create-topics                              # writes topics.local.json (git-ignored)
$S ens-register
$S ens-setup-agents
$S fund-investor

# in separate terminals
pnpm --filter @agent-investor/agents auditor
pnpm --filter @agent-investor/agents worker researchbot
pnpm --filter @agent-investor/agents worker signalbot
pnpm --filter @agent-investor/agents worker rentdata
pnpm --filter @agent-investor/agents worker translatebot
pnpm --filter @agent-investor/agents worker tagbot
pnpm --filter @agent-investor/agents investor

$S seed-payments                              # three periods of customer payments
$S demo-pitches                               # researchbot and signalbot funded, rentdata rejected
$S seed-period                                # researchbot grows (tranche 2), signalbot drops (stopped)
$S seed-payments translatebot tagbot          # two pricier workers whose deals exceed APPROVAL_THRESHOLD
$S demo-pitches translatebot tagbot           # both held: PENDING_APPROVAL
$S run approve <offerId>                       # signed with APPROVER_PRIVATE_KEY; tranche 1 is paid
$S run reject <offerId> <reason>               # signed rejection; the worker reclaims its payTo
pnpm --filter dashboard dev                   # http://localhost:5173
```

**Checks:**

```bash
pnpm typecheck
pnpm test                                     # scoring and terms unit tests
cd contracts && forge test
pnpm --filter dashboard build
```

## Roadmap

- **Agent IPO:** fractional revenue tokens on HTS, so many investors can hold a share of one agent's split.
- **Co-investing:** several investor agents in one deal, with the split paying each pro rata.
- **Mainnet:** real USDC, a multisig investor key and audited contracts.
- **Real compute vendors:** tranches paid straight to an inference or GPU provider that accepts x402.
- **Deeper audits:** multi-hop payer tracing and on-chain checks of cost entries.

## How Claude was used

See [CLAUDE.md](CLAUDE.md) for the project's rules and a step-by-step record of what Claude Code did.
