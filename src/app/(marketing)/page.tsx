import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Contact,
  IdCard,
  Inbox,
  Nfc,
  Palette,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

import { AreaChart } from "@/components/charts";
import { Reveal } from "@/components/shared/motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { InteractiveCardShowcase } from "@/features/card-3d/interactive-card-showcase";
import { CardBuilderShowcase } from "@/features/marketing/card-builder-showcase";
import { HeroProductPreview } from "@/features/marketing/hero-product-preview";
import { NfcShowcase } from "@/features/marketing/nfc-showcase";
import { PricingSection } from "@/features/marketing/pricing-section";
import { MARKETING_FAQS, MARKETING_TESTIMONIALS } from "@/mocks/marketing";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Business Smart Card — Your Business Identity. One Smart Card.",
  description:
    "Create a stunning digital business card, share it instantly, capture leads, manage contacts and grow your business — all in one powerful platform.",
  alternates: {
    canonical: siteConfig.url,
  },
  openGraph: {
    title: "Business Smart Card — Your Business Identity. One Smart Card.",
    description:
      "Create a stunning digital business card, share it instantly, capture leads, manage contacts and grow your business — all in one powerful platform.",
    url: siteConfig.url,
    type: "website",
  },
};

const VALUE_STRIP_ITEMS = [
  { icon: IdCard, title: "Digital Business Card", subtitle: "Interactive & Mobile First" },
  { icon: Share2, title: "Instant Sharing", subtitle: "Link, Dynamic QR & NFC" },
  { icon: Inbox, title: "Lead Management", subtitle: "Capture & Track Enquiries" },
  { icon: Users, title: "Team Management", subtitle: "Centralized Org Access" },
  { icon: BarChart3, title: "Real Analytics", subtitle: "Views, Scans & Actions" },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Choose a Template",
    body: "Pick from 16 professionally designed templates crafted for doctors, founders, advisors, studios, and corporate teams.",
    accentBg: "from-[#101F3C] to-[#1D325C]",
    accentLine: "#C69A43",
  },
  {
    step: "02",
    title: "Add Your Details",
    body: "Add personal, business, and contact information, services, social links, and typography without writing any code.",
    accentBg: "from-[#245B48] to-[#173D30]",
    accentLine: "#E4C57A",
  },
  {
    step: "03",
    title: "Publish & Share",
    body: "Get your permanent link (/v/your-name), downloadable QR code, and NFC-ready digital identity in minutes.",
    accentBg: "from-[#151822] to-[#0B0E14]",
    accentLine: "#C69A43",
  },
];

const FEATURE_CARDS = [
  {
    icon: IdCard,
    title: "Digital Business Cards",
    text: "Luxury physical-inspired 3D & mobile web cards with one-tap vCard contact downloads.",
  },
  {
    icon: Inbox,
    title: "Lead Management",
    text: "Built-in enquiry capture, pipeline status tracking, notes, and follow-up reminders.",
  },
  {
    icon: Contact,
    title: "Contact Management",
    text: "Organize captured prospects, client directories, and converted contacts in one workspace.",
  },
  {
    icon: Users,
    title: "Team & Organization",
    text: "Provision branded cards across departments with Owner, Admin, Manager, and Employee roles.",
  },
  {
    icon: BarChart3,
    title: "Analytics & Insights",
    text: "Track profile views, QR scans, link taps, WhatsApp opens, and lead conversions.",
  },
  {
    icon: Nfc,
    title: "NFC Card Integration",
    text: "Pair matte black, metal, navy, or eco finishes with instant tap-to-open browser profiles.",
  },
  {
    icon: QrCode,
    title: "QR Code Sharing",
    text: "Generate high-resolution PNG and SVG QR codes linked permanently to your card URL.",
  },
  {
    icon: Palette,
    title: "Fully Customizable Designs",
    text: "Switch templates, tune hex colors, pair typography, and reorder modular sections live.",
  },
];

