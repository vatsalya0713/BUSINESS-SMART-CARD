import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/states";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Business Smart Card collects, uses and protects personal and business identity data.",
};

export default function PrivacyPage() {
  return (
    <div className="container-page mx-auto max-w-3xl py-12 sm:py-16">
      <PageHeader eyebrow="Legal" title="Privacy Policy" description="Effective date: 9 December 2026 (Phase 1 Preview)" />

      <div className="mt-8 space-y-6 rounded-2xl border bg-card p-6 sm:p-8 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="type-h4 text-foreground">1. Information You Publish</h2>
          <p>
            Public digital business cards (`/v/[slug]`) display only the profile, contact and business details you explicitly choose to publish and mark as public or unlisted.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="type-h4 text-foreground">2. Private Workspace Isolation</h2>
          <p>
            Private dashboard records, saved contacts, enquiries and internal organization settings are never exposed on public routes or search engine indexes.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="type-h4 text-foreground">3. Phase 1 Demo Notice</h2>
          <p>
            This Phase 1 frontend runs with in-memory demo data. No personal credentials, enquiries or payment details are transmitted to or persisted on production servers during Phase 1.
          </p>
        </section>
      </div>
    </div>
  );
}
