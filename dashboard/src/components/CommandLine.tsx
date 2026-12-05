import { Check, Copy } from "lucide-react";
import { useState } from "react";

// A shell command with a copy button; scrolls sideways inside itself instead of widening the page.
export default function CommandLine({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-bg/60 py-1.5 pr-1.5 pl-3.5">
      <code className="num min-w-0 flex-1 overflow-x-auto py-1 text-[12.5px] whitespace-nowrap text-fg/90">
        <span className="text-faint select-none">$ </span>
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-faint transition-colors hover:bg-panel-strong hover:text-fg"
        aria-label={copied ? "Copied" : "Copy command"}
      >
        {copied ? <Check className="size-4 text-good" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
      </button>
    </div>
  );
}
