import { BadgeCheck, Handshake, LayoutGrid, ListTree, type LucideIcon, Star, Users } from "lucide-react";

export type DashboardPage = { label: string; path: string; icon: LucideIcon };

export const DASHBOARD_PAGES: DashboardPage[] = [
  { label: "Overview", path: "", icon: LayoutGrid },
  { label: "Agents", path: "agents", icon: Users },
  { label: "Deals", path: "deals", icon: Handshake },
  { label: "Decisions", path: "decisions", icon: ListTree },
  { label: "Ratings", path: "ratings", icon: Star },
  { label: "Approvals", path: "approvals", icon: BadgeCheck },
];
