import { describe, expect, it } from "vitest";
import { TEMPLATE_CATEGORIES, TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { TEMPLATE_RENDERERS } from "@/features/templates/renderers";
import { resolveTokens } from "@/features/templates/tokens";

describe("template registry & tokens", () => {
  it("provides at least 15 distinct templates with unique ids and slugs", () => {
    expect(TEMPLATE_REGISTRY.length).toBeGreaterThanOrEqual(15);
    const ids = new Set(TEMPLATE_REGISTRY.map((t) => t.id));
    const slugs = new Set(TEMPLATE_REGISTRY.map((t) => t.slug));
    expect(ids.size).toBe(TEMPLATE_REGISTRY.length);
    expect(slugs.size).toBe(TEMPLATE_REGISTRY.length);
  });

  it("maps every registered template id to a dynamic renderer", () => {
    for (const tpl of TEMPLATE_REGISTRY) {
      expect(TEMPLATE_RENDERERS[tpl.id]).toBeDefined();
    }
  });

  it("covers all 13 template categories", () => {
    expect(TEMPLATE_CATEGORIES).toHaveLength(13);
  });

  it("merges card theme overrides onto template tokens", () => {
    const aurora = TEMPLATE_REGISTRY.find((t) => t.id === "aurora")!;
    const resolved = resolveTokens(aurora, { primaryColor: "#111827", radius: "none" });
    expect(resolved.primaryColor).toBe("#111827");
    expect(resolved.radius).toBe("none");
    expect(resolved.backgroundColor).toBe(aurora.tokens.backgroundColor);
  });
});
