import type { TemplateCategory, TemplateCategoryOption } from "@/types";

export const TEMPLATE_CATEGORIES: TemplateCategoryOption[] = [
  { value: "minimal", label: "Minimal" },
  { value: "luxury", label: "Luxury" },
  { value: "corporate", label: "Corporate" },
  { value: "professional", label: "Professional" },
  { value: "creative", label: "Creative" },
  { value: "healthcare", label: "Healthcare" },
  { value: "real-estate", label: "Real Estate" },
  { value: "education", label: "Education" },
  { value: "hospitality", label: "Hospitality" },
  { value: "legal", label: "Legal" },
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "freelancer", label: "Freelancer" },
];

export function categoryLabel(c: TemplateCategory): string {
  return TEMPLATE_CATEGORIES.find((x) => x.value === c)?.label ?? c;
}
