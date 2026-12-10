import { TEMPLATE_CATEGORIES, TEMPLATE_REGISTRY } from "@/features/templates/registry";
import type { TemplateService } from "@/services/contracts/template.contract";
import type { TemplateDefinition } from "@/types";

const clone = <T,>(v: T): T => structuredClone(v);

/**
 * Trusted static React template catalog implementation (`TemplateService`).
 * Contains zero mock user/card data — templates remain trusted registered code modules.
 */
export const staticTemplateService: TemplateService = {
  async list(query = {}) {
    const {
      search,
      category = "all",
      tier = "all",
      sort = "popular",
      includeDrafts = false,
    } = query;
    const q = search?.trim().toLowerCase();
    const items = TEMPLATE_REGISTRY.filter((t) => includeDrafts || t.status === "published")
      .filter((t) => category === "all" || t.category === category)
      .filter((t) => tier === "all" || t.tier === tier)
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.category.includes(q) ||
          t.preview.tags.some((tag) => tag.toLowerCase().includes(q)),
      );
    return clone(
      [...items].sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name)
          : sort === "newest"
            ? b.createdAt.localeCompare(a.createdAt)
            : b.popularity - a.popularity,
      ),
    );
  },

  async getBySlug(slug) {
    const found = TEMPLATE_REGISTRY.find((t) => t.slug === slug) ?? null;
    return clone(found);
  },

  async getById(id, version) {
    const exact = version
      ? TEMPLATE_REGISTRY.find((t) => t.id === id && t.version === version)
      : undefined;
    const fallback = exact ?? TEMPLATE_REGISTRY.find((t) => t.id === id) ?? null;
    return clone(fallback);
  },

  async getCategories() {
    return clone(TEMPLATE_CATEGORIES);
  },

  async getFeatured(limit = 6) {
    return clone(
      TEMPLATE_REGISTRY.filter((t) => t.status === "published")
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, limit),
    );
  },

  async getAvailableForTenant(): Promise<TemplateDefinition[]> {
    return clone(TEMPLATE_REGISTRY.filter((t) => t.status === "published"));
  },
};
