import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { TemplateRendererProps } from "./types";

function RendererFallback() {
  return (
    <div className="space-y-4 p-5" aria-busy="true">
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-lg" />
      <Skeleton className="h-28 w-full rounded-xl" />
    </div>
  );
}

/**
 * Trusted, registered template renderer registry.
 * Pages only fetch the JS chunk for the template(s) actually rendered.
 * User-supplied or admin-supplied arbitrary HTML/React code is never supported.
 */
export const TEMPLATE_RENDERERS: Record<string, ComponentType<TemplateRendererProps>> = {
  aurora: dynamic(() => import("./aurora"), { loading: () => <RendererFallback /> }),
  "noir-luxe": dynamic(() => import("./noir-luxe"), { loading: () => <RendererFallback /> }),
  meridian: dynamic(() => import("./meridian"), { loading: () => <RendererFallback /> }),
  "slate-pro": dynamic(() => import("./slate-pro"), { loading: () => <RendererFallback /> }),
  canvas: dynamic(() => import("./canvas"), { loading: () => <RendererFallback /> }),
  "clinic-care": dynamic(() => import("./clinic-care"), { loading: () => <RendererFallback /> }),
  "estate-prime": dynamic(() => import("./estate-prime"), { loading: () => <RendererFallback /> }),
  scholar: dynamic(() => import("./scholar"), { loading: () => <RendererFallback /> }),
  hearth: dynamic(() => import("./hearth"), { loading: () => <RendererFallback /> }),
  counsel: dynamic(() => import("./counsel"), { loading: () => <RendererFallback /> }),
  terminal: dynamic(() => import("./terminal"), { loading: () => <RendererFallback /> }),
  ledger: dynamic(() => import("./ledger"), { loading: () => <RendererFallback /> }),
  "studio-folio": dynamic(() => import("./studio-folio"), { loading: () => <RendererFallback /> }),
  zen: dynamic(() => import("./zen"), { loading: () => <RendererFallback /> }),
  verve: dynamic(() => import("./verve"), { loading: () => <RendererFallback /> }),
  atelier: dynamic(() => import("./atelier"), { loading: () => <RendererFallback /> }),
};

/** Major-version compatibility mapping for future template breaking revisions. */
const VERSIONED_RENDERER_OVERRIDES: Record<string, ComponentType<TemplateRendererProps>> = {};

export function getSupportedRendererKeys(): string[] {
  return Object.keys(TEMPLATE_RENDERERS);
}

/**
 * Safely resolve a registered key inside `TEMPLATE_RENDERERS` by template ID,
 * `baseRendererKey`, and template version. Unknown IDs or unsupported versions
 * fall back cleanly to `"aurora"`.
 */
export function resolveTemplateRendererKey(
  templateId: string,
  baseRendererKey?: string,
  version?: string,
): keyof typeof TEMPLATE_RENDERERS {
  const major = version?.split(".")[0];
  if (major) {
    const versionKey = `${baseRendererKey ?? templateId}@v${major}`;
    if (VERSIONED_RENDERER_OVERRIDES[versionKey]) {
      return baseRendererKey ?? templateId;
    }
  }
  if (baseRendererKey && TEMPLATE_RENDERERS[baseRendererKey]) {
    return baseRendererKey;
  }
  if (TEMPLATE_RENDERERS[templateId]) {
    return templateId;
  }
  return "aurora";
}

/**
 * Safely resolve a trusted React template renderer by template ID, `baseRendererKey`,
 * and template version. Unknown IDs or unsupported versions gracefully fall back to `aurora`
 * rather than crashing card rendering.
 */
export function resolveTemplateRenderer(
  templateId: string,
  baseRendererKey?: string,
  version?: string,
): ComponentType<TemplateRendererProps> {
  const major = version?.split(".")[0];
  if (major) {
    const versionKey = `${baseRendererKey ?? templateId}@v${major}`;
    if (VERSIONED_RENDERER_OVERRIDES[versionKey]) {
      return VERSIONED_RENDERER_OVERRIDES[versionKey];
    }
  }
  return TEMPLATE_RENDERERS[resolveTemplateRendererKey(templateId, baseRendererKey, version)];
}

export type { TemplateRendererProps };
