import { ArrowUp, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import SiteFooter from "./components/SiteFooter.tsx";
import SiteHeader from "./components/SiteHeader.tsx";
import { AuditSection, Identities, Ledgers, Workers } from "./docs/content/Agents.tsx";
import { Decision, Guardrails, Monitor, Negotiation, RevenueSplit, Scoring } from "./docs/content/Deals.tsx";
import { Architecture, Overview, Quickstart } from "./docs/content/GettingStarted.tsx";
import { Api, Configuration, DashboardRef, Errors, Messages, Scripts } from "./docs/content/Reference.tsx";
import { GROUPS, SECTIONS, type SectionId } from "./docs/nav.ts";

// Pixels below the sticky header at which a section counts as the one being read.
const SPY_OFFSET = 140;

function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>(SECTIONS[0].id);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const sections = document.querySelectorAll<HTMLElement>("[data-doc-section]");
      let current: SectionId = SECTIONS[0].id;
      for (const el of sections) if (el.getBoundingClientRect().top <= SPY_OFFSET) current = el.id as SectionId;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActive(atBottom ? SECTIONS.at(-1)!.id : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return active;
}

function Sidebar({ active }: { active: SectionId }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();
  const matches = SECTIONS.filter((s) => s.title.toLowerCase().includes(q) || s.group.toLowerCase().includes(q));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <nav aria-label="Docs sections">
      <label className="flex h-10 items-center gap-2.5 rounded-xl border border-line-strong bg-panel px-3 focus-within:border-accent">
        <kbd className="num text-[12px] text-faint">/</kbd>
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter sections"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-fg outline-none placeholder:text-faint"
          aria-label="Filter sections"
        />
      </label>
      {GROUPS.map((group) => {
        const items = matches.filter((s) => s.group === group);
        if (!items.length) return null;
        return (
          <div key={group} className="mt-7">
            <p className="num mb-2 px-3 text-[10.5px] tracking-[0.2em] text-faint uppercase">{group}</p>
            <ul className="space-y-0.5">
              {items.map((s) => {
                const on = s.id === active;
                return (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      aria-current={on ? "location" : undefined}
                      className={`flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition-colors ${on ? "bg-panel-strong text-fg" : "text-muted hover:text-fg"}`}
                    >
                      <span className={`size-1.5 shrink-0 rounded-[2px] transition-colors ${on ? "bg-accent shadow-[0_0_8px_var(--color-accent)]" : "bg-transparent"}`} />
                      {s.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {!matches.length && <p className="mt-6 px-3 text-[13px] text-faint">No sections match.</p>}
    </nav>
  );
}

function MobileSections({ active }: { active: SectionId }) {
  const [open, setOpen] = useState(false);
  const current = SECTIONS.find((s) => s.id === active)!;
  return (
    <div className="border-t border-line lg:hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex h-11 w-full items-center justify-between gap-3 text-left" aria-expanded={open}>
          <span className="min-w-0 truncate text-[13.5px]">
            <span className="num mr-2 text-[10.5px] tracking-[0.16em] text-faint uppercase">{current.group}</span>
            {current.title}
          </span>
          <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} strokeWidth={1.75} />
        </button>
        {open && (
          <ul className="max-h-[60dvh] overflow-y-auto pb-4">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} onClick={() => setOpen(false)} className={`flex h-10 items-center rounded-lg px-3 text-[14px] ${s.id === active ? "bg-panel-strong text-fg" : "text-muted"}`}>
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Docs() {
  const active = useActiveSection();

  // React Router does not scroll to a hash on first load; do it once the sections exist.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="min-h-dvh" data-docs>
      <SiteHeader badge={<span className="num hidden rounded-full border border-line px-2.5 py-1 text-[11px] text-faint sm:inline-flex">docs</span>} sub={<MobileSections active={active} />} />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[232px_minmax(0,1fr)] xl:gap-20">
        <aside className="hidden lg:block">
          <div className="no-scrollbar sticky top-16 max-h-[calc(100dvh-64px)] overflow-y-auto py-10">
            <Sidebar active={active} />
          </div>
        </aside>
        <main className="min-w-0 max-w-[780px] pt-10 pb-24 lg:pt-14">
          <Overview />
          <Quickstart />
          <Architecture />
          <Workers />
          <Ledgers />
          <Identities />
          <AuditSection />
          <Scoring />
          <Decision />
          <Negotiation />
          <RevenueSplit />
          <Monitor />
          <Guardrails />
          <DashboardRef />
          <Messages />
          <Api />
          <Scripts />
          <Configuration />
          <Errors />
          <a href="#overview" className="mt-12 flex items-center justify-between gap-4 rounded-2xl border border-line bg-panel px-5 py-4 transition-colors hover:border-line-strong">
            <span>
              <span className="num block text-[10.5px] tracking-[0.18em] text-faint uppercase">Back to</span>
              <span className="mt-1 block text-[17px] font-medium">Overview</span>
            </span>
            <ArrowUp className="size-4 text-accent" strokeWidth={2} />
          </a>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
