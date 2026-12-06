# agents

The three long-running services. The investor scores, negotiates, funds and monitors deals. The auditor sells revenue checks over x402. Each worker is an x402 service that logs its sales and costs to its HCS ledger.

```
pnpm --filter @agent-investor/agents investor
pnpm --filter @agent-investor/agents auditor
pnpm --filter @agent-investor/agents worker researchbot   # or signalbot, rentdata
```
