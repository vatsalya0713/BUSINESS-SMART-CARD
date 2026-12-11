"use client";

import Link from "next/link";
import { LuArrowRight as ArrowRight } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import type { FeatureHighlight } from "@/mocks/marketing";
import type { CardPublicView, TemplateDefinition } from "@/types";

import { FeatureCard } from "./feature-card";

export interface FeatureGridProps {
  features: FeatureHighlight[];
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}

/**
 * Staggered 2-column exhibition grid presenting all 10 Business Smart Card capabilities
 * paired with interactive product demonstrations and a luxury conversion footer CTA.
 */
export function FeatureGrid({ features, templates, sampleCards }: FeatureGridProps) {
  return (
    <div className="overflow-x-clip bg-[#FFF9F1]/65 py-14 sm:py-18 dark:bg-background">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A97936] dark:text-gold-light">
            Complete Platform Architecture
          </p>
          <h2 className="font-heading mt-2 text-3xl font-medium tracking-tight text-[#101F3C] sm:text-4xl dark:text-foreground">
            Interactive capabilities across every customer touchpoint
          </h2>
        </div>

        <div className="mt-10 grid gap-7 lg:grid-cols-2">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              index={index}
              templates={templates}
              sampleCards={sampleCards}
            />
          ))}
        </div>

        {/* Bottom Luxury Conversion Band */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-[26px] border border-[#C69A43]/35 bg-[#101F3C] px-7 py-9 text-white shadow-[0_26px_60px_-24px_rgba(16,31,60,0.45)] sm:flex-row sm:items-center sm:px-10">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E4C57A]">
              Ready in Minutes
            </p>
            <h3 className="font-heading mt-1.5 text-2xl font-medium tracking-tight sm:text-3xl">
              Launch your Business Smart Card today
            </h3>
            <p className="mt-2 text-sm text-slate-300">
              Start free with 1 digital card, smart QR sharing, and vCard contact downloads — upgrade anytime for premium finishes and teams.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="bg-[#C69A43] text-[#101F3C] hover:bg-[#D6AD63]">
              <Link href="/signup">
                Create Your Free Card
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              <Link href="/pricing">View Pricing</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
