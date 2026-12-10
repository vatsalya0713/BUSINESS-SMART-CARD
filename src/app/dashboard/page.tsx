import type { Metadata } from "next";

import { rangeFromPreset } from "@/lib/date-range";
import { DashboardOverviewClient } from "@/features/dashboard/overview-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function DashboardOverviewPage() {
  const serverServices = getServerServices();
  const user = await serverServices.session.getCurrentUser();
  const [cards, report, leads, activity] = await Promise.all([
    user ? serverServices.cards.list({ scope: "all_accessible" }) : Promise.resolve([]),
    serverServices.analytics.getReport(rangeFromPreset("30d")),
    serverServices.leads.list(),
    serverServices.analytics.getRecentActivity(),
  ]);

  return (
    <DashboardOverviewClient
      user={user}
      cards={cards}
      report={report}
      recentLeads={leads}
      activity={activity}
    />
  );
}
