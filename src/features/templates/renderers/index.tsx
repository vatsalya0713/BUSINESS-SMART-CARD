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
 * Lazy-loaded template renderer registry.
 * Pages only fetch the bundle for the template(s) actually rendered.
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

export type { TemplateRendererProps };
