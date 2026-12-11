import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LuArrowLeft as ArrowLeft, LuCheck as Check } from "react-icons/lu";

import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { categoryLabel } from "@/config/template-categories";
import { TemplateDetailPreview } from "@/features/templates/components/template-detail-preview";
import { TEMPLATE_FONTS } from "@/lib/fonts";
import { getServerServices } from "@/services/server";
import type { CardPublicView } from "@/types";

export async function generateStaticParams() {
  const templates = await getServerServices().templates.list();
  return templates.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tpl = await getServerServices().templates.getBySlug(slug);
  if (!tpl) return { title: "Template Not Found" };
  return {
    title: `${tpl.name} Template`,
    description: tpl.preview.description,
  };
}

export default async function TemplateDetailPage({ params }: PageProps<"/templates/[slug]">) {
  const { slug } = await params;
  const serverServices = getServerServices();
  const tpl = await serverServices.templates.getBySlug(slug);
  if (!tpl) notFound();

  const samples = await serverServices.cards.listSamplePreviewCards();
  const sampleBase = samples.find((c) => c.id === tpl.preview.sampleCardId) ?? samples[0];
  const fallbackPreviewCard: CardPublicView = {
    id: `preview-${tpl.id}`,
    slug: "",
    name: `${tpl.name} Preview`,
    templateId: tpl.id,
    templateVersion: tpl.version,
    visibility: "public",
    accountType: "individual",
    profile: {
      fullName: "Aarav Mehta",
      designation: "Founder & Product Strategist",
      bio: "Helping modern Indian businesses build memorable digital identities with verified contacts and smart lead capture.",
    },
    business: {
      companyName: "Studio Meridian",
      category: tpl.recommendedFor[0] ?? "other",
      tagline: tpl.preview.description,
    },
    contact: {
      email: "hello@businesssmartcard.in",
      website: "https://businesssmartcard.in",
      address: "Bengaluru, India",
    },
    socials: [],
    sections: tpl.supportedSections.map((type, idx) => ({
      id: `sec-${idx}-${type}`,
      type,
      visible: true,
    })),
    services: [],
    products: [],
    gallery: [],
    portfolio: [],
    testimonials: [],
    hours: [],
    theme: {},
  };
  const sampleCard: CardPublicView = sampleBase
    ? { ...sampleBase, templateId: tpl.id, templateVersion: tpl.version, theme: {} }
    : fallbackPreviewCard;

  return (
    <div className="container-page py-10 sm:py-14">
      <Link href="/templates" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to all templates
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
        <TemplateDetailPreview card={sampleCard} template={tpl} />

        <aside className="space-y-6">
          <div className="rounded-2xl border bg-card p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline">{categoryLabel(tpl.category)}</Badge>
              <StatusBadge status={tpl.tier} dot={false} />
            </div>
            <h1 className="type-h1 mt-3">{tpl.name}</h1>
            <p className="type-body-sm mt-2 text-muted-foreground">{tpl.preview.description}</p>

            <div className="mt-6 flex flex-col gap-2">
              <Button size="lg" asChild>
                <Link href={`/dashboard/cards/create?template=${encodeURIComponent(tpl.id)}`}>Use This Template</Link>
              </Button>
              {sampleBase && (
                <Button size="lg" variant="outline" asChild>
                  <Link href={`/v/${sampleBase.slug}`}>View Live Example Card</Link>
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
            <h2 className="type-h4">Design Specifications</h2>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Heading Font</dt>
                <dd className="mt-0.5 font-medium">{TEMPLATE_FONTS[tpl.tokens.headingFont].label}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Body Font</dt>
                <dd className="mt-0.5 font-medium">{TEMPLATE_FONTS[tpl.tokens.bodyFont].label}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Layout Style</dt>
                <dd className="mt-0.5 font-medium capitalize">{tpl.layout.replace(/-/g, " ")}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Button Style</dt>
                <dd className="mt-0.5 font-medium capitalize">{tpl.tokens.buttonStyle}</dd>
              </div>
            </dl>
            <div>
              <p className="text-xs text-muted-foreground">Palette Swatches</p>
              <div className="mt-2 flex items-center gap-2">
                {[tpl.tokens.primaryColor, tpl.tokens.accentColor, tpl.tokens.backgroundColor, tpl.tokens.surfaceColor].map((c, idx) => (
                  <span
                    key={`${c}-${idx}`}
                    title={c}
                    className="size-7 rounded-md border"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-xs">
            <h2 className="type-h4">Supported Sections</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {tpl.supportedSections.map((sec) => (
                <li key={sec} className="flex items-center gap-1.5 capitalize">
                  <Check className="size-3.5 text-primary" /> {sec}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
