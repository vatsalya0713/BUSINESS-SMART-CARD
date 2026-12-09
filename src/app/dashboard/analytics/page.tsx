import type { Metadata } from "next";

import { rangeFromPreset } from "@/lib/date-range";
import { AnalyticsClient } from "@/features/analytics/analytics-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Analytics",
};

export default async function AnalyticsPage() {
  const report = await services.analytics.getReport(rangeFromPreset("30d"));
  return <AnalyticsClient initialReport={report} />;
}
