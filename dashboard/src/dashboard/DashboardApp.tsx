import { Route, Routes } from "react-router";
import { DataProvider } from "../data/DataProvider.tsx";
import DashboardLayout from "./Layout.tsx";
import AgentDetail from "./pages/AgentDetail.tsx";
import Agents from "./pages/Agents.tsx";
import Approvals from "./pages/Approvals.tsx";
import DealDetail from "./pages/DealDetail.tsx";
import Deals from "./pages/Deals.tsx";
import Decisions from "./pages/Decisions.tsx";
import Overview from "./pages/Overview.tsx";
import Ratings from "./pages/Ratings.tsx";

// Loaded only under /dashboard, so viem and the data layer stay off the landing page.
export default function DashboardApp() {
  return (
    <DataProvider>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<Overview />} />
          <Route path="agents" element={<Agents />} />
          <Route path="agents/:name" element={<AgentDetail />} />
          <Route path="deals" element={<Deals />} />
          <Route path="deals/:id" element={<DealDetail />} />
          <Route path="decisions" element={<Decisions />} />
          <Route path="ratings" element={<Ratings />} />
          <Route path="approvals" element={<Approvals />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}
