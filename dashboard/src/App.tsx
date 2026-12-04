import { useEffect, useState } from "react";
import Docs from "./Docs.tsx";

function useHash() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-8 flex items-baseline justify-between">
        <a href="#" className="text-xl font-semibold">
          Agent Investor
        </a>
        <nav className="flex gap-4 text-sm">
          <a href="#">Dashboard</a>
          <a href="#docs">Docs</a>
        </nav>
      </header>
      <main>{hash === "#docs" ? <Docs /> : null}</main>
    </div>
  );
}
