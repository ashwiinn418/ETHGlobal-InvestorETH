import { ExternalLink } from "lucide-react";

export type ExplorerLink = { label: string; href: string };

// Small "Tx", "Message", "Contract" links that open HashScan in a new tab.
export default function ExplorerLinks({ links, className = "" }: { links: ExplorerLink[]; className?: string }) {
  return (
    <span className={`flex flex-wrap gap-x-3 gap-y-1 ${className}`}>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="num inline-flex items-center gap-1 text-[11.5px] whitespace-nowrap text-faint hover:text-accent-ink"
        >
          {link.label}
          <ExternalLink className="size-3" strokeWidth={1.75} />
        </a>
      ))}
    </span>
  );
}
