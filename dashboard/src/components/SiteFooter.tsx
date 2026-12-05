import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import Logo from "./Logo.tsx";

const REPO = "https://github.com/ashwiinn418/ETHGlobal-InvestorETH";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="text-[13px] text-faint">Hedera testnet demo with test tokens. Not production financing.</p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] text-muted" aria-label="Footer">
          <Link to="/dashboard" className="hover:text-fg">
            Dashboard
          </Link>
          <Link to="/docs" className="hover:text-fg">
            Docs
          </Link>
          <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-fg">
            Source
            <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
          </a>
        </nav>
      </div>
    </footer>
  );
}
