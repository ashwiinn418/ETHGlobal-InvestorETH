import type { ReactNode } from "react";
import { Link } from "react-router";
import Chip from "../../components/Chip.tsx";
import IdValue from "../../components/IdValue.tsx";
import { EmptyState, Skeleton } from "../../components/States.tsx";
import type { Agent } from "../../data/ens.ts";
import type { Snapshot } from "../../data/snapshot.ts";
import { pct, tusdc } from "../../lib/format.ts";
import { accountLink, contractLink, topicLink } from "../../lib/links.ts";
import { ROLE_TONE } from "../AgentList.tsx";
import { Live, PageHeader } from "../Live.tsx";
import { ledgerTotals } from "../derive.ts";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 py-1.5">
      <span className="shrink-0 text-[12.5px] text-muted">{label}</span>
      <span className="flex min-w-0 justify-end text-right text-[12.5px]">{children}</span>
    </div>
  );
}

function AgentCard({ agent, data }: { agent: Agent; data: Snapshot }) {
  const totals = agent.role === "worker" ? ledgerTotals(data.ledgers[agent.name] ?? []) : null;
  return (
    <article className="glass flex min-w-0 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/dashboard/agents/${agent.label}`} className="block truncate text-[15px] font-medium hover:text-accent-ink">
            {agent.name}
          </Link>
          <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-[13px] leading-snug text-muted">{agent.description ?? "No description record"}</p>
        </div>
        <Chip tone={ROLE_TONE[agent.role]}>{agent.role}</Chip>
      </div>

      {totals && (
        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-line bg-bg/40 p-3">
          {[
            ["Revenue", tusdc(totals.revenue)],
            ["Cost", tusdc(totals.cost)],
            ["Margin", pct(totals.margin)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[11px] text-faint">{label}</dt>
              <dd className="num mt-0.5 truncate text-sm">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-3 divide-y divide-line">
        <Field label="Funding">
          <span className="truncate">{agent.fundingStatus ?? <span className="text-faint">none</span>}</span>
        </Field>
        <Field label="Rating">
          <span className="truncate">{agent.rating ?? <span className="text-faint">none</span>}</span>
        </Field>
        <Field label="Hedera account">{agent.hederaAccount ? <IdValue value={agent.hederaAccount} href={accountLink(agent.hederaAccount)} /> : "none"}</Field>
        <Field label="HCS ledger">{agent.ledgerTopic ? <IdValue value={agent.ledgerTopic} href={topicLink(agent.ledgerTopic)} /> : "none"}</Field>
        {agent.payTo && (
          <Field label="payTo">
            <IdValue value={agent.payTo} href={contractLink(agent.payTo)} />
          </Field>
        )}
      </div>
    </article>
  );
}

function Grid({ data }: { data: Snapshot }) {
  if (!data.agents.length) return <EmptyState title="No agents found">The root name lists no agent subnames.</EmptyState>;
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {data.agents.map((agent) => (
        <AgentCard key={agent.name} agent={agent} data={data} />
      ))}
    </div>
  );
}

export default function Agents() {
  return (
    <>
      <PageHeader title="Agents" description="Every subname listed on the root ENS name, with its records and HCS ledger totals." />
      <Live
        skeleton={
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-64 rounded-[var(--radius-panel)]" />
            ))}
          </div>
        }
      >
        {(data) => <Grid data={data} />}
      </Live>
    </>
  );
}
