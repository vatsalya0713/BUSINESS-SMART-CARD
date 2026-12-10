import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PublicCard3DShowcase } from "@/features/card-3d/public-card-3d-showcase";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { buildPublicCardMetadata } from "@/lib/og/card-og";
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

  return buildPublicCardMetadata(card);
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

  return (
    <main id="main-content" className="min-h-screen bg-[#F7F4ED] pb-24 sm:pb-12 dark:bg-background">
      {/* Luxury Studio Top Header Bar */}
      <header className="border-b border-[#E9DDCC] bg-white/85 px-4 py-3 text-xs backdrop-blur-xs dark:border-border dark:bg-card/85">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-semibold text-[#101F3C] dark:text-foreground">
            <span className="flex size-6 items-center justify-center rounded-md bg-[#101F3C] text-[11px] font-bold text-[#E5C158] dark:bg-[#C69A43] dark:text-[#101F3C]">
              B
            </span>
            <span>Business Smart Card</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-[#736A5C] sm:inline dark:text-muted-foreground">
              /{card.slug}
            </span>
            <Link
              href="/signup"
              className="rounded-full border border-[#DECAA8] bg-[#FAF6EE] px-3 py-1 text-[11px] font-semibold text-[#101F3C] transition-colors hover:border-[#C69A43] dark:border-border dark:bg-secondary dark:text-foreground"
            >
              Create Free Card →
            </Link>
          </div>
        </div>
      </header>

      {/* Interactive 3D Physical Business Card Hero + Direct Contact Actions */}
      <PublicCard3DShowcase card={card} template={template} />

      {/* Full Digital Profile Sections & Enquiry Form */}
      <div
        id="full-profile"
        className="mx-auto max-w-xl px-3 sm:my-6 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-[#E9DDCC] sm:px-0 sm:shadow-lg dark:sm:border-border"
      >
        <BusinessCardRenderer card={card} template={template} interactive />
      </div>
    </main>
  );
}
