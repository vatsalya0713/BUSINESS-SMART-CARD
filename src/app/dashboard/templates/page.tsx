import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/states";
import { TemplateMarketplace } from "@/features/templates/components/template-marketplace";

export const metadata: Metadata = {
  title: "Templates",
};

export default function DashboardTemplatesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Marketplace"
        title="Template Marketplace"
        description="Choose from 16 distinct designs across 13 business categories. Switch templates anytime without losing your card data."
      />
      <TemplateMarketplace context="dashboard" />
    </div>
  );
}
