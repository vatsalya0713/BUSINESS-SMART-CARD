import type { Metadata } from "next";

import { absoluteUrl, siteConfig } from "@/config/site";
import { FeatureGrid, FeaturesHero } from "@/features/marketing/features-showcase";
import { MARKETING_FEATURES } from "@/mocks/marketing";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Explore digital business cards, 16+ templates, smart QR, lead capture, analytics, team management and NFC cards.",
  alternates: {
    canonical: absoluteUrl("/features"),
  },
  openGraph: {
    title: "Features — Business Smart Card",
    description:
      "Explore digital business cards, 16+ templates, smart QR, lead capture, analytics, team management and NFC cards.",
    url: absoluteUrl("/features"),
    type: "website",
  },
};

export default async function FeaturesPage() {
  const serverServices = getServerServices();
  const [allTemplates, sampleCards] = await Promise.all([
    serverServices.templates.list(),
    serverServices.cards.listSamplePreviewCards(),
  ]);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${siteConfig.name} — Features`,
    description: metadata.description,
    url: absoluteUrl("/features"),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <FeaturesHero templates={allTemplates} sampleCards={sampleCards} />
      <FeatureGrid
        features={MARKETING_FEATURES}
        templates={allTemplates}
        sampleCards={sampleCards}
      />
    </>
  );
}
