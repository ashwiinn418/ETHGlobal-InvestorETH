import { NavLink } from "react-router";
import ButtonLink from "../components/ButtonLink.tsx";
import Logo from "../components/Logo.tsx";
import Hero from "./Hero.tsx";

const NAV = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Docs", to: "/docs" },
];

export default function Landing() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-transparent bg-bg/60 backdrop-blur-xl">
        <div className="mx-auto grid h-[72px] max-w-7xl grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
          <Logo />
          <nav
            className="hidden items-center gap-1 rounded-full border border-line bg-panel p-1 text-sm backdrop-blur-md md:flex"
            aria-label="Main"
          >
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="rounded-full px-4 py-1.5 text-muted transition-colors hover:bg-panel-strong hover:text-fg"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center justify-end">
            <ButtonLink to="/dashboard" size="sm">
              <span className="hidden sm:inline">Open dashboard</span>
              <span className="sm:hidden">Dashboard</span>
            </ButtonLink>
          </div>
        </div>
      </header>
      <main>
        <Hero />
      </main>
    </div>
  );
}