const DEMO_ANALYTICS_KPIS = [
  { label: "Profile Views", value: "1,482", note: "Sample 7d" },
  { label: "QR Scans", value: "418", note: "Dynamic QR" },
  { label: "Link Clicks", value: "312", note: "Outbound" },
  { label: "WhatsApp Clicks", value: "194", note: "Direct tap" },
  { label: "Lead Enquiries", value: "47", note: "Form submits" },
  { label: "Conversion", value: "3.2%", note: "Demo rate" },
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

const INDUSTRY_PARTNER_SLOTS = [
  { sector: "Healthcare & Clinics", detail: "Doctors, specialists & medical practices" },
  { sector: "Real Estate Advisory", detail: "Brokers, developers & luxury residences" },
  { sector: "Legal Chambers", detail: "Advocates, partners & corporate counsel" },
  { sector: "Finance & Accounting", detail: "CA firms, wealth & treasury advisors" },
  { sector: "Creative & Tech Studios", detail: "Founders, architects & product teams" },
  { sector: "Enterprise Organizations", detail: "Multi-department sales & leadership" },
];

export default async function HomePage() {
  const serverServices = getServerServices();
  const [allTemplates, sampleCards] = await Promise.all([
    serverServices.templates.list(),
    serverServices.cards.listSamplePreviewCards(),
  ]);

  const noirTemplate = allTemplates.find((t) => t.id === "noir-luxe") ?? allTemplates[0];

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: metadata.description,
    url: siteConfig.url,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* 1. Hero Section — Warm Ivory + Midnight Navy + Champagne Gold + 3D Composition */}
      <section className="relative overflow-x-clip border-b bg-background pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-65"
          style={{
            background:
              "radial-gradient(ellipse at 78% 18%, rgba(198, 154, 67, 0.14), transparent 52%), radial-gradient(ellipse at 18% 10%, rgba(16, 31, 60, 0.05), transparent 45%)",
          }}
        />

        <div className="container-page relative z-10">
          <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_1.18fr] lg:gap-12">
            {/* Left Copy & Conversion Column */}
            <div className="min-w-0 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-card px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-navy uppercase shadow-2xs dark:bg-secondary dark:text-gold-light">
                <Sparkles className="size-3.5 text-gold" />
                DIGITAL BUSINESS IDENTITY PLATFORM
              </div>

              <h1 className="type-display text-balance text-foreground">
                Your Business Identity.{" "}
                <span className="italic text-[#8E691F] dark:text-gold-light">One Smart Card.</span>
              </h1>

              <p className="type-lead mx-auto max-w-xl text-card-foreground/85 lg:mx-0">
                Create a stunning digital business card, share it instantly, capture leads, manage contacts and grow your business — all in one powerful platform.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start">
                <Button size="lg" asChild className="h-12 px-6 shadow-sm">
                  <Link href="/signup">
                    Create Your Free Card <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="h-12 border-navy/25 bg-card px-6 text-foreground hover:bg-secondary dark:border-gold/40"
                >
                  <Link href="/templates">Explore Templates</Link>
                </Button>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-muted-foreground lg:justify-start">
                {[
                  "No Credit Card Required",
                  "16 Professionally Designed Templates",
                  "Setup in Minutes",
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 shrink-0 text-gold" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>

              <p className="text-xs text-muted-foreground">
                Want to see a live public card?{" "}
                <Link
                  href="/v/dr-ananya-rao"
                  className="font-semibold text-foreground underline decoration-gold underline-offset-4 hover:text-[#8E691F] dark:hover:text-gold-light"
                >
                  Open Dr. Ananya Rao&apos;s Smart Card →
                </Link>
              </p>
            </div>

            {/* Right Photorealistic 3D Card + Pedestal + Smartphone Composition */}
            <div className="min-w-0">
              <HeroProductPreview sampleCards={sampleCards} templates={allTemplates} />
            </div>
          </div>

          {/* 2. Refined Horizontal Trust & Value Strip */}
          <div className="mt-12 grid grid-cols-2 gap-3 rounded-2xl border border-border/90 bg-card p-4 shadow-md sm:grid-cols-3 lg:mt-14 lg:grid-cols-5 lg:gap-4 lg:p-5">
            {VALUE_STRIP_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 rounded-xl px-2 py-1.5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-ivory text-navy dark:bg-secondary dark:text-gold-light">
                    <Icon className="size-4 text-gold" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{item.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. How It Works — 3 Simple Steps */}
      <section className="bg-background py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="type-overline text-[#8C6821] dark:text-gold-light">How It Works</p>
            <h2 className="type-h1 mt-2 text-foreground">
              Create &amp; Share Your Smart Card in 3 Simple Steps
            </h2>
          </div>

          <div className="relative mt-14 grid gap-6 md:grid-cols-3">
            {/* Subtle connecting rule on desktop */}
            <div
              aria-hidden
              className="pointer-events-none absolute top-11 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-gold/55 to-transparent md:block"
            />

            {HOW_IT_WORKS.map((item, i) => (
              <Reveal
                key={item.step}
                delay={i * 0.08}
                className="relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex size-10 items-center justify-center rounded-full border border-gold/40 bg-ivory font-editorial text-base font-semibold text-navy dark:bg-secondary dark:text-gold-light">
                    {item.step}
                  </span>

                  {/* Mini 3D physical card motif */}
                  <div
                    aria-hidden
                    className={`flex h-11 w-20 flex-col justify-between rounded-lg bg-gradient-to-br ${item.accentBg} p-2 shadow-md`}
                    style={{ transform: "perspective(400px) rotateX(8deg) rotateY(-12deg)" }}
                  >
                    <span className="h-1 w-5 rounded-full opacity-80" style={{ backgroundColor: item.accentLine }} />
                    <span className="h-1 w-9 rounded-full bg-white/35" />
                  </div>
                </div>

                <h3 className="font-editorial mt-5 text-xl font-semibold text-foreground">
                  {item.step} — {item.title}
                </h3>
                <p className="type-body-sm mt-2 text-muted-foreground">{item.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Template Collection — Luxury Ivory Studio & White Marble 3D Physical Card Exhibition */}
      <section className="relative border-y border-[#E9DDCC] bg-[#F8F2E9]">
        <InteractiveCardShowcase templates={allTemplates} sampleCards={sampleCards} />
      </section>

      {/* 5. Features Section — 8 Luxury White Cards on Soft Beige */}
      <section className="bg-beige/45 py-16 sm:py-24 dark:bg-subtle">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="type-overline text-[#8C6821] dark:text-gold-light">
              Platform Capabilities
            </p>
            <h2 className="type-h1 mt-2 text-foreground">
              Everything You Need to Build a Powerful Business Identity
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_CARDS.map((f, idx) => {
              const Icon = f.icon;
              return (
                <Reveal
                  key={f.title}
                  delay={idx * 0.04}
                  className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl border border-gold/30 bg-ivory text-gold dark:bg-secondary">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{f.title}</h3>
                  <p className="type-body-sm mt-1.5 text-muted-foreground">{f.text}</p>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <Button variant="outline" asChild className="bg-card">
              <Link href="/features">
                Explore All Features <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 6. Card Builder Showcase — Laptop Studio Preview */}
      <section className="overflow-x-clip border-y bg-card py-16 sm:py-24">
        <div className="container-page">
          <CardBuilderShowcase templates={allTemplates} sampleCards={sampleCards} />
        </div>
      </section>

      {/* 7. NFC Business Card Section — Tap. Share. Connect. */}
      <section className="overflow-x-clip bg-background py-16 sm:py-24">
        <div className="container-page">
          <NfcShowcase />
        </div>
      </section>

      {/* 8. Team Management Section */}
      <section className="overflow-x-clip border-y bg-card py-16 sm:py-24">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div className="min-w-0 space-y-5">
            <Badge variant="gold">For Organizations &amp; Teams</Badge>
            <h2 className="type-h1 text-foreground">
              Manage Your Entire Team From One Workspace
            </h2>
            <p className="type-body text-muted-foreground">
              Deploy consistent company-branded smart cards for sales reps, doctors, advisors, and leadership. Enforce brand colors, control role permissions, and manage employee handoffs cleanly.
            </p>
            <ul className="space-y-3 text-sm text-card-foreground">
              {[
                "Employee business cards synced to organization branding",
                "Role-based workspace governance: Owner, Admin, Manager & Employee",
                "Assigned templates, departments & centralized access control",
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0 text-gold" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/dashboard/team">Explore Team Workspace</Link>
              </Button>
              <Button variant="outline" asChild className="bg-card">
                <Link href="/contact">Talk to Sales</Link>
              </Button>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-ivory p-6 shadow-md dark:bg-secondary">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-navy text-gold-light">
                  <Building2 className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Organization Workspace</p>
                  <p className="text-xs text-muted-foreground">Employee directory &amp; assigned templates</p>
                </div>
              </div>
              <Badge variant="outline" className="bg-card text-[11px]">
                Demo Workspace Preview
              </Badge>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              {[
                { name: "Aditi Sharma", dept: "Leadership", role: "Owner", tpl: "Noir Luxe", status: "Active" },
                { name: "Vikramaditya Sen", dept: "Operations", role: "Admin", tpl: "Meridian", status: "Active" },
                { name: "Riya Chatterjee", dept: "Marketing", role: "Manager", tpl: "Aurora", status: "Active" },
                { name: "Kunal Joshi", dept: "Advisory", role: "Employee", tpl: "Slate Pro", status: "Invited" },
              ].map((m) => (
                <div
                  key={m.name}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5"
                >
                  <div>
                    <p className="font-medium text-foreground">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.dept} · {m.role} · Template: {m.tpl}
                    </p>
                  </div>
                  <Badge variant={m.status === "Active" ? "success" : "gold"}>{m.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Analytics Section */}
      <section className="overflow-x-clip bg-beige/45 py-16 sm:py-24 dark:bg-subtle">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-6 shadow-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-editorial text-lg font-semibold text-foreground">
                  Weekly Identity Performance
                </p>
                <p className="type-caption text-muted-foreground">
                  Profile Views vs Unique Visitors (illustrative sample data)
                </p>
              </div>
              <Badge variant="gold">Demo Data</Badge>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {DEMO_ANALYTICS_KPIS.map((kpi) => (
                <div key={kpi.label} className="rounded-xl border border-border bg-ivory/75 p-3 dark:bg-secondary/60">
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                  <p className="mt-0.5 text-lg font-semibold tracking-tight text-foreground tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="text-[10px] font-medium text-[#8C6821] dark:text-gold-light">
                    {kpi.note}
                  </p>
                </div>
              ))}
            </div>

            <AreaChart
              data={SAMPLE_CHART}
              caption="Sample weekly views (demo data)"
              valueLabel="Views"
              secondaryLabel="Unique"
            />
          </div>

          <div className="space-y-5">
            <p className="type-overline text-[#8C6821] dark:text-gold-light">
              Analytics &amp; Attribution
            </p>
            <h2 className="type-h1 text-foreground">
              Turn Every Interaction Into Business Growth
            </h2>
            <p className="type-body text-muted-foreground">
              Measure how prospects engage across every touchpoint: monitor profile views, QR code scans, link clicks, WhatsApp taps, enquiries, and conversion momentum inside your real-time analytics console.
            </p>
            <Button variant="outline" asChild className="bg-card">
              <Link href="/dashboard/analytics">
                Inspect Analytics Dashboard <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 10. Pricing Section — Preserving Existing Billing Logic */}
      <section className="border-y bg-card py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="type-overline text-[#8C6821] dark:text-gold-light">Pricing Plans</p>
            <h2 className="type-h1 mt-2 text-foreground">Simple Plans. Powerful Possibilities.</h2>
            <p className="type-body mt-2 text-muted-foreground">
              Transparent INR pricing with international currency support and flexible monthly or yearly billing.
            </p>
          </div>
          <PricingSection />
        </div>
      </section>

      {/* 11. Trusted By / Verified Partner Directory Slots */}
      <section className="bg-background py-14 sm:py-16">
        <div className="container-page text-center">
          <p className="type-overline text-[#8C6821] dark:text-gold-light">
            Built For Modern Industries
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Designed for regulated practices, client-facing advisory teams, and enterprise rollouts. Verified customer partner logos are displayed here upon written brand sign-off.
          </p>
          <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {INDUSTRY_PARTNER_SLOTS.map((slot) => (
              <div
                key={slot.sector}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-3 py-4 text-center"
              >
                <p className="text-xs font-semibold text-foreground">{slot.sector}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{slot.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Testimonials / Use-Case Stories */}
      <section className="border-y bg-card py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="type-overline text-[#8C6821] dark:text-gold-light">
              Illustrative Industry Scenarios
            </p>
            <h2 className="type-h1 mt-2 text-foreground">Built for Real Conversations</h2>
            <p className="type-body-sm mt-2 text-muted-foreground">
              How professionals across consulting, healthcare, and real estate put digital smart cards to work.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {MARKETING_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.author}
                className="flex flex-col justify-between rounded-2xl border border-border bg-ivory/60 p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md dark:bg-secondary/50"
              >
                <div>
                  <span className="inline-block rounded-full border border-gold/30 bg-card px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Sample Use Case
                  </span>
                  <p className="type-body-sm mt-3 leading-relaxed text-card-foreground">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <footer className="mt-6 border-t border-border pt-4">
                  <p className="text-sm font-semibold text-foreground">{t.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.role} · {t.city}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 13. FAQ Section */}
      <section className="bg-beige/45 py-16 sm:py-24 dark:bg-subtle">
        <div className="container-page mx-auto max-w-3xl">
          <div className="mb-8 text-center">
            <p className="type-overline text-[#8C6821] dark:text-gold-light">Support &amp; Details</p>
            <h2 className="type-h1 mt-2 text-foreground">Frequently Asked Questions</h2>
          </div>
          <Accordion type="single" collapsible className="rounded-2xl border border-border bg-card px-6 shadow-xs">
            {MARKETING_FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-sm font-medium text-foreground">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* 14. Cinematic Midnight Navy Final CTA Section */}
      <section className="bg-background py-16 sm:py-24">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl border border-gold/35 bg-navy px-6 py-12 text-ivory shadow-2xl sm:px-12 lg:py-16">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full opacity-30 blur-3xl"
              style={{ background: "radial-gradient(circle, #C69A43, transparent 70%)" }}
            />

            <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="min-w-0 space-y-5 text-center lg:text-left">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-white/5 px-3 py-1 text-xs font-medium text-gold-light">
                  <ShieldCheck className="size-3.5 text-gold" /> Start free — upgrade anytime
                </span>
                <h2 className="type-h1 text-balance text-white">
                  Ready to Create Your Smart Business Card?
                </h2>
                <p className="type-body max-w-xl text-ivory/80 mx-auto lg:mx-0">
                  Join professionals who are transforming their business identity with a smarter way to connect.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2 lg:justify-start">
                  <Button size="lg" variant="gold" asChild>
                    <Link href="/signup">
                      Create Your Free Card <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    asChild
                  >
                    <Link href="/templates">Explore Templates</Link>
                  </Button>
                </div>
              </div>

              {noirTemplate && (
                <div className="mx-auto w-full max-w-[330px]">
                  <Interactive3DTemplatePreview
                    template={noirTemplate}
                    sampleCards={sampleCards}
                    className="rounded-2xl border border-gold/30 bg-midnight/60"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
