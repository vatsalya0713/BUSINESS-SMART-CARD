import type { Metadata } from "next";

import { rangeFromPreset } from "@/lib/date-range";
import { AnalyticsClient } from "@/features/analytics/analytics-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Analytics",
};

export default async function AnalyticsPage() {
  const report = await getServerServices().analytics.getReport(rangeFromPreset("30d"));
  return <AnalyticsClient initialReport={report} />;
}
