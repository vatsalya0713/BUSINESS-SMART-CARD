import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/states";
import { FaqClient } from "@/features/marketing/faq-client";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about Business Smart Card, templates, QR codes, NFC hardware and pricing.",
};

export default function FaqPage() {
  return (
    <div className="container-page mx-auto max-w-4xl py-12 sm:py-16 space-y-8">
      <PageHeader
        eyebrow="Help Centre"
        title="Frequently Asked Questions"
        description="Everything you need to know about creating cards, sharing QR/NFC links and managing teams."
      />
      <FaqClient />
    </div>
  );
}
