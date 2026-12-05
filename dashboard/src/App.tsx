import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import Docs from "./Docs.tsx";
import Landing from "./landing/Landing.tsx";

const DashboardApp = lazy(() => import("./dashboard/DashboardApp.tsx"));

export default function App() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route
        path="dashboard/*"
        element={
          <Suspense fallback={<div className="min-h-dvh" />}>
            <DashboardApp />
          </Suspense>
        }
      />
      <Route
        path="docs"
        element={
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            <Docs />
          </div>
        }
      />
    </Routes>
  );
}
