import type { ReactNode } from "react";
import Panel from "../components/Panel.tsx";
import { ErrorState } from "../components/States.tsx";
import { useData } from "../data/DataProvider.tsx";
import type { Snapshot } from "../data/snapshot.ts";

export function PageHeader({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-[-0.03em] sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {children}
    </header>
  );
}

// Shows the skeleton until the first snapshot arrives, an error if it never does, then the page.
export function Live({ skeleton, children }: { skeleton: ReactNode; children: (data: Snapshot) => ReactNode }) {
  const { data, error, refresh } = useData();
  if (data) return children(data);
  if (error) {
    return (
      <Panel>
        <ErrorState error={error} onRetry={refresh} />
      </Panel>
    );
  }
  return skeleton;
}
