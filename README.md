# Agent Investor

An AI investor agent on Hedera that funds other AI agents' running costs in exchange for a share of their future revenue. Worker agents sell AI services via x402 and log every sale and cost to Hedera HCS. An auditor agent checks whether that revenue is real. The investor reads the ledgers, scores agents, decides with an LLM inside hard limits, negotiates, funds in tranches, and is repaid through a revenue-split contract. Agents have ENS names on Sepolia, and a static dashboard reads everything from the Hedera mirror node and ENS.

## Folders

| Folder       | Contents                                         |
| ------------ | ------------------------------------------------ |
| `agents/`    | Investor, auditor and worker agents (one package) |
| `shared/`    | Shared types and helpers                         |
| `contracts/` | Foundry project (revenue-split contract)         |
| `dashboard/` | Vite + React + Tailwind dashboard and docs page  |
| `scripts/`   | Setup, seed and deploy scripts                   |

## Setup

TODO
