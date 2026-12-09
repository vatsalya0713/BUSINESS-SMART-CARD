import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  IdCard,
  Inbox,
  LayoutTemplate,
  Nfc,
  QrCode,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MARKETING_FEATURES } from "@/mocks/marketing";

export const metadata: Metadata = {
  title: "Features",
  description: "Explore digital business cards, 16+ templates, smart QR, lead capture, analytics, team management and NFC cards.",
};

const ICON_MAP = {
  "id-card": IdCard,
  "layout-template": LayoutTemplate,
  "qr-code": QrCode,
  "share-2": Share2,
  briefcase: Briefcase,
  inbox: Inbox,
  "bar-chart-3": BarChart3,
  users: Users,
  nfc: Nfc,
  sparkles: Sparkles,
};

export default function FeaturesPage() {
  return (
    <div className="container-page py-12 sm:py-16">
      <PageHeader
        eyebrow="Platform Capabilities"
        title="Built for every step of modern networking"
        description="From individual consultants to 500-person enterprises, Business Smart Card connects your physical and digital touchpoints."
        actions={
          <Button asChild>
            <Link href="/signup">
              Create Your Free Card <ArrowRight />
            </Link>
          </Button>
        }
      />

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {MARKETING_FEATURES.map((f) => {
          const Icon = ICON_MAP[f.iconName];
          return (
            <section
              key={f.id}
              id={f.id}
              className="flex flex-col justify-between rounded-2xl border bg-card p-6 shadow-xs scroll-mt-24"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  {f.badge && <Badge variant="violet">{f.badge}</Badge>}
                </div>
                <h2 className="type-h3 mt-4">{f.title}</h2>
                <p className="type-body-sm mt-2 text-muted-foreground">{f.description}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {f.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0 text-primary" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
