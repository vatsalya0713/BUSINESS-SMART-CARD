"use client";

import dynamic from "next/dynamic";

import type { CardPublicView, TemplateDefinition } from "@/types";

import { PublicCardContactActions } from "./public-card-contact-actions";

function PhysicalCardSkeleton() {
  return (
    <div className="flex w-full flex-col items-center py-4 sm:py-6">
      <div
        aria-label="Loading 3D physical business card"
        className="aspect-[1.75/1] w-full max-w-[340px] animate-pulse rounded-[18px] border border-[#DECAA8] bg-muted/60 shadow-lg sm:max-w-[500px]"
      />
      <p className="mt-3 text-xs text-muted-foreground">Drag to explore your card · Tap to flip</p>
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

  return (
    <section
      aria-label="Interactive 3D business card"
      className="mx-auto max-w-5xl overflow-x-clip px-3 pt-4 pb-4 sm:px-6 sm:pt-8"
    >
      <div className="rounded-3xl border border-[#E9DDCC] bg-white/85 p-4 shadow-sm backdrop-blur-xs dark:border-border dark:bg-card/85 sm:p-7 lg:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EFE6D7] bg-[radial-gradient(circle_at_50%_35%,#FFFDF8_0%,#F5EDE0_70%,#EDE1CD_100%)] px-3 py-4 dark:border-border dark:bg-subtle/60 sm:px-5 sm:py-6">
            <LazyPhysicalBusinessCard3D
              card={card}
              template={template}
              interactive
              large
              showControls
              showOpenProfileAction={false}
              onOpenFullProfile={scrollToFullProfile}
            />
          </div>

          <PublicCardContactActions
            card={card}
            onOpenFullProfile={scrollToFullProfile}
          />
        </div>
      </div>
    </section>
  );
}
