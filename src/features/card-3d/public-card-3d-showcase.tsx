"use client";

import dynamic from "next/dynamic";

import type { CardPublicView, TemplateDefinition } from "@/types";

function PhysicalCardSkeleton() {
  return (
    <div className="flex w-full flex-col items-center py-4 sm:py-6">
      <div
        aria-label="Loading 3D physical business card"
        className="aspect-[1.75/1] w-full max-w-[330px] animate-pulse rounded-[18px] border bg-muted/60 shadow-lg sm:max-w-[440px]"
      />
      <p className="mt-3 text-xs text-muted-foreground">Drag to explore your card</p>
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
      className="mx-auto max-w-xl overflow-x-clip px-3 pt-4 pb-2 sm:px-0 sm:pt-6"
    >
      <div className="rounded-2xl border bg-card/85 px-3 py-4 shadow-xs backdrop-blur-xs sm:px-6 sm:py-5">
        <LazyPhysicalBusinessCard3D
          card={card}
          template={template}
          interactive
          showControls
          showOpenProfileAction
          onOpenFullProfile={scrollToFullProfile}
        />
      </div>
    </section>
  );
}
