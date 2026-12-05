import { ChevronRight } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import SiteHeader from "../components/SiteHeader.tsx";
import LastUpdated from "./LastUpdated.tsx";
import { DASHBOARD_PAGES } from "./pages.ts";

function Tabs() {
  return (
    <div className="border-t border-line">
      <div className="mx-auto flex h-12 max-w-7xl items-center gap-4 px-5 sm:px-8">
        <nav className="no-scrollbar -mx-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1" aria-label="Dashboard">
          {DASHBOARD_PAGES.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={label}
              to={path ? `/dashboard/${path}` : "/dashboard"}
              end={!path}
              className={({ isActive }) =>
                `relative flex h-12 shrink-0 items-center gap-2 px-2.5 text-[13.5px] whitespace-nowrap transition-colors after:absolute after:inset-x-2 after:bottom-0 after:h-px after:transition-colors ${
                  isActive ? "text-fg after:bg-accent" : "text-muted after:bg-transparent hover:text-fg"
                }`
              }
            >
              <Icon className="size-4 shrink-0" strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden shrink-0 sm:block">
          <LastUpdated />
        </div>
      </div>
    </div>
  );
}

// Detail routes get a crumb back to their list: an agent label or the start of a deal's offer ID.
function Crumb() {
  const { pathname } = useLocation();
  const [, , section, id] = pathname.split("/");
  const page = DASHBOARD_PAGES.find((p) => p.path && p.path === section);
  if (!page || !id) return null;
  const detail = decodeURIComponent(id);
  return (
    <nav className="mb-4 flex min-w-0 items-center gap-2 text-[13px] text-muted" aria-label="Breadcrumb">
      <Link to={`/dashboard/${page.path}`} className="shrink-0 hover:text-fg">
        {page.label}
      </Link>
      <ChevronRight className="size-3.5 shrink-0 text-faint" strokeWidth={1.75} />
      <span className="num truncate text-fg">{page.path === "deals" ? detail.slice(0, 8) : detail}</span>
    </nav>
  );
}

export default function DashboardLayout() {
  return (
    <div className="min-h-dvh">
      <SiteHeader sub={<Tabs />} />
      <main className="mx-auto max-w-7xl px-5 pt-8 pb-20 sm:px-8 lg:pt-10">
        <div className="mb-5 sm:hidden">
          <LastUpdated />
        </div>
        <Crumb />
        <Outlet />
      </main>
    </div>
  );
}
