export const GROUPS = ["Getting started", "Concepts", "Reference"] as const;

export const SECTIONS = [
  { id: "overview", title: "Overview", group: "Getting started" },
  { id: "quickstart", title: "Quickstart", group: "Getting started" },
  { id: "architecture", title: "Architecture", group: "Getting started" },
  { id: "workers", title: "Workers and x402", group: "Concepts" },
  { id: "ledgers", title: "HCS ledgers", group: "Concepts" },
  { id: "ens", title: "ENS identities", group: "Concepts" },
  { id: "audit", title: "Audit", group: "Concepts" },
  { id: "scoring", title: "Scoring and tiers", group: "Concepts" },
  { id: "decision", title: "LLM decision", group: "Concepts" },
  { id: "negotiation", title: "Negotiation", group: "Concepts" },
  { id: "revenue-split", title: "Revenue split", group: "Concepts" },
  { id: "monitor", title: "Tranches and monitor", group: "Concepts" },
  { id: "guardrails", title: "Guardrails and approvals", group: "Concepts" },
  { id: "dashboard", title: "Dashboard", group: "Reference" },
  { id: "messages", title: "HCS messages", group: "Reference" },
  { id: "api", title: "Investor API", group: "Reference" },
  { id: "scripts", title: "Scripts", group: "Reference" },
  { id: "configuration", title: "Configuration", group: "Reference" },
  { id: "errors", title: "Rejections and errors", group: "Reference" },
] as const satisfies readonly { id: string; title: string; group: (typeof GROUPS)[number] }[];

export type SectionId = (typeof SECTIONS)[number]["id"];
