import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import type { ReactNode } from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block animate-pulse rounded-lg bg-panel-strong ${className}`} />;
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-5 w-24 shrink-0" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="hidden h-4 w-16 sm:block" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="grid size-10 place-items-center rounded-xl border border-line bg-panel text-faint">
        <Inbox className="size-[18px]" strokeWidth={1.75} />
      </span>
      <p className="mt-3 text-sm font-medium">{title}</p>
      {children && <div className="mt-1 max-w-sm text-[13px] text-muted">{children}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center" role="alert">
      <span className="grid size-10 place-items-center rounded-xl border border-bad/25 bg-bad-soft text-bad">
        <AlertTriangle className="size-[18px]" strokeWidth={1.75} />
      </span>
      <p className="mt-3 text-sm font-medium">Could not load live data</p>
      <p className="num mt-1 max-w-md text-xs break-words text-muted">{error.message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-line-strong px-4 text-sm text-fg hover:bg-panel-strong"
        >
          <RotateCw className="size-3.5" strokeWidth={2} />
          Retry
        </button>
      )}
    </div>
  );
}
