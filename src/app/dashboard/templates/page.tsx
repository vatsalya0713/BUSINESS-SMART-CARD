import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/states";
import { TemplateMarketplace } from "@/features/templates/components/template-marketplace";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Templates",
};

export default async function DashboardTemplatesPage() {
  const serverServices = getServerServices();
  const [templates, categories, sampleCards] = await Promise.all([
    serverServices.templates.list(),
    serverServices.templates.getCategories(),
    serverServices.cards.listSamplePreviewCards(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Marketplace"
        title="Template Marketplace"
        description="Choose from 16 distinct designs across 13 business categories. Switch templates anytime without losing your card data."
      />
      <TemplateMarketplace
        context="dashboard"
        initialTemplates={templates}
        initialCategories={categories}
        initialSampleCards={sampleCards}
      />
    </div>
  );
}
