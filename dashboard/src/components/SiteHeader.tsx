import { Menu, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { hederaNetwork } from "../data/config.ts";
import ButtonLink from "./ButtonLink.tsx";
import Logo from "./Logo.tsx";

const NAV = [
  { label: "How it works", to: "/", end: true },
  { label: "Dashboard", to: "/dashboard", end: false },
  { label: "Docs", to: "/docs", end: false },
];

function NetworkChip() {
  return (
    <span className="num inline-flex h-9 items-center gap-2 rounded-full border border-line bg-panel px-3.5 text-[12px] whitespace-nowrap text-muted">
      <span className="relative grid size-1.5 place-items-center">
        <span className="absolute size-1.5 animate-[pulse-ring_2.4s_ease-out_infinite] rounded-full bg-good" />
        <span className="size-1.5 rounded-full bg-good" />
      </span>
      <span className="capitalize">Hedera {hederaNetwork}</span>
    </span>
  );
}

// The one header every page uses. `badge` sits next to the logo, `sub` is a second row (dashboard tabs, docs sections).
export default function SiteHeader({ badge, sub }: { badge?: ReactNode; sub?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const onDashboard = pathname.startsWith("/dashboard");

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Logo />
          {badge}
        </div>

        <nav className="hidden items-center gap-0.5 rounded-full border border-line bg-panel p-1 text-[13.5px] md:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 whitespace-nowrap transition-colors ${isActive ? "bg-panel-strong text-fg shadow-[inset_0_0_0_1px_var(--color-line-strong)]" : "text-muted hover:text-fg"}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-2.5">
          <span className="hidden lg:inline-flex">
            <NetworkChip />
          </span>
          {!onDashboard && (
            <span className="hidden sm:inline-flex">
              <ButtonLink to="/dashboard" size="sm">
                Open dashboard
              </ButtonLink>
            </span>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid size-9 place-items-center rounded-full border border-line text-muted transition-colors hover:text-fg md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-4" strokeWidth={1.75} /> : <Menu className="size-4" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-bg-raised/95 md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-4 sm:px-8" aria-label="Main">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `flex h-11 items-center rounded-xl px-3 text-[15px] ${isActive ? "bg-panel-strong text-fg" : "text-muted"}`}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-4">
              <NetworkChip />
              {!onDashboard && (
                <ButtonLink to="/dashboard" size="sm">
                  Dashboard
                </ButtonLink>
              )}
            </div>
          </nav>
        </div>
      )}

      {sub}
    </header>
  );
}
