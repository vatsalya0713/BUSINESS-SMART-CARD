"use client";

import { LuCircleHelp as HelpCircle } from "react-icons/lu";
import { useMemo, useState } from "react";

import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { MARKETING_FAQS } from "@/mocks/marketing";

export function FaqClient() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const categories = useMemo(() => ["all", ...Array.from(new Set(MARKETING_FAQS.map((f) => f.category)))], []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MARKETING_FAQS.filter((f) => category === "all" || f.category === category).filter(
      (f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q),
    );
  }, [search, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search questions…" />
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                category === c ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={HelpCircle} title="No matching questions" description="Try another search term or contact our support team." />
      ) : (
        <Accordion type="single" collapsible className="rounded-2xl border bg-card px-5">
          {filtered.map((item, idx) => (
            <AccordionItem key={item.q} value={`faq-${idx}`}>
              <AccordionTrigger className="text-left text-sm font-medium">{item.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
}
