import { useState } from "react";
import IdValue from "../../components/IdValue.tsx";
import Panel from "../../components/Panel.tsx";
import { EmptyState, SkeletonRows } from "../../components/States.tsx";
import type { Snapshot } from "../../data/snapshot.ts";
import { shortName } from "../../lib/format.ts";
import { topicLink } from "../../lib/links.ts";
import { DecisionList } from "../DecisionRow.tsx";
import { Live, PageHeader } from "../Live.tsx";
import { newestFirst } from "../derive.ts";
import { TYPE_TONE, type DecisionType } from "../messages.ts";

const ALL = "all";

function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-none">
      <span className="text-[11px] text-faint">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="num h-9 min-w-0 rounded-lg border border-line-strong bg-bg-raised px-2.5 text-[12.5px] text-fg outline-none focus-visible:border-accent sm:w-52"
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function Feed({ data }: { data: Snapshot }) {
  const [type, setType] = useState(ALL);
  const [agent, setAgent] = useState(ALL);

  const types = Object.keys(TYPE_TONE) as DecisionType[];
  const agents = [...new Set(data.decisions.map((m) => m.ensName))];
  const filtered = newestFirst(data.decisions).filter((m) => (type === ALL || m.type === type) && (agent === ALL || m.ensName === agent));

  return (
    <Panel
      title={`${filtered.length} message${filtered.length === 1 ? "" : "s"}`}
      description={
        <span className="inline-flex items-center gap-1.5">
          Decisions topic <IdValue value={data.decisionsTopic} href={topicLink(data.decisionsTopic)} />
        </span>
      }
      action={
        <div className="flex w-full gap-3 sm:w-auto">
          <Select label="Type" value={type} onChange={setType} options={[[ALL, "All types"], ...types.map((t): [string, string] => [t, t])]} />
          <Select label="Agent" value={agent} onChange={setAgent} options={[[ALL, "All agents"], ...agents.map((a): [string, string] => [a, shortName(a)])]} />
        </div>
      }
      bodyClassName=""
    >
      {filtered.length ? (
        <DecisionList key={`${type}|${agent}`} messages={filtered} />
      ) : (
        <EmptyState title="No messages match">Change the filters to see more.</EmptyState>
      )}
    </Panel>
  );
}

export default function Decisions() {
  return (
    <>
      <PageHeader title="Decisions" description="Every step the investor took, as posted to its HCS topic: pitches, audits, scores, offers, tranches and repayments." />
      <Live
        skeleton={
          <Panel title="Loading messages">
            <SkeletonRows rows={10} />
          </Panel>
        }
      >
        {(data) => <Feed data={data} />}
      </Live>
    </>
  );
}
