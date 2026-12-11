"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuArrowRight as ArrowRight, LuInbox as Inbox } from "react-icons/lu";

import { useRevealedInViewport } from "../motion-utils";

const PIPELINE_STAGES = ["New", "Contacted", "Qualified", "Converted"] as const;

interface DemoLead {
  id: string;
  name: string;
  company: string;
  source: string;
  stageIndex: number;
}

const INITIAL_LEADS: DemoLead[] = [
  { id: "l1", name: "Siddharth Rao", company: "Horizon Logistics", source: "QR Scan · Mumbai", stageIndex: 1 },
  { id: "l2", name: "Meera Menon", company: "Crest Interiors", source: "NFC Tap · Bengaluru", stageIndex: 2 },
  { id: "l3", name: "Vikram Verma", company: "Vantage Ventures", source: "Direct Card Enquiry", stageIndex: 0 },
];

export function LeadInboxDemo() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const revealed = useRevealedInViewport(rootRef);
  const [leads, setLeads] = useState<DemoLead[]>(INITIAL_LEADS);

  function advanceLead(id: string) {
    setLeads((curr) =>
      curr.map((lead) =>
        lead.id === id
          ? { ...lead, stageIndex: (lead.stageIndex + 1) % PIPELINE_STAGES.length }
          : lead,
      ),
    );
  }

  return (
    <div
      ref={rootRef}
      data-testid="demo-lead-inbox"
      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#FFFDF9] via-[#F7F4ED] to-[#ECE2D0] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Pipeline Stage Header */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#E9DDCC] pb-2 dark:border-border">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#101F3C] dark:text-foreground">
          <Inbox className="size-3 text-[#C69A43]" />
          Pipeline Stages
        </span>
        <div className="flex items-center gap-1">
          {PIPELINE_STAGES.map((stage) => (
            <span
              key={stage}
              className="rounded-full border border-[#E9DDCC] bg-white px-2 py-0.5 text-[9px] font-medium text-[#81786D] dark:border-border dark:bg-card"
            >
              {stage}
            </span>
          ))}
        </div>
      </div>

      {/* Lead Rows */}
      <div className="space-y-1.5">
        {leads.map((lead, idx) => {
          const stage = PIPELINE_STAGES[lead.stageIndex] ?? "New";
          return (
            <motion.div
              key={lead.id}
              initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
              animate={prefersReducedMotion || revealed ? { opacity: 1, x: 0 } : undefined}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.28, delay: idx * 0.06 }}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#E9DDCC] bg-white px-2.5 py-2 shadow-2xs dark:border-border dark:bg-card"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-[#101F3C] dark:text-foreground">
                  {lead.name}
                </p>
                <p className="truncate text-[9px] text-[#81786D]">
                  {lead.company} · {lead.source}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                    stage === "Converted"
                      ? "bg-[#245B48]/15 text-[#245B48] dark:text-emerald-400"
                      : stage === "Qualified"
                        ? "bg-[#C69A43]/20 text-[#8A5A1A] dark:text-[#E4C57A]"
                        : "bg-[#101F3C]/10 text-[#101F3C] dark:bg-secondary dark:text-foreground"
                  }`}
                >
                  {stage}
                </span>
                <button
                  type="button"
                  onClick={() => advanceLead(lead.id)}
                  aria-label={`Advance stage for ${lead.name}`}
                  className="inline-flex size-6 items-center justify-center rounded-md border border-[#E9DDCC] bg-[#F7F4ED] text-[#101F3C] transition hover:border-[#C69A43] dark:border-border dark:bg-secondary dark:text-foreground"
                >
                  <ArrowRight className="size-3" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
