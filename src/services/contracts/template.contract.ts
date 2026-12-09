import type {
  TemplateCategory,
  TemplateCategoryOption,
  TemplateDefinition,
  TemplateTier,
} from "@/types";

export interface TemplateQuery {
  search?: string;
  category?: TemplateCategory | "all";
  tier?: TemplateTier | "all";
  sort?: "popular" | "newest" | "name";
  includeDrafts?: boolean;
}

export interface TemplateService {
  list(query?: TemplateQuery): Promise<TemplateDefinition[]>;
  getById(id: string, version?: string): Promise<TemplateDefinition | null>;
  getBySlug(slug: string): Promise<TemplateDefinition | null>;
  getCategories(): Promise<TemplateCategoryOption[]>;
  getFeatured(limit?: number): Promise<TemplateDefinition[]>;
  getAvailableForTenant(tenantId?: string): Promise<TemplateDefinition[]>;
}
