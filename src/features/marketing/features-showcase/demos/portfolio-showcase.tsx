"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuBriefcase as Briefcase, LuQuote as Quote, LuStar as Star } from "react-icons/lu";

const PORTFOLIO_ITEMS = [
  {
    id: "srv-1",
    category: "Flagship Service",
    title: "Product Design Sprint",
    price: "₹75,000",
    summary: "2-week zero-to-one UX system & prototype handoff",
  },
  {
    id: "srv-2",
    category: "Featured Package",
    title: "Enterprise Brand Identity",
    price: "₹1,50,000",
    summary: "Complete visual guidelines, NFC card design & deck",
  },
  {
    id: "srv-3",
    category: "Advisory",
    title: "Architecture Audit",
    price: "₹45,000",
    summary: "Security, conversion & mobile performance review",
  },
] as const;

export function PortfolioShowcase() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeId, setActiveId] = useState<string>(PORTFOLIO_ITEMS[0].id);

  return (
    <div
      data-testid="demo-portfolio-showcase"
      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#F7F4ED] via-[#FFFDF9] to-[#EDE3D2] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Fanned interactive service / pricing cards */}
      <div className="grid gap-2 sm:grid-cols-3">
        {PORTFOLIO_ITEMS.map((item) => {
          const isSelected = item.id === activeId;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              whileHover={prefersReducedMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.18 }}
              className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                isSelected
                  ? "border-[#C69A43] bg-[#101F3C] text-white shadow-sm dark:border-[#C69A43]"
                  : "border-[#E9DDCC] bg-white text-[#101F3C] hover:border-[#C69A43]/70 dark:border-border dark:bg-card dark:text-foreground"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[8.5px] font-semibold uppercase tracking-wider ${
                      isSelected ? "text-[#E4C57A]" : "text-[#81786D]"
                    }`}
                  >
                    {item.category}
                  </span>
                  <Briefcase className={`size-3 ${isSelected ? "text-[#E4C57A]" : "text-[#C69A43]"}`} />
                </div>
                <p className="mt-1 text-[11px] font-semibold leading-tight">{item.title}</p>
                <p
                  className={`mt-1 line-clamp-2 text-[9px] leading-snug ${
                    isSelected ? "text-slate-300" : "text-[#81786D]"
                  }`}
                >
                  {item.summary}
                </p>
              </div>
              <p className={`mt-2 font-mono text-[11px] font-bold ${isSelected ? "text-[#E4C57A]" : "text-[#101F3C] dark:text-gold-light"}`}>
                {item.price}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Verified Testimonial Strip */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E9DDCC] bg-white/90 px-3 py-1.5 text-[10px] dark:border-border dark:bg-card">
        <span className="flex min-w-0 items-center gap-1.5 text-[#252525] dark:text-foreground">
          <Quote className="size-3 shrink-0 text-[#C69A43]" />
          <span className="truncate italic">&ldquo;Clients browse our catalogue before calling.&rdquo;</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#C69A43]">
          <Star className="size-2.5 fill-[#C69A43]" /> 4.9
        </span>
      </div>
    </div>
  );
}
