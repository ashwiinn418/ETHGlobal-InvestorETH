import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router";
import Preloader from "./components/Preloader.tsx";
import Landing from "./landing/Landing.tsx";

const DashboardApp = lazy(() => import("./dashboard/DashboardApp.tsx"));
const Docs = lazy(() => import("./Docs.tsx"));

export default function App() {
  return (
    <>
      <Preloader />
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
            <Suspense fallback={<div className="min-h-dvh" />}>
              <Docs />
            </Suspense>
          }
        />
      </Routes>
    </>
  );
}
