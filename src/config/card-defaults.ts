import type { CardSectionConfig, CardSectionType, WorkingHoursEntry } from "@/types";

export const ALL_SECTION_TYPES: CardSectionType[] = [
  "about",
  "contact",
  "social",
  "services",
  "products",
  "gallery",
  "portfolio",
  "testimonials",
  "location",
  "hours",
  "enquiry",
];

export function buildSections(visible: CardSectionType[], hidden: CardSectionType[] = []): CardSectionConfig[] {
  return [...visible.map((type) => ({ type, visible: true })), ...hidden.map((type) => ({ type, visible: false }))].map(
    (s) => ({ id: `sec_${s.type}`, ...s }),
  );
}

export function weekdayHours(
  open = "09:00",
  close = "18:00",
  saturday: [string, string] | null = ["10:00", "14:00"],
): WorkingHoursEntry[] {
  return [
    { day: "mon", open, close, closed: false },
    { day: "tue", open, close, closed: false },
    { day: "wed", open, close, closed: false },
    { day: "thu", open, close, closed: false },
    { day: "fri", open, close, closed: false },
    { day: "sat", open: saturday?.[0] ?? "00:00", close: saturday?.[1] ?? "00:00", closed: !saturday },
    { day: "sun", open: "00:00", close: "00:00", closed: true },
  ];
}

/** Curated default stock photography used when editors add starter gallery/portfolio/product items. */
export const DEFAULT_STOCK_MEDIA = {
  gallery: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&q=75&w=800&h=600&fit=crop",
  portfolio: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&q=75&w=800&h=540&fit=crop",
  product: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&q=75&w=600&h=400&fit=crop",
} as const;
