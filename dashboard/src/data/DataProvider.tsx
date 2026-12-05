import { type ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { type Snapshot, loadSnapshot } from "./snapshot.ts";

export const POLL_MS = 10_000;

type State = { data: Snapshot | null; error: Error | null; updatedAt: number | null; refreshing: boolean };

const DataContext = createContext<(State & { refresh: () => void }) | null>(null);

// Polls ENS and the mirror node every 10 s while the tab is visible. A failed poll keeps the last good snapshot.
export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ data: null, error: null, updatedAt: null, refreshing: true });
  const running = useRef(false);

  const poll = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setState((s) => ({ ...s, refreshing: true }));
    try {
      const data = await loadSnapshot();
      setState({ data, error: null, updatedAt: Date.now(), refreshing: false });
    } catch (e) {
      setState((s) => ({ ...s, error: e instanceof Error ? e : new Error(String(e)), refreshing: false }));
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    void poll();
    const timer = setInterval(() => {
      if (!document.hidden) void poll();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) void poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll]);

  return <DataContext value={{ ...state, refresh: () => void poll() }}>{children}</DataContext>;
}

export function useData() {
  const value = useContext(DataContext);
  if (!value) throw new Error("useData must be used inside DataProvider");
  return value;
}
