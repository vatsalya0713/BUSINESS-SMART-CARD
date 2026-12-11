"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuChartColumn as BarChart3, LuBriefcase as Briefcase, LuCheck as Check, LuIdCard as IdCard, LuInbox as Inbox, LuLanguages as Languages, LuLayoutTemplate as LayoutTemplate, LuNfc as Nfc, LuQrCode as QrCode, LuShare2 as Share2, LuUsers as Users } from "react-icons/lu";

import { Badge } from "@/components/ui/badge";
import type { FeatureHighlight } from "@/mocks/marketing";
import type { CardPublicView, TemplateDefinition } from "@/types";

import { AIAssistantPreview } from "./demos/ai-assistant-preview";
import { AnalyticsDemo } from "./demos/analytics-demo";
import { AnimatedQRDemo } from "./demos/animated-qr-demo";
import { ContactSharingDemo } from "./demos/contact-sharing-demo";
import { DigitalCardsDemo } from "./demos/digital-cards-demo";
import { LeadInboxDemo } from "./demos/lead-inbox-demo";
import { NFCTapDemo } from "./demos/nfc-tap-demo";
import { PortfolioShowcase } from "./demos/portfolio-showcase";
import { TeamManagementDemo } from "./demos/team-management-demo";
import { TemplateMarketplaceDemo } from "./demos/template-marketplace-demo";
import { LUXURY_EASE, useRevealedInViewport } from "./motion-utils";

const ICON_MAP = {
  "id-card": IdCard,
  "layout-template": LayoutTemplate,
  "qr-code": QrCode,
  "share-2": Share2,
  briefcase: Briefcase,
  inbox: Inbox,
  "bar-chart-3": BarChart3,
  users: Users,
  nfc: Nfc,
  languages: Languages,
} as const;

export function FeatureProductPreview({
  featureId,
  templates,
  sampleCards,
}: {
  featureId: string;
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}) {
  switch (featureId) {
    case "cards":
      return <DigitalCardsDemo templates={templates} sampleCards={sampleCards} />;
    case "templates":
      return <TemplateMarketplaceDemo templates={templates} sampleCards={sampleCards} />;
    case "qr":
      return <AnimatedQRDemo />;
    case "sharing":
      return <ContactSharingDemo />;
    case "portfolio":
      return <PortfolioShowcase />;
    case "leads":
      return <LeadInboxDemo />;
    case "analytics":
      return <AnalyticsDemo />;
    case "teams":
      return <TeamManagementDemo />;
    case "nfc":
      return <NFCTapDemo />;
    case "ai":
    default:
      return <AIAssistantPreview />;
  }
}

export interface FeatureCardProps {
  feature: FeatureHighlight;
  index: number;
  templates: TemplateDefinition[];
  sampleCards?: CardPublicView[];
}

export function FeatureCard({ feature, index, templates, sampleCards }: FeatureCardProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const cardRef = useRef<HTMLElement | null>(null);
  const revealed = useRevealedInViewport(cardRef);
  const Icon = ICON_MAP[feature.iconName];

  return (
    <motion.section
      ref={cardRef}
      id={feature.id}
      data-testid={`feature-card-${feature.id}`}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      animate={prefersReducedMotion || revealed ? { opacity: 1, y: 0 } : undefined}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.45, delay: (index % 2) * 0.08, ease: LUXURY_EASE }
      }
      className="group scroll-mt-24 flex min-w-0 flex-col justify-between overflow-hidden rounded-[22px] border border-[#E9DDCC] bg-white p-4 shadow-[0_18px_46px_-26px_rgba(16,31,60,0.14)] transition duration-200 hover:-translate-y-0.5 hover:border-[#C69A43]/65 hover:shadow-[0_24px_56px_-24px_rgba(16,31,60,0.2)] sm:p-6 dark:border-border dark:bg-card"
    >
      <div>
        {/* Header: Luxury Navy/Gold Icon + Feature Number + Optional Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl border border-[#C69A43]/35 bg-[#F7F4ED] text-[#101F3C] transition-transform duration-200 group-hover:scale-105 dark:bg-secondary dark:text-gold-light">
              <Icon className="size-4.5 text-[#C69A43]" />
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#81786D]">
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>
          {feature.badge && (
            <Badge
              variant="outline"
              className="border-[#C69A43]/50 bg-[#FFF9F1] text-[#8A5A1A] dark:bg-secondary dark:text-[#E4C57A]"
            >
              {feature.badge}
            </Badge>
          )}
        </div>

        {/* Title, Description & Exact Highlights */}
        <h2 className="font-heading mt-4 text-xl font-medium tracking-tight text-[#101F3C] sm:text-2xl dark:text-foreground">
          {feature.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#252525]/80 dark:text-muted-foreground">
          {feature.description}
        </p>

        <ul className="mt-4 space-y-2 text-sm text-[#101F3C] dark:text-foreground">
          {feature.highlights.map((h) => (
            <li key={h} className="flex items-center gap-2">
              <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[#C69A43]/15 text-[#A97936]">
                <Check className="size-3" />
              </span>
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Product Demonstration Stage */}
      <div className="mt-5 pt-1">
        <FeatureProductPreview
          featureId={feature.id}
          templates={templates}
          sampleCards={sampleCards}
        />
      </div>
    </motion.section>
  );
}
