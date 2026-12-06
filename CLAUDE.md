# CLAUDE.md

Guidance for Claude Code when working in this repo, and a record of how Claude is used in the project.

## Rules

- Build one step at a time; do only what the current step asks.
- No extra features, files, abstractions or dependencies unless asked. Ask before adding a dependency.
- Before installing any package, check it exists on npm and use its current stable version. If a named package doesn't exist or has a different name, stop and say so — never substitute silently.
- Small, readable files. No dead code, no commented-out code, no stray `console.log`s.
- Never commit secrets. Read config only from `.env`.
- Conventional commit messages: `feat|fix|chore|docs|test(scope): message`.
- Guardrails live in code, never only in prompts: the LLM proposes, code validates.
- No mock or fallback data once the real integration exists; failures surface as errors.
- Keep the dashboard minimal and keep its Docs page (`dashboard/src/Docs.tsx`) in sync with how the system works.

## Stack (fixed)

TypeScript, Node 22, pnpm workspaces, tsx, @hiero-ledger/sdk (not @hashgraph/sdk), @x402/core + @x402/express + @x402/hedera (facilitator from `X402_FACILITATOR_URL`), Express, Vercel AI SDK (`ai`) + zod, viem, Foundry, Vite + React + Tailwind, dotenv.

## How Claude is used

The project idea, architecture, stack and step plan are the author's. Claude Code is used as a pair programmer, one reviewed step at a time; the author reviews and commits every change.

| Step | What Claude did |
| ---- | --------------- |
| 0 — Repo skeleton | Set up the pnpm workspace, TypeScript config, Foundry project, blank Vite + React + Tailwind dashboard with a Docs page, README and this file. |
| 1 — x402 spike | Read the Hedera x402 docs and package types, minted a test tUSDC HTS token, wrote the buyer-setup script, an x402-gated Express route and a paying client, and verified a settled tUSDC payment on testnet. |
| 2 — Agents that earn | Built the shared Hedera/HCS/mirror helpers and ledger types, account and topic setup scripts, one configurable x402 worker that calls the LLM, pays its compute cost and logs revenue and cost to HCS, and a seeding script with one fake circular-revenue agent; verified ledger entries against on-chain transfers. |
| 3 — ENS identities | Read the ENSv2 Sepolia docs and ENSIPs 25/26/28/31, wrote scripts to register the root name and mint agent subnames with records via resolver multicalls, granted the investor setter roles scoped to two text keys, wrote `resolveAgent`/`setFundingStatus`, and verified name-only resolution plus an allowed and a rejected investor write on Sepolia. |
| 4 — Investor brain | Built the x402 auditor, pure scoring/validation functions with unit tests (`node:test`), the LLM decision with code-side clamping, a signed two-round negotiation between workers and the investor discovered via ENS, the HCS decision log and ratings (topic + ENS), and a demo script; tuned the decision prompt after the first run rejected healthy agents. |
| 5 — Money flow | Researched HIP-719 association, the ERC-20 facade, Hedera contract fees and ENSv2 setter-grant scope; wrote the `RevenueSplit` contract with Foundry tests, SDK deploy/distribute helpers, per-worker ENS resolvers so workers set only their own payTo, prepaid compute credit, tranche release with guardrails, the period monitor (repayments, milestone, stop rule, default watch), approval and seeding scripts; ran the full flow on testnet. |
| 6 — Site and dashboard | Moved the browser-safe ENS keys and deal rebuilding into `shared`, added the root `agents` and investor `ratings` records so the dashboard discovers everything from one ENS name; built the read-only dashboard (mirror node + ENS, incremental polling, skeleton/empty/error states, charts checked with a palette validator), the landing page with the isometric money-flow board, a GSAP "How it works" section with one animated graph per step, a preloader on every page load, one top navbar for every page, and the Docs page rebuilt from the code; verified every route at 375, 768, 1280 and 1920 px for overflow and console errors. |
| 7 — Ship-ready repo | Audited the repo for unused code, files and dependencies, commented-out code, emojis and secrets, including git history; removed an empty folder. Collected transaction and message IDs from the mirror node and Sepolia. Rewrote the root README with the architecture, decision rules, guardrails and honest limits, prize-track evidence linked to files and on-chain transactions, and a real-vs-simulated table. Added a short README per package. Reran the clean install, typecheck, tests, forge tests and dashboard build. |
| 8 — Signed approvals | Moved the human approval of large deals onto ENS: an `approver` record on the investor's name, set by the root owner on a resolver the investor cannot write. Wrote the signed plain-text decision with unit tests, the investor's `/approvals` route and a re-check of the signature before every transfer of a held deal, the `approve` and `reject` scripts, and a worker that clears its own payTo after a rejection. Added two pricier workers whose deals go above the threshold, made account setup create only missing accounts, showed the approver and in-browser signature checks on the Approvals page, and updated the Docs. Ran one approval and one rejection on testnet. |
