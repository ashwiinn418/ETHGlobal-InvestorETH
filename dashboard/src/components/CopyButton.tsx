import { Check, Copy } from "lucide-react";
import { useState } from "react";

export default function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-faint transition-colors hover:bg-panel-strong hover:text-fg"
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <Check className="size-4 text-good" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
    </button>
  );
}
