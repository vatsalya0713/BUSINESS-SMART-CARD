"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuLanguages as Languages } from "react-icons/lu";

const TRANSLATION_PREVIEWS = [
  {
    id: "en",
    label: "English",
    bio: "Helping fast-growing founders launch conversion-ready digital products across India.",
    followup: "Hi Siddharth, great meeting today — here is my Business Smart Card & sprint deck.",
  },
  {
    id: "hi",
    label: "हिन्दी",
    bio: "तेज़ी से बढ़ते स्टार्टअप्स के लिए आधुनिक डिजिटल उत्पाद और ब्रांड अनुभव डिज़ाइन करना।",
    followup: "नमस्ते सिद्धार्थ, आज मिलकर खुशी हुई — मेरा स्मार्ट बिजनेस कार्ड यहाँ देखें।",
  },
  {
    id: "es",
    label: "Español",
    bio: "Ayudando a empresas en crecimiento a diseñar productos digitales de alto impacto.",
    followup: "Hola Siddharth, un gusto saludarte — te comparto mi tarjeta inteligente.",
  },
] as const;

export function AIAssistantPreview() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [langId, setLangId] = useState<(typeof TRANSLATION_PREVIEWS)[number]["id"]>("en");

  const active = TRANSLATION_PREVIEWS.find((item) => item.id === langId) ?? TRANSLATION_PREVIEWS[0];

  return (
    <div
      data-testid="demo-ai-assistant"
      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#FFFDF9] via-[#F7F4ED] to-[#ECE2D0] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Header + Language Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#101F3C] dark:text-foreground">
          <Languages className="size-3.5 text-[#C69A43]" />
          Coming Soon Preview
        </span>

        <div className="flex items-center gap-1">
          <Languages className="size-3 text-[#81786D]" />
          {TRANSLATION_PREVIEWS.map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => setLangId(lang.id)}
              className={`rounded-full border px-2 py-0.5 text-[9.5px] font-medium transition ${
                langId === lang.id
                  ? "border-[#101F3C] bg-[#101F3C] text-white dark:border-[#C69A43] dark:bg-[#C69A43] dark:text-[#101F3C]"
                  : "border-[#E9DDCC] bg-white text-[#252525] hover:border-[#C69A43] dark:border-border dark:bg-card dark:text-foreground"
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* Simulated Draft Cards */}
      <motion.div
        key={active.id}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22 }}
        className="space-y-2 rounded-lg border border-[#E9DDCC] bg-white p-2.5 dark:border-border dark:bg-card"
      >
        <div>
          <p className="text-[8.5px] font-semibold uppercase tracking-wider text-[#C69A43]">
            Bio &amp; Translation Draft
          </p>
          <p className="mt-0.5 text-[10.5px] leading-snug text-[#101F3C] dark:text-foreground">
            {active.bio}
          </p>
        </div>
        <div className="border-t border-[#E9DDCC]/80 pt-1.5 dark:border-border">
          <p className="text-[8.5px] font-semibold uppercase tracking-wider text-[#81786D]">
            Follow-up Suggestion
          </p>
          <p className="mt-0.5 text-[10px] leading-snug text-[#252525]/85 dark:text-muted-foreground">
            {active.followup}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
