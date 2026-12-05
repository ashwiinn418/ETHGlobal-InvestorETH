import { ArrowRight } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import CopyButton from "../components/CopyButton.tsx";
import { SECTIONS, type SectionId } from "./nav.ts";

// One docs section. `hero` replaces the plain title with the page's large headline.
export function Section({ id, hero, children }: { id: SectionId; hero?: ReactNode; children: ReactNode }) {
  const section = SECTIONS.find((s) => s.id === id)!;
  return (
    <section id={id} data-doc-section className="scroll-mt-28 border-t border-line pt-14 pb-4 first:border-t-0 first:pt-0 lg:scroll-mt-24">
      <p className="num text-[11px] tracking-[0.2em] text-faint uppercase">{section.group}</p>
      {hero ? (
        <h1 className="display mt-5 text-[42px] sm:text-[56px] lg:text-[64px]">{hero}</h1>
      ) : (
        <h2 className="mt-4 text-[30px] leading-[1.08] font-medium tracking-[-0.035em] text-balance sm:text-[38px]">{section.title}</h2>
      )}
      <div className="mt-6 space-y-5 text-[15.5px] leading-[1.75] text-fg/80">{children}</div>
    </section>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-3 text-[17px] font-medium tracking-[-0.015em] text-fg">{children}</h3>;
}

export function C({ children }: { children: ReactNode }) {
  return <code className="num rounded-md border border-line bg-panel-strong px-1.5 py-px text-[0.84em] text-fg">{children}</code>;
}

// Code block with a caption bar and a copy button. Lines starting with # are comments.
export function CodeBlock({ caption, code, numbered = false }: { caption: string; code: string; numbered?: boolean }) {
  const lines = code.split("\n");
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-bg-raised">
      <div className="flex items-center justify-between gap-3 border-b border-line py-1 pr-1.5 pl-4">
        <span className="num truncate text-[11.5px] text-faint">{caption}</span>
        <CopyButton text={code} label={`Copy ${caption}`} />
      </div>
      <pre className="num overflow-x-auto px-4 py-4 text-[12.5px] leading-[1.75]">
        {lines.map((line, i) => (
          <span key={i} className="block whitespace-pre">
            {numbered && <span className="mr-4 inline-block w-4 text-right text-faint select-none">{i + 1}</span>}
            <span className={line.trimStart().startsWith("#") ? "text-faint" : "text-fg/90"}>{line || " "}</span>
          </span>
        ))}
      </pre>
    </div>
  );
}

export function Callout({ label, tone = "accent", children }: { label: string; tone?: "accent" | "warn"; children: ReactNode }) {
  const color = tone === "accent" ? "text-accent-ink border-accent/25" : "text-warn border-warn/25";
  return (
    <div className={`rounded-2xl border bg-panel px-5 py-4 ${color}`}>
      <p className="num text-[11px] tracking-[0.18em] uppercase">{label}</p>
      <div className="mt-2 text-[14.5px] leading-relaxed text-fg/85">{children}</div>
    </div>
  );
}

// A table that scrolls sideways inside its own frame on narrow screens.
export function Table({ head, rows, mono = [0] }: { head: string[]; rows: ReactNode[][]; mono?: number[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[540px] text-left text-[13.5px] leading-relaxed">
        <thead>
          <tr className="border-b border-line">
            {head.map((h) => (
              <th key={h} className="num px-4 py-3 text-[10.5px] font-normal tracking-[0.16em] whitespace-nowrap text-faint uppercase">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-line align-top last:border-b-0">
              {row.map((cell, c) => (
                <td key={c} className={`px-4 py-3 ${mono.includes(c) ? "num text-[12.5px] text-accent-ink" : "text-muted"} ${c === 0 ? "whitespace-nowrap" : ""}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Label on the left, explanation on the right, as in a definition list. `aside` adds a right-aligned value.
export function Rows({ items }: { items: { label: ReactNode; text: ReactNode; aside?: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <div key={i} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto]">
          <dt className="text-[14px] font-medium text-fg">{item.label}</dt>
          <dd className="text-[14px] text-muted">{item.text}</dd>
          {item.aside && <dd className="num text-[12.5px] whitespace-nowrap text-accent-ink sm:text-right">{item.aside}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function Cards({ items, highlight }: { items: { title: ReactNode; text: ReactNode }[]; highlight?: number }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, i) => (
        <div key={i} className={`rounded-2xl border p-4 ${i === highlight ? "border-accent/45 bg-accent-soft" : "border-line bg-panel"}`}>
          <p className={`text-[26px] leading-none font-light tracking-[-0.03em] ${i === highlight ? "text-accent-ink" : "text-fg"}`}>{item.title}</p>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">{item.text}</p>
        </div>
      ))}
    </div>
  );
}

// A left-to-right chain of boxes; the highlighted box carries the accent.
export function Flow({ items, highlight }: { items: { label: string; value: string }[]; highlight?: number }) {
  return (
    <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {items.map((item, i) => (
        <li key={item.label} className={`relative rounded-xl border px-3.5 py-3 ${i === highlight ? "border-accent/50 bg-accent-soft" : "border-line bg-panel"}`}>
          <p className={`num flex items-center justify-between gap-2 text-[10.5px] tracking-[0.14em] uppercase ${i === highlight ? "text-accent-ink" : "text-faint"}`}>
            {item.label}
            <span className="text-faint">{String(i + 1).padStart(2, "0")}</span>
          </p>
          <p className="num mt-1.5 text-[12.5px] leading-snug text-fg">{item.value}</p>
        </li>
      ))}
    </ol>
  );
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-[0.7em] size-1 shrink-0 rounded-full bg-accent" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-4">
          <span className="num mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-line-strong text-[11px] text-accent-ink">{i + 1}</span>
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ol>
  );
}

// Message types as chips joined by arrows, for state machines.
export function States({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
      {items.map((s, i) => (
        <Fragment key={`${i}-${s}`}>
          <span className="num rounded-lg border border-line bg-panel px-2 py-1 text-[11.5px] text-fg">{s}</span>
          {i < items.length - 1 && <ArrowRight className="size-3.5 shrink-0 text-faint" strokeWidth={1.5} />}
        </Fragment>
      ))}
    </div>
  );
}
