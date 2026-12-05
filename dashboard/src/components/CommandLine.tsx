import CopyButton from "./CopyButton.tsx";

// A shell command with a copy button; scrolls sideways inside itself instead of widening the page.
export default function CommandLine({ command }: { command: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-bg/60 py-1.5 pr-1.5 pl-3.5">
      <code className="num min-w-0 flex-1 overflow-x-auto py-1 text-[12.5px] whitespace-nowrap text-fg/90">
        <span className="text-faint select-none">$ </span>
        {command}
      </code>
      <CopyButton text={command} label="Copy command" />
    </div>
  );
}
