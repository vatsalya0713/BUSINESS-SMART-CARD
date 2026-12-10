import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Download, MessageCircle, Phone } from "lucide-react";

import { PublicCard3DShowcase } from "@/features/card-3d/public-card-3d-showcase";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { telHref, whatsappHref } from "@/lib/safe-url";
import { getServerServices } from "@/services/server";

export const revalidate = 30;

export async function generateStaticParams() {
  const slugs = await getServerServices().cards.listPublishedSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/v/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const card = await getServerServices().cards.getPublishedBySlug(slug);
  if (!card) {
    return {
      title: "Card Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title = `${card.profile.fullName} — ${card.profile.designation}`;
  const description = card.business.tagline ?? card.profile.bio.slice(0, 150);
  const canonicalPath = `/v/${encodeURIComponent(card.slug)}`;

  return {
    title,
    description,
    alternates: card.visibility === "public" ? { canonical: canonicalPath } : undefined,
    robots: card.visibility === "public" ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "profile",
      url: canonicalPath,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function PublicBusinessCardPage({ params }: PageProps<"/v/[slug]">) {
  const { slug } = await params;
  const serverServices = getServerServices();
  const resolution = await serverServices.cards.resolveSlug(slug);
  if (resolution.status === "redirect") {
    redirect(`/v/${encodeURIComponent(resolution.canonicalSlug)}`);
  }
  const card = resolution.card;
  if (!card) notFound();
  const template = await serverServices.templates.getById(card.templateId, card.templateVersion);

  const tel = telHref(card.contact.phone);
  const wa = whatsappHref(card.contact.whatsapp, `Hi ${card.profile.fullName}, I viewed your Business Smart Card.`);

  return (
    <main id="main-content" className="min-h-screen bg-subtle pb-20 sm:pb-8">
      {/* Subtle top identity bar on desktop */}
      <div className="hidden border-b bg-card/80 px-4 py-2.5 text-xs text-muted-foreground sm:block">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <span>Digital Business Card · /{card.slug}</span>
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Create your free card →
          </Link>
        </div>
      </div>

      {/* Interactive 3D Physical Business Card Hero Showcase */}
      <PublicCard3DShowcase card={card} template={template} />

      {/* Full Digital Profile Sections & Contact Actions */}
      <div id="full-profile" className="mx-auto max-w-xl sm:my-6 sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-lg">
        <BusinessCardRenderer card={card} template={template} interactive />
      </div>

      {/* Mobile-first sticky bottom quick-action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-3 py-2 backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2">
          {tel && (
            <a
              href={tel}
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
            >
              <Phone className="size-3.5" /> Call
            </a>
          )}
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-semibold"
            >
              <MessageCircle className="size-3.5 text-emerald-600" /> WhatsApp
            </a>
          )}
          <a
            href="#enquiry"
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium"
          >
            <Download className="size-3.5" /> Connect
          </a>
        </div>
      </div>
    </main>
  );
}
