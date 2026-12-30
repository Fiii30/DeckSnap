import type { Metadata } from "next";
import DashboardPage from "@/components/Dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function HomePage() {
  return <DashboardPage />;
}