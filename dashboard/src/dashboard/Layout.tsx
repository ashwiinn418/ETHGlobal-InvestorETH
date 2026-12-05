import { BookOpen, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import Logo from "../components/Logo.tsx";
import LastUpdated from "./LastUpdated.tsx";
import { DASHBOARD_PAGES } from "./pages.ts";

function NavItems({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Dashboard">
      {DASHBOARD_PAGES.map(({ label, path, icon: Icon }) => (
        <NavLink
          key={label}
          to={path ? `/dashboard/${path}` : "/dashboard"}
          end={!path}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `group flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
              isActive
                ? "glass text-fg shadow-[inset_2px_0_0_var(--color-accent)]"
                : "border border-transparent text-muted hover:bg-panel hover:text-fg"
            } ${collapsed ? "justify-center px-0" : ""}`
          }
        >
          <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
          {!collapsed && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

function DocsLink({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      to="/docs"
      title={collapsed ? "Docs" : undefined}
      className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm text-muted transition-colors hover:bg-panel hover:text-fg ${collapsed ? "justify-center px-0" : ""}`}
    >
      <BookOpen className="size-[18px] shrink-0" strokeWidth={1.75} />
      {!collapsed && <span>Docs</span>}
    </Link>
  );
}

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  const current = DASHBOARD_PAGES.find((p) => (p.path ? pathname.startsWith(`/dashboard/${p.path}`) : pathname === "/dashboard"));
  // Detail routes add a third crumb: an agent label or the start of a deal's offer ID.
  const segment = current?.path ? decodeURIComponent(pathname.split("/")[3] ?? "") : "";
  const detail = current?.path === "deals" ? segment.slice(0, 8) : segment;

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh lg:flex">
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-bg-raised/60 p-4 backdrop-blur-xl transition-[width] duration-300 lg:flex ${
          collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        <div className={`mb-8 flex items-center ${collapsed ? "justify-center" : "justify-between gap-2"}`}>
          <Logo compact={collapsed} />
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="grid size-8 place-items-center rounded-lg border border-line text-muted hover:text-fg"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
        <p className={`mb-2 px-3 text-xs text-faint ${collapsed ? "sr-only" : ""}`}>Investor</p>
        <NavItems collapsed={collapsed} />
        <div className="mt-auto flex flex-col gap-1 border-t border-line pt-4">
          <DocsLink collapsed={collapsed} />
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-10 items-center justify-center rounded-xl text-muted hover:bg-panel hover:text-fg"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="size-[18px]" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur-xl lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="grid size-9 place-items-center rounded-lg border border-line text-muted"
          aria-label="Open menu"
        >
          <Menu className="size-4" strokeWidth={1.75} />
        </button>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-bg-raised p-4">
            <div className="mb-8 flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="grid size-8 place-items-center rounded-lg border border-line text-muted"
                aria-label="Close menu"
              >
                <X className="size-4" strokeWidth={1.75} />
              </button>
            </div>
            <NavItems collapsed={false} onNavigate={() => setDrawerOpen(false)} />
            <div className="mt-auto border-t border-line pt-4">
              <DocsLink collapsed={false} />
            </div>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 pb-16 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 lg:min-h-20">
            <nav className="flex min-w-0 items-center gap-2 text-sm text-muted" aria-label="Breadcrumb">
              <Link to="/dashboard" className="shrink-0 hover:text-fg">
                Dashboard
              </Link>
              {current?.path && (
                <>
                  <ChevronRight className="size-3.5 shrink-0 text-faint" strokeWidth={1.75} />
                  {detail ? (
                    <Link to={`/dashboard/${current.path}`} className="shrink-0 hover:text-fg">
                      {current.label}
                    </Link>
                  ) : (
                    <span className="truncate text-fg">{current.label}</span>
                  )}
                </>
              )}
              {detail && (
                <>
                  <ChevronRight className="size-3.5 shrink-0 text-faint" strokeWidth={1.75} />
                  <span className="num truncate text-fg">{detail}</span>
                </>
              )}
            </nav>
            <LastUpdated />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
