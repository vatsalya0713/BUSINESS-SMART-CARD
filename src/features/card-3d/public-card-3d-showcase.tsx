"use client";

import dynamic from "next/dynamic";

import type { CardPublicView, TemplateDefinition } from "@/types";

import { PublicCardContactActions } from "./public-card-contact-actions";

function PhysicalCardSkeleton() {
  return (
    <div className="flex w-full flex-col items-center py-4 sm:py-6">
      <div
        aria-label="Loading 3D physical business card"
        className="aspect-[1.75/1] w-full max-w-[340px] animate-pulse rounded-[18px] border border-[#C6A15A]/30 bg-[#15171D] shadow-2xl sm:max-w-[520px]"
      />
      <p className="mt-3 text-xs text-[#A7A7A7]">Drag to rotate · Pinch or zoom · Tap to flip</p>
    </div>
  );
}

const LazyPhysicalBusinessCard3D = dynamic(
  () => import("./physical-business-card-3d").then((m) => m.PhysicalBusinessCard3D),
  {
    ssr: false,
    loading: () => <PhysicalCardSkeleton />,
  },
);

export function PublicCard3DShowcase({
  card,
  template,
}: {
  card: CardPublicView;
  template: TemplateDefinition | null;
}) {
  function scrollToFullProfile() {
    const el = document.getElementById("full-profile");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const templateLabel = template?.name ?? card.templateId;
  const roleLine = [card.profile.designation, card.business.companyName].filter(Boolean).join(" · ");

  return (
    <section
      aria-label="Interactive 3D business card"
      className="relative z-10 mx-auto max-w-4xl px-3 pt-4 pb-6 sm:px-6 sm:pt-7"
    >
      <div className="overflow-hidden rounded-3xl border border-[#C6A15A]/30 bg-[#111318] p-4 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.85)] sm:p-6 lg:p-7">
        {/* Top Identity Strip Inside Studio Card */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#C6A15A]/18 pb-3.5">
          <div className="min-w-0">
            <h1 className="truncate font-editorial text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {card.profile.fullName}
            </h1>
            {roleLine && (
              <p className="mt-0.5 truncate text-xs text-[#A7A7A7] sm:text-sm">{roleLine}</p>
            )}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#C6A15A]/35 bg-[#15171D] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8C982]">
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
            Published · {templateLabel}
          </span>
        </div>

        {/* Commanding Centered 3D Card Stage */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#C6A15A]/22 bg-[radial-gradient(circle_at_50%_38%,#191D26_0%,#0E1118_62%,#090B10_100%)] px-3 py-4 sm:px-6 sm:py-6">
          <LazyPhysicalBusinessCard3D
            card={card}
            template={template}
            variant="luxury"
            interactive
            large
            showControls
            showOpenProfileAction={false}
            onOpenFullProfile={scrollToFullProfile}
          />
        </div>

        {/* Compact Luxury Contact Action Row & Live Digital Card CTA */}
        <div className="mt-5">
          <PublicCardContactActions
            card={card}
            template={template}
            onOpenFullProfile={scrollToFullProfile}
          />
        </div>
      </div>
    </section>
  );
}
