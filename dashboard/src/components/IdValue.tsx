import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";

const TAIL = 6;

// Long IDs shrink from the middle so both ends stay readable, with copy and an optional explorer link.
export default function IdValue({ value, href, className = "" }: { value: string; href?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const head = value.length > TAIL * 2 ? value.slice(0, -TAIL) : value;
  const tail = value.length > TAIL * 2 ? value.slice(-TAIL) : "";

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <span className={`num inline-flex max-w-full min-w-0 items-center gap-1 text-[12.5px] ${className}`} title={value}>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className="flex min-w-0 text-fg/90 hover:text-accent-ink">
          <span className="truncate">{head}</span>
          <span className="shrink-0">{tail}</span>
        </a>
      ) : (
        <span className="flex min-w-0">
          <span className="truncate">{head}</span>
          <span className="shrink-0">{tail}</span>
        </span>
      )}
      <button
        type="button"
        onClick={copy}
        className="grid size-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-panel-strong hover:text-fg"
        aria-label={copied ? "Copied" : `Copy ${value}`}
      >
        {copied ? <Check className="size-3.5 text-good" strokeWidth={2} /> : <Copy className="size-3.5" strokeWidth={1.75} />}
      </button>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="grid size-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-panel-strong hover:text-fg"
          aria-label="Open in explorer"
        >
          <ExternalLink className="size-3.5" strokeWidth={1.75} />
        </a>
      )}
    </span>
  );
}
