"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";

import { AreaChart, BarChart } from "@/components/charts";
import { DemoDataNotice, PageHeader, SectionCard } from "@/components/shared/states";
import { Button } from "@/components/ui/button";

const MRR_TREND = [
  { label: "Jul", value: 820000 },
  { label: "Aug", value: 940000 },
  { label: "Sep", value: 1080000 },
  { label: "Oct", value: 1210000 },
  { label: "Nov", value: 1340000 },
  { label: "Dec", value: 1486000 },
];

const SIGNUPS_BY_CATEGORY = [
  { label: "Consulting", value: 3420 },
  { label: "Real Estate", value: 2890 },
  { label: "Healthcare", value: 2410 },
  { label: "Freelancers", value: 2180 },
  { label: "Corporate", value: 1940 },
];

export default function AdminReportsPage() {
  function exportReport() {
    const csv = [
      ["Month", "Demo MRR (INR)"],
      ...MRR_TREND.map((m) => [m.label, m.value]),
    ]
      .map((r) => r.join(","))
      .join("\n");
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
          <Button variant="outline" onClick={exportReport}>
            <Download /> Export CSV
          </Button>
        }
      />

      <DemoDataNotice />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Monthly Recurring Revenue (Demo INR)">
          <AreaChart data={MRR_TREND} caption="Demo MRR trend" valueLabel="MRR (INR)" />
        </SectionCard>

        <SectionCard title="Cards by Profession Category">
          <BarChart horizontal data={SIGNUPS_BY_CATEGORY} caption="Cards by category" />
        </SectionCard>
      </div>
    </div>
  );
}
