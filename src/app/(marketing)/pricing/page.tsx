import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/states";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ONE_TIME_PRODUCTS } from "@/config/plans";
import { PricingSection } from "@/features/marketing/pricing-section";
import { formatCurrency } from "@/lib/format";
import { MARKETING_FAQS } from "@/mocks/marketing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free, Pro, Business and Enterprise plans for Business Smart Card, priced in INR with global currency readiness.",
};

export default function PricingPage() {
  return (
    <div className="container-page py-12 sm:py-16 space-y-16">
      <PageHeader
        eyebrow="Transparent Pricing"
        title="Plans for solo professionals and scaling organizations"
        description="Display-only pricing in INR (with USD preview toggle). Online payment processing arrives in Phase 2."
      />

      <PricingSection />

      {/* One-time purchases */}
      <section className="rounded-2xl border bg-subtle p-6 sm:p-8">
        <h2 className="type-h3">One-time NFC cards &amp; add-ons</h2>
        <p className="type-body-sm mt-1 text-muted-foreground">Optional physical hardware and standalone premium template licences.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {ONE_TIME_PRODUCTS.map((item) => (
            <div key={item.id} className="rounded-xl border bg-card p-5 shadow-xs">
              <p className="text-sm font-semibold">{item.name}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{formatCurrency(item.price, item.currency)}</p>
              <p className="mt-1 text-xs text-muted-foreground">One-time purchase · Pan-India shipping</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing FAQ */}
      <section className="mx-auto max-w-3xl">
        <h2 className="type-h2 mb-6 text-center">Billing Questions</h2>
        <Accordion type="single" collapsible className="rounded-2xl border bg-card px-5">
          {MARKETING_FAQS.filter((f) => f.category === "Pricing & Plans").map((f, i) => (
            <AccordionItem key={f.q} value={`pf-${i}`}>
              <AccordionTrigger className="text-left text-sm font-medium">{f.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
