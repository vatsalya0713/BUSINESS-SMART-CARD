import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { TemplateMarketplace } from "@/features/templates/components/template-marketplace";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Templates",
  description: "Browse 16 distinct digital business card templates across Minimal, Luxury, Corporate, Healthcare, Real Estate and more.",
};

export default async function PublicTemplatesPage() {
  const serverServices = getServerServices();
  const [templates, categories, sampleCards] = await Promise.all([
    serverServices.templates.list(),
    serverServices.templates.getCategories(),
    serverServices.cards.listSamplePreviewCards(),
  ]);

  return (
    <div className="container-page py-12 sm:py-16">
      <PageHeader
        eyebrow="Template Marketplace"
        title="16 crafted templates for every profession"
        description="Preview any design on mobile or desktop, then launch the guided card builder with one click."
        actions={
          <Button asChild>
            <Link href="/dashboard/cards/create">Create Custom Card</Link>
          </Button>
        }
      />
      <div className="mt-8">
        <TemplateMarketplace
          context="public"
          initialTemplates={templates}
          initialCategories={categories}
          initialSampleCards={sampleCards}
        />
      </div>
    </div>
  );
}
