import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import Chip, { type Tone } from "../components/Chip.tsx";
import { EmptyState } from "../components/States.tsx";
import type { Agent } from "../data/ens.ts";

export const ROLE_TONE: Record<Agent["role"], Tone> = { investor: "accent", auditor: "neutral", worker: "neutral" };

// Compact list of agents with their live ENS status and rating records.
export default function AgentList({ agents, compact = false }: { agents: Agent[]; compact?: boolean }) {
  if (!agents.length) return <EmptyState title="No agents found">The root name lists no agent subnames.</EmptyState>;
  return (
    <ul>
      {agents.map((agent) => (
        <li key={agent.name} className="border-b border-line last:border-b-0">
          <Link to={`/dashboard/agents/${agent.label}`} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-panel">
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium">{agent.name}</span>
                <Chip tone={ROLE_TONE[agent.role]}>{agent.role}</Chip>
              </p>
              <p className="mt-1 truncate text-[12.5px] text-muted">
                {agent.fundingStatus ?? (agent.role === "worker" ? "Not funded" : compact ? agent.description : "No funding record")}
                {agent.rating && <span className="text-faint"> · rated {agent.rating}</span>}
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" strokeWidth={1.75} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
