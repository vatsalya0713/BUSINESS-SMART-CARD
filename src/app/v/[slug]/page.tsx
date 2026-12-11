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

  const templateLabel = template?.name ?? card.templateId;

  return (
    <main
      id="main-content"
      className="relative min-h-screen overflow-x-clip bg-[#090B10] pb-24 text-white sm:pb-14"
    >
      {/* Subtle Studio Ambient Lighting & Hairline Decorative Accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[540px] bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(198,161,90,0.12),transparent_72%)]"
      />

      {/* Compact Obsidian Studio Top Bar */}
      <header className="relative z-10 border-b border-[#C6A15A]/20 bg-[#0B0D13]/90 px-4 py-3 text-xs backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-white">
            <span className="flex size-7 items-center justify-center rounded-md border border-[#C6A15A]/55 bg-[#15171D] font-editorial text-xs font-bold text-[#E8C982]">
              B
            </span>
            <span className="tracking-tight">Business Smart Card</span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A15A]/30 bg-[#15171D] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8C982]">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
              Published · {templateLabel}
            </span>
            <span className="hidden font-mono text-[11px] text-[#A7A7A7] sm:inline">
              /{card.slug}
            </span>
            <Link
              href="/signup"
              className="hidden rounded-full border border-[#C6A15A]/45 bg-[#15171D] px-3 py-1 text-[11px] font-medium text-white transition-colors hover:border-[#E8C982] hover:bg-[#1B1E27] sm:inline-flex"
            >
              Create Free Card →
            </Link>
          </div>
        </div>
      </header>

      {/* Interactive 3D Physical Business Card Hero + Compact Luxury Contact Actions */}
      <PublicCard3DShowcase card={card} template={template} />

      {/* Full Digital Profile Sections & Enquiry Form */}
      <div
        id="full-profile"
        className="relative z-10 mx-auto max-w-xl px-3 pt-2 sm:my-6 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-[#C6A15A]/25 sm:px-0 sm:shadow-2xl"
      >
        <BusinessCardRenderer card={card} template={template} interactive />
      </div>
    </main>
  );
}
