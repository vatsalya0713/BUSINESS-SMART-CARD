import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  IdCard,
  Inbox,
  LayoutTemplate,
  QrCode,
  Share2,
  ShieldCheck,
  Users,
} from "lucide-react";

import { AreaChart } from "@/components/charts";
import { Reveal } from "@/components/shared/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { categoryLabel } from "@/config/template-categories";
import { EditorComparison } from "@/features/marketing/editor-comparison";
import { HeroProductPreview } from "@/features/marketing/hero-product-preview";
import { NfcShowcase } from "@/features/marketing/nfc-showcase";
import { PricingSection } from "@/features/marketing/pricing-section";
import { TemplateThumbnail } from "@/features/templates/components/template-thumbnail";
import { MARKETING_FAQS, MARKETING_TESTIMONIALS, TRUST_LOGOS } from "@/mocks/marketing";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Business Smart Card — Your Business Identity. One Smart Card.",
  description:
    "Create, customize and share your digital business identity. Connect with customers, showcase your work and grow your professional network.",
};

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Choose a template",
    body: "Pick from 16+ industry-specific designs built for doctors, founders, real estate, freelancers and corporate teams.",
  },
  {
    step: "02",
    title: "Customize without coding",
    body: "Add your photo, WhatsApp, services, portfolio and enquiry form using the Simple or Advanced Visual Editor.",
  },
  {
    step: "03",
    title: "Share via URL, QR or NFC",
    body: "Publish to a permanent link (/v/your-name), download print-ready QR codes or tap an NFC card in person.",
  },
];

const FEATURE_CARDS = [
  { icon: IdCard, title: "Digital Business Cards", text: "Mobile-first public profiles with one-tap vCard contact saving." },
  { icon: QrCode, title: "Smart QR Manager", text: "Customisable PNG & SVG QR codes linked permanently to your card." },
  { icon: Inbox, title: "Built-in Lead Inbox", text: "Capture customer enquiries directly from your card and track status." },
  { icon: BarChart3, title: "Actionable Analytics", text: "Measure profile views, QR scans, WhatsApp clicks and saves." },
  { icon: Users, title: "Team & Org Control", text: "Provision branded cards for employees across departments and roles." },
  { icon: Share2, title: "WhatsApp & Social First", text: "Native call, WhatsApp, directions and social links built in." },
];

const SAMPLE_CHART = [
  { label: "Mon", value: 142, secondary: 98 },
  { label: "Tue", value: 184, secondary: 121 },
  { label: "Wed", value: 215, secondary: 140 },
  { label: "Thu", value: 196, secondary: 132 },
  { label: "Fri", value: 268, secondary: 179 },
  { label: "Sat", value: 230, secondary: 158 },
  { label: "Sun", value: 294, secondary: 204 },
];

