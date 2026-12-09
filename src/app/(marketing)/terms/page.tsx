import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/states";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing the use of Business Smart Card platform, templates and NFC card services.",
};

export default function TermsPage() {
  return (
    <div className="container-page mx-auto max-w-3xl py-12 sm:py-16">
      <PageHeader eyebrow="Legal" title="Terms of Service" description="Effective date: 9 December 2026 (Phase 1 Preview)" />

      <div className="mt-8 space-y-6 rounded-2xl border bg-card p-6 sm:p-8 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="type-h4 text-foreground">1. Acceptable Use</h2>
          <p>
            You are responsible for the accuracy of contact information, business claims and external links published on your Business Smart Card profile. Impersonation, phishing or spam is prohibited.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="type-h4 text-foreground">2. Templates &amp; Intellectual Property</h2>
          <p>
            Platform templates, design tokens and user interface components remain the property of Business Smart Card and are licensed for use within your active plan.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="type-h4 text-foreground">3. Subscriptions &amp; NFC Hardware</h2>
          <p>
            Displayed INR/USD plan prices and NFC add-on prices are provided for preview during Phase 1. Billing terms and cancellation policies take effect when live payments launch in Phase 2.
          </p>
        </section>
      </div>
    </div>
  );
}
