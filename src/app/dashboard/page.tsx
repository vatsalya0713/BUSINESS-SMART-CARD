import type { Metadata } from "next";

import { rangeFromPreset } from "@/lib/date-range";
import { DashboardOverviewClient } from "@/features/dashboard/overview-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function DashboardOverviewPage() {
  const user = await services.session.getCurrentUser();
  const [cards, report, leads, activity] = await Promise.all([
    services.cards.list({ ownerId: user.id }),
    services.analytics.getReport(rangeFromPreset("30d")),
    services.leads.list(),
    services.analytics.getRecentActivity(),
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
