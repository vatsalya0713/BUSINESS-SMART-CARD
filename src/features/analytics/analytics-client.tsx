"use client";

import { LuDownload as Download, LuEye as Eye, LuInbox as Inbox, LuMail as Mail, LuPhone as Phone, LuQrCode as QrCode, LuUsers as Users } from "react-icons/lu";
import { useEffect, useState } from "react";

import { AreaChart, BarChart, DonutChart } from "@/components/charts";
import { DateRangeSelector, rangeFromPreset } from "@/components/shared/date-range-selector";
import { WhatsAppIcon } from "@/components/shared/social-icon";
import { StatCard } from "@/components/shared/stat-card";
import { DemoDataNotice, PageHeader, SectionCard } from "@/components/shared/states";
import { services } from "@/services";
import type { AnalyticsReport, DateRange } from "@/types";

const METRIC_ICONS = {
  views: Eye,
  uniqueVisitors: Users,
  qrScans: QrCode,
  whatsappClicks: WhatsAppIcon,
  callClicks: Phone,
  emailClicks: Mail,
  contactDownloads: Download,
  leadSubmissions: Inbox,
} as const;

export function AnalyticsClient({ initialReport }: { initialReport: AnalyticsReport }) {
  const [range, setRange] = useState<DateRange>(initialReport.range);
  const [report, setReport] = useState<AnalyticsReport>(initialReport);

  useEffect(() => {
    let active = true;
    services.analytics.getReport(range).then((next) => {
      if (active) setReport(next);
    });
    return () => {
      active = false;
    };
  }, [range]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Performance"
        title="Analytics"
        description="Track views, QR scans, contact saves and messaging taps across your cards."
        actions={<DateRangeSelector value={range} onChange={setRange} />}
      />

      <DemoDataNotice>
        Demo analytics ({range.from} to {range.to}). Live event collection will be connected in Phase 2.
      </DemoDataNotice>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {report.metrics.map((m, idx) => (
          <StatCard
            key={m.key}
            label={m.label}
            value={m.value}
            change={m.change}
            icon={METRIC_ICONS[m.key]}
            index={idx}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Daily Views & Unique Visitors" description="Activity trend over selected period">
          <AreaChart
            data={report.daily.map((d) => ({ label: d.date, value: d.value, secondary: d.secondary }))}
            caption="Daily views chart"
            valueLabel="Views"
            secondaryLabel="Unique"
          />
        </SectionCard>

        <SectionCard title="Monthly Views" description="12-month profile impressions">
          <BarChart
            data={report.monthly.map((m) => ({ label: m.date, value: m.value }))}
            caption="Monthly views bar chart"
          />
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Traffic Sources" description="How visitors discover your card">
          <DonutChart
            data={report.trafficSources.map((t) => ({ label: t.label, value: t.value }))}
            caption="Traffic sources breakdown"
          />
        </SectionCard>

        <SectionCard title="Device Categories" description="Mobile-first visitor split">
          <BarChart
            horizontal
            data={report.devices.map((d) => ({ label: d.label, value: d.value }))}
            caption="Device category breakdown"
          />
        </SectionCard>
      </div>

      <SectionCard title="Top Performing Cards" description="Ranked by total views and click-through rate">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Card</th>
                <th className="py-2.5 pr-4 font-medium">Views</th>
                <th className="py-2.5 pr-4 font-medium">Leads</th>
                <th className="py-2.5 font-medium">Action CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {report.topCards.map((c) => (
                <tr key={c.cardId}>
                  <td className="py-3 pr-4 font-medium">{c.name}</td>
                  <td className="py-3 pr-4 tabular-nums">{c.views.toLocaleString("en-IN")}</td>
                  <td className="py-3 pr-4 tabular-nums">{c.leads}</td>
                  <td className="py-3 font-medium text-success tabular-nums">{c.ctr}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export { rangeFromPreset };
