import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import Chip from "../../components/Chip.tsx";
import IdValue from "../../components/IdValue.tsx";
import Panel from "../../components/Panel.tsx";
import Stat from "../../components/Stat.tsx";
import { EmptyState, Skeleton, SkeletonRows } from "../../components/States.tsx";
import { type Agent, hederaTokenFrom, keys } from "../../data/ens.ts";
import type { Snapshot } from "../../data/snapshot.ts";
import { pct, tusdc } from "../../lib/format.ts";
import { accountLink, contractLink, sepoliaAddressLink, tokenLink, topicLink } from "../../lib/links.ts";
import { ROLE_TONE } from "../AgentList.tsx";
import { DecisionList } from "../DecisionRow.tsx";
import LedgerList from "../LedgerList.tsx";
import { Live, PageHeader } from "../Live.tsx";
import Legend from "../charts/Legend.tsx";
import PeriodBars, { COST_COLOR, REVENUE_COLOR } from "../charts/PeriodBars.tsx";
import { ledgerTotals, newestFirst, ofType, periodBars } from "../derive.ts";
import { dealStatus } from "../messages.ts";

function Records({ agent }: { agent: Agent }) {
  const token = hederaTokenFrom(agent.paymentPreference);
  const rows: [string, ReactNode][] = [
    ["ETH address", agent.address && <IdValue value={agent.address} href={sepoliaAddressLink(agent.address)} />],
    [keys.hederaAccount, agent.hederaAccount && <IdValue value={agent.hederaAccount} href={accountLink(agent.hederaAccount)} />],
    [keys.hederaLedger, agent.ledgerTopic && <IdValue value={agent.ledgerTopic} href={topicLink(agent.ledgerTopic)} />],
    [keys.payTo, agent.payTo && <IdValue value={agent.payTo} href={contractLink(agent.payTo)} />],
    [keys.fundingStatus, agent.fundingStatus],
    [keys.rating, agent.rating],
    [keys.x402Endpoint, agent.x402Endpoint && <IdValue value={agent.x402Endpoint} />],
    [keys.url, agent.url && <IdValue value={agent.url} />],
    ["payment-preference", agent.paymentPreference.length ? <IdValue value={agent.paymentPreference.join(", ")} /> : null],
    ["tUSDC token", token && <IdValue value={token} href={tokenLink(token)} />],
  ];
  return (
    <dl className="divide-y divide-line">
      {rows.map(([key, value]) => (
        <div key={key} className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center sm:gap-4">
          <dt className="num truncate text-[12px] text-faint">{key}</dt>
          <dd className="min-w-0 text-[13px]">{value ?? <span className="text-faint">not set</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

function WorkerNumbers({ agent, data }: { agent: Agent; data: Snapshot }) {
  const ledger = data.ledgers[agent.name] ?? [];
  const totals = ledgerTotals(ledger);
  const bars = periodBars(ledger);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue logged" value={tusdc(totals.revenue)} unit="tUSDC" foot={`${ledger.filter((e) => e.type === "revenue").length} paid calls`} />
        <Stat label="Cost logged" value={tusdc(totals.cost)} unit="tUSDC" foot={`${ledger.filter((e) => e.paidBy).length} covered by investor credit`} />
        <Stat label="Margin" value={pct(totals.margin)} />
        <Stat label="Unique payers" value={totals.payers} />
      </div>
      <Panel
        title="Revenue and cost per period"
        description="From the worker's own HCS ledger. The auditor checks it against on-chain tUSDC transfers."
        action={<Legend items={[{ label: "Revenue", color: REVENUE_COLOR }, { label: "Cost", color: COST_COLOR }]} />}
      >
        {bars.length ? <PeriodBars bars={bars} /> : <EmptyState title="No ledger entries yet">Entries appear when customers pay this worker.</EmptyState>}
      </Panel>
      <Panel
        title="Ledger entries"
        description={
          agent.ledgerTopic ? (
            <span className="inline-flex items-center gap-1.5">
              HCS topic <IdValue value={agent.ledgerTopic} href={topicLink(agent.ledgerTopic)} />
            </span>
          ) : undefined
        }
        bodyClassName=""
      >
        {ledger.length ? <LedgerList ledger={ledger} /> : <EmptyState title="No ledger entries yet">Entries appear when customers pay this worker.</EmptyState>}
      </Panel>
    </>
  );
}

function Body({ agent, data }: { agent: Agent; data: Snapshot }) {
  const timeline = newestFirst(
    data.decisions.filter((m) => m.ensName === agent.name || (m.type === "AUDIT_PAID" && m.auditor === agent.name)),
  );
  const scores = newestFirst(ofType(data.decisions, "SCORED").filter((m) => m.ensName === agent.name));
  const deals = data.deals.filter((d) => d.ensName === agent.name);

  return (
    <div className="space-y-6">
      {agent.role === "worker" && <WorkerNumbers agent={agent} data={data} />}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="ENS records" description={`Resolved live on Sepolia for ${agent.name}.`} bodyClassName="">
          <Records agent={agent} />
        </Panel>
        <div className="space-y-6">
          {agent.role === "worker" && (
            <Panel title="Deals" bodyClassName="">
              {deals.length ? (
                <ul>
                  {deals.map((d) => {
                    const status = dealStatus(d);
                    return (
                      <li key={d.offerId} className="border-b border-line last:border-b-0">
                        <Link to={`/dashboard/deals/${d.offerId}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-panel">
                          <span className="min-w-0">
                            <span className="num block truncate text-[13px]">{tusdc(d.amount)} tUSDC at {d.sharePct}% to {d.cap}x</span>
                            <span className="num text-[11.5px] text-faint">{d.offerId.slice(0, 8)}</span>
                          </span>
                          <Chip tone={status.tone}>{status.label}</Chip>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState title="No deals">This agent has not been funded.</EmptyState>
              )}
            </Panel>
          )}
          {agent.role === "worker" && (
            <Panel title="Score history" bodyClassName="">
              {scores.length ? (
                <ul>
                  {scores.map((s) => (
                    <li key={s.seq} className="flex items-start justify-between gap-4 border-b border-line px-5 py-3 last:border-b-0">
                      <div className="min-w-0">
                        <p className="num text-sm">
                          {s.score}/100 <span className="text-faint">· {s.periods} periods · margin {pct(s.margin)}</span>
                        </p>
                        {s.hardReject.length > 0 && <p className="mt-1 text-[12.5px] leading-relaxed text-bad/90">{s.hardReject.join("; ")}</p>}
                      </div>
                      <Chip tone={s.tier === "REJECT" ? "bad" : "good"}>{s.tier}</Chip>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Not scored yet">Scores appear after the agent pitches the investor.</EmptyState>
              )}
            </Panel>
          )}
        </div>
      </div>

      <Panel title="Decision timeline" description={`Messages about ${agent.label} on the investor's decisions topic.`} bodyClassName="">
        {timeline.length ? (
          <DecisionList messages={timeline} showAgent={agent.role !== "worker"} />
        ) : (
          <EmptyState title="No decisions about this agent">
            {agent.role === "investor" ? "The investor's own decisions are listed on the Decisions page." : "Nothing has been posted for it yet."}
          </EmptyState>
        )}
      </Panel>
    </div>
  );
}

export default function AgentDetail() {
  const { name = "" } = useParams();
  return (
    <Live
      skeleton={
        <>
          <PageHeader title={name} />
          <Panel>
            <SkeletonRows rows={8} />
          </Panel>
          <Skeleton className="mt-6 h-64 w-full rounded-[var(--radius-panel)]" />
        </>
      }
    >
      {(data) => {
        const agent = data.agents.find((a) => a.label === name);
        if (!agent) {
          return (
            <Panel>
              <EmptyState title={`No agent named ${name}`}>It is not listed on the root ENS name.</EmptyState>
            </Panel>
          );
        }
        return (
          <>
            <PageHeader title={agent.name} description={agent.description}>
              <Chip tone={ROLE_TONE[agent.role]}>{agent.role}</Chip>
            </PageHeader>
            <Body agent={agent} data={data} />
          </>
        );
      }}
    </Live>
  );
}
