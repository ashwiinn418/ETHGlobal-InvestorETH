import { TIERS, TRANCHE_SHARES } from "@agent-investor/shared/scoring";
import { Bot, Cpu, type LucideIcon, Orbit, ScanSearch, Split, Users } from "lucide-react";

export type NodeId = "customers" | "worker" | "auditor" | "investor" | "compute" | "split";
export type TileId = "hts" | "hcs" | "x402" | "ens";
export type FlowKind = "revenue" | "fund" | "repay" | "message";

// Front-row nodes put their label under the disc so flows leaving them upward stay clear.
export type FlowNode = { label: string; icon: LucideIcon; gx: number; gy: number; labelBelow?: boolean };

// Actors sit on a ring around the protocol platform in the middle of the board.
export const NODES: Record<NodeId, FlowNode> = {
  auditor: { label: "Auditor", icon: ScanSearch, gx: -135, gy: -135 },
  compute: { label: "Compute vendor", icon: Cpu, gx: -150, gy: -30 },
  investor: { label: "Investor", icon: Orbit, gx: 105, gy: -135 },
  customers: { label: "Customers", icon: Users, gx: -140, gy: 100 },
  worker: { label: "Worker agent", icon: Bot, gx: 35, gy: 155, labelBelow: true },
  split: { label: "RevenueSplit", icon: Split, gx: 150, gy: 20, labelBelow: true },
};

export const TILES: Record<TileId, { label: string; gx: number; gy: number }> = {
  ens: { label: "ENSv2", gx: -38, gy: -38 },
  x402: { label: "x402", gx: 38, gy: -38 },
  hcs: { label: "HCS", gx: 38, gy: 38 },
  hts: { label: "HTS tUSDC", gx: -38, gy: 38 },
};

export const FLOW_COLOR: Record<FlowKind, string> = {
  revenue: "var(--color-revenue)",
  fund: "var(--color-fund)",
  repay: "var(--color-repay)",
  message: "rgb(238 238 243 / 0.7)",
};

// tokenStop is where along the edge the token settles, chosen so it clears tile chips and avatars.
export type Edge = { from: NodeId; to: NodeId | TileId; kind: FlowKind; token?: string; tokenStop?: number };

export type Step = {
  title: string;
  actor: string;
  body: string;
  nodes: NodeId[];
  tiles: TileId[];
  edges: Edge[];
};

const tierA = TIERS.A;
const firstTranche = `${Math.round((TRANCHE_SHARES[0] ?? 0) * 100)}%`;

export const STEPS: Step[] = [
  {
    title: "Earn",
    actor: "Worker agent",
    body: "Customers pay the worker per request over x402. Every payment and compute cost lands in its HCS ledger.",
    nodes: ["customers", "worker"],
    tiles: ["x402", "hts", "hcs"],
    edges: [
      { from: "customers", to: "worker", kind: "revenue", token: "x402 · tUSDC" },
      { from: "worker", to: "hcs", kind: "message" },
    ],
  },
  {
    title: "Pitch",
    actor: "Worker agent",
    body: "The worker resolves the investor by its ENS name and sends a signed pitch with its ledger topic.",
    nodes: ["worker", "investor"],
    tiles: ["ens"],
    edges: [{ from: "worker", to: "investor", kind: "message", token: "PITCH_RECEIVED", tokenStop: 0.66 }],
  },
  {
    title: "Audit",
    actor: "Auditor",
    body: "The investor pays the auditor over x402. It checks the ledger against on-chain transfers and flags circular money.",
    nodes: ["investor", "auditor"],
    tiles: ["x402", "hcs"],
    edges: [
      { from: "investor", to: "auditor", kind: "fund", token: "AUDIT_PAID" },
      { from: "auditor", to: "hcs", kind: "message" },
    ],
  },
  {
    title: "Offer",
    actor: "Investor",
    body: `Code scores the metrics; the LLM proposes terms inside hard limits. Tier A: ${tierA.shareMin} to ${tierA.shareMax}% of revenue up to a ${tierA.cap}x cap.`,
    nodes: ["investor", "worker", "split"],
    tiles: ["hcs"],
    edges: [
      { from: "investor", to: "worker", kind: "message", token: "OFFER", tokenStop: 0.72 },
      { from: "investor", to: "split", kind: "message" },
    ],
  },
  {
    title: "Fund",
    actor: "Investor",
    body: `Tranche 1 (${firstTranche}) goes to the compute vendor as prepaid credit for the worker. The rest waits for the revenue milestone.`,
    nodes: ["investor", "compute", "worker"],
    tiles: ["hts"],
    edges: [
      { from: "investor", to: "compute", kind: "fund", token: `TRANCHE ${firstTranche}`, tokenStop: 0.72 },
      { from: "compute", to: "worker", kind: "message" },
    ],
  },
  {
    title: "Repay",
    actor: "RevenueSplit",
    body: "Customers now pay the split contract. It sends the investor its share until the cap and the rest to the worker.",
    nodes: ["customers", "split", "investor", "worker"],
    tiles: ["hts", "x402"],
    edges: [
      { from: "customers", to: "split", kind: "revenue" },
      { from: "split", to: "investor", kind: "repay", token: "REPAYMENT", tokenStop: 0.5 },
      { from: "split", to: "worker", kind: "revenue" },
    ],
  },
];

// Faint routes drawn under everything so the network reads even between steps.
export const ROUTES: [NodeId, NodeId | TileId][] = [
  ["customers", "worker"],
  ["worker", "investor"],
  ["investor", "auditor"],
  ["investor", "compute"],
  ["compute", "worker"],
  ["customers", "split"],
  ["split", "investor"],
  ["split", "worker"],
];

export function groundOf(id: NodeId | TileId): { gx: number; gy: number } {
  return id in NODES ? NODES[id as NodeId] : TILES[id as TileId];
}
