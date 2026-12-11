"use client";

import { LuDownload as Download } from "react-icons/lu";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AreaChart, BarChart } from "@/components/charts";
import { DemoDataNotice, PageHeader, SectionCard } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { buildCsvString } from "@/lib/csv";
import { services } from "@/services";
import type { PlatformReportSummary } from "@/types";

export default function AdminReportsPage() {
  const [report, setReport] = useState<PlatformReportSummary | null>(null);

  useEffect(() => {
    let active = true;
    services.admin.getReports().then((res) => {
      if (active) setReport(res);
    });
    return () => {
      active = false;
    };
  }, []);

  function exportReport() {
    if (!report) return;
    const csv = buildCsvString([
      ["Month", "Demo MRR (INR)"],
      ...report.mrrTrend.map((m) => [m.date, m.value]),
    ]);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "platform-report-demo.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Platform report exported (demo CSV)");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="Platform Reports"
        description="Cohort signups, revenue estimates and category adoption."
        actions={
          <Button variant="outline" onClick={exportReport} disabled={!report}>
            <Download /> Export CSV
          </Button>
        }
      />

      <DemoDataNotice />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Monthly Recurring Revenue (Demo INR)">
          <AreaChart
            data={(report?.mrrTrend ?? []).map((p) => ({ label: p.date, value: p.value }))}
            caption="Demo MRR trend"
            valueLabel="MRR (INR)"
          />
        </SectionCard>

        <SectionCard title="Cards by Profession Category">
          <BarChart horizontal data={report?.signupsByCategory ?? []} caption="Cards by category" />
        </SectionCard>
      </div>
    </div>
  );
}