export default async function HomePage() {
  const serverServices = getServerServices();
  const [featuredTemplates, sampleCards] = await Promise.all([
    serverServices.templates.getFeatured(6),
    serverServices.cards.listSamplePreviewCards(),
  ]);

  return (
    <>
      {/* 3. Hero Section */}
      <section className="relative overflow-hidden border-b bg-grid pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="container-page">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-5 border px-3 py-1 text-xs font-medium">
              Digital Business Identity Platform · Built for India &amp; Global Teams
            </Badge>
            <h1 className="type-display text-balance">Your Business Identity. One Smart Card.</h1>
            <p className="type-lead mx-auto mt-5 max-w-2xl text-muted-foreground">
              Create, customize and share your digital business identity. Connect with customers, showcase your work and grow your professional network.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Create Your Free Card <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/templates">Explore Templates</Link>
              </Button>
            </div>
            <p className="type-caption mt-4 text-muted-foreground">
              No credit card required · Ready in 2 minutes ·{" "}
              <Link href="/v/dr-ananya-rao" className="font-medium text-foreground underline underline-offset-2">
                View live example
              </Link>
            </p>
          </div>

          {/* 4. Main Product Preview */}
          <div className="mt-12 sm:mt-16">
            <HeroProductPreview sampleCards={sampleCards} templates={featuredTemplates} />
          </div>
        </div>
      </section>

      {/* 5. Trust Indicators */}
      <section className="border-b bg-subtle py-10">
        <div className="container-page text-center">
          <p className="type-overline text-muted-foreground">Trusted by independent professionals &amp; modern Indian teams</p>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {TRUST_LOGOS.map((name) => (
              <div
                key={name}
                className="flex items-center justify-center rounded-lg border bg-card px-4 py-3 text-sm font-semibold text-muted-foreground"
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. How It Works */}
      <section className="py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="type-overline text-primary">How it works</p>
            <h2 className="type-h1 mt-2">From zero to shareable identity in three steps</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item, i) => (
              <Reveal key={item.step} delay={i * 0.06} className="rounded-2xl border bg-card p-6 shadow-xs">
                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 font-mono text-sm font-semibold text-primary">
                  {item.step}
                </span>
                <h3 className="type-h3 mt-4">{item.title}</h3>
                <p className="type-body-sm mt-2 text-muted-foreground">{item.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Template Showcase */}
      <section className="border-y bg-subtle py-16 sm:py-24">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="type-overline text-primary">Template Marketplace</p>
              <h2 className="type-h1 mt-2">16 distinct designs for every profession</h2>
              <p className="type-body mt-2 max-w-xl text-muted-foreground">
                Each template has its own typography, layout geometry and colour language — never generic clones.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/templates">
                <LayoutTemplate /> Browse all 16 templates
              </Link>
            </Button>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTemplates.map((tpl) => (
              <Link
                key={tpl.id}
                href={`/templates/${tpl.slug}`}
                className="group overflow-hidden rounded-xl border bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <TemplateThumbnail template={tpl} />
                <div className="flex items-center justify-between p-4">
                  <div>
                    <h3 className="type-h4 group-hover:text-primary">{tpl.name}</h3>
                    <p className="type-caption text-muted-foreground">{categoryLabel(tpl.category)}</p>
                  </div>
                  <Badge variant={tpl.tier === "free" ? "secondary" : "violet"} className="capitalize">
                    {tpl.tier}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Feature Highlights */}
      <section className="py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="type-overline text-primary">Platform Capabilities</p>
            <h2 className="type-h1 mt-2">Everything you need to connect &amp; convert</h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_CARDS.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-xl border bg-card p-6 shadow-xs">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="type-h4 mt-4">{f.title}</h3>
                  <p className="type-body-sm mt-1.5 text-muted-foreground">{f.text}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Button variant="outline" asChild>
              <Link href="/features">
                Explore all features <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 9. Simple vs Advanced Editor Showcase */}
      <section className="border-y bg-subtle py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="type-overline text-primary">Two Editors. One Workflow.</p>
            <h2 className="type-h1 mt-2">Start simple, customize deeply when you&apos;re ready</h2>
          </div>
          <EditorComparison />
        </div>
      </section>

      {/* 10. QR Code and NFC Showcase */}
      <section className="py-16 sm:py-24">
        <div className="container-page">
          <NfcShowcase />
        </div>
      </section>

      {/* 11. Business and Team Features */}
      <section className="border-y bg-subtle py-16 sm:py-24">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <Badge variant="outline">For Companies &amp; Teams</Badge>
            <h2 className="type-h1">Manage employee cards from one central workspace</h2>
            <p className="type-body text-muted-foreground">
              Onboard sales reps, doctors, real estate advisors or consultants in minutes. Keep company logos, brand colours and disclaimers consistent across every card.
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                "Role-aware workspace: Owner, Admin, Manager & Employee",
                "Department directories & bulk member import UI",
                "Instant offboarding — disable or reassign cards anytime",
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/dashboard/team">Explore Team Workspace</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/contact">Talk to Sales</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Northstar Growth Partners</p>
                  <p className="text-xs text-muted-foreground">9 of 25 seats active</p>
                </div>
              </div>
              <Badge variant="success">Org Ready</Badge>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              {[
                { name: "Aditi Sharma", dept: "Leadership", role: "Owner", status: "Active" },
                { name: "Vikramaditya Sen", dept: "Operations", role: "Admin", status: "Active" },
                { name: "Riya Chatterjee", dept: "Marketing", role: "Manager", status: "Active" },
                { name: "Kunal Joshi", dept: "Strategy", role: "Employee", status: "Pending" },
              ].map((m) => (
                <div key={m.name} className="flex items-center justify-between rounded-lg border bg-subtle px-3 py-2.5">
                  <div>
                    <p className="font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.dept} · {m.role}
                    </p>
                  </div>
                  <Badge variant={m.status === "Active" ? "success" : "warning"}>{m.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 12. Analytics Preview */}
      <section className="py-16 sm:py-24">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="type-h4">Weekly Card Performance</p>
                <p className="type-caption text-muted-foreground">Views vs Unique Visitors (demo preview)</p>
              </div>
              <Badge variant="outline">Demo Data</Badge>
            </div>
            <AreaChart data={SAMPLE_CHART} caption="Sample weekly views" valueLabel="Views" secondaryLabel="Unique" />
          </div>

          <div className="space-y-4">
            <p className="type-overline text-primary">Analytics &amp; Attribution</p>
            <h2 className="type-h1">Know every view, scan and WhatsApp tap</h2>
            <p className="type-body text-muted-foreground">
              Stop guessing whether your networking paid off. Track QR scans, NFC taps, vCard downloads and enquiry form conversions in real time.
            </p>
            <Button variant="outline" asChild>
              <Link href="/dashboard/analytics">
                Inspect Analytics Demo <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 13. Pricing Preview */}
      <section className="border-y bg-subtle py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="type-overline text-primary">Simple Pricing</p>
            <h2 className="type-h1 mt-2">Start free, upgrade as your network grows</h2>
            <p className="type-body mt-2 text-muted-foreground">Transparent INR plans with global currency support.</p>
          </div>
          <PricingSection />
        </div>
      </section>

      {/* 14. Testimonials */}
      <section className="py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="type-overline text-primary">Customer Stories</p>
            <h2 className="type-h1 mt-2">Built for real conversations</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {MARKETING_TESTIMONIALS.map((t) => (
              <blockquote key={t.author} className="flex flex-col justify-between rounded-2xl border bg-card p-6 shadow-xs">
                <p className="type-body-sm leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                <footer className="mt-6 border-t pt-4">
                  <p className="text-sm font-semibold">{t.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.role} · {t.city}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 15. FAQ */}
      <section className="border-t bg-subtle py-16 sm:py-24">
        <div className="container-page mx-auto max-w-3xl">
          <div className="mb-8 text-center">
            <p className="type-overline text-primary">FAQ</p>
            <h2 className="type-h1 mt-2">Common questions</h2>
          </div>
          <Accordion type="single" collapsible className="rounded-2xl border bg-card px-5">
            {MARKETING_FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-sm font-medium">{item.q}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* 16. Final CTA */}
      <section className="py-16 sm:py-20">
        <div className="container-page">
          <div className="rounded-3xl bg-midnight px-6 py-14 text-center text-white shadow-xl sm:px-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-200">
              <ShieldCheck className="size-3.5" /> Free forever starter plan
            </span>
            <h2 className="type-h1 mx-auto mt-4 max-w-2xl text-balance text-white">
              Ready to replace paper visiting cards for good?
            </h2>
            <p className="type-body mx-auto mt-3 max-w-xl text-slate-300">
              Launch your Business Smart Card in two minutes or explore the interactive dashboard demo right now.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Create Your Free Card <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white" asChild>
                <Link href="/dashboard">Open Demo Dashboard</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
