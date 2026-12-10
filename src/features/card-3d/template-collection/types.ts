import type { resolveTokens } from "@/features/templates/tokens";
import type { resolvePhysicalCardAppearance } from "../materials";
import type { CardPublicView, TemplateDefinition, TemplateTier } from "@/types";

export type TierFilter = "all" | TemplateTier;
export type ViewportBand = "desktop" | "tablet" | "mobile";

export interface PreparedTemplateEntry {
  tpl: TemplateDefinition;
  card: CardPublicView;
  tokens: ReturnType<typeof resolveTokens>;
  appearance: ReturnType<typeof resolvePhysicalCardAppearance>;
}

export interface RecyclingState {
  id: string;
  dir: "to-back" | "to-front";
  seq: number;
}

export const WHEEL_TRIGGER_THRESHOLD = 28;
export const WHEEL_COOLDOWN_MS = 260;
export const SWIPE_RIGHT_THRESHOLD = 45;
export const SWIPE_LEFT_THRESHOLD = -50;
export const SWIPE_UP_THRESHOLD = -40;
export const INSTANT_SWIPE_RIGHT = 72;
export const INSTANT_SWIPE_LEFT = -76;
export const INSTANT_SWIPE_UP = -62;

/** Compute target 3D slot coordinates for cards standing on the marble exhibition pedestal. */
export function getSlotGeometry(slot: number, band: ViewportBand) {
  const isDesktop = band === "desktop";
  const isTablet = band === "tablet";

  const baseX = isDesktop ? 235 : isTablet ? 145 : 38;
  const stepX = isDesktop ? 48 : isTablet ? 36 : 22;
  const baseY = isDesktop ? 24 : isTablet ? 20 : 18;
  const stepY = isDesktop ? 3.5 : isTablet ? 3 : 2.5;
  const baseZ = isDesktop ? 110 : isTablet ? 80 : 40;
  const stepZ = isDesktop ? 52 : isTablet ? 40 : 28;
  const baseRotateY = isDesktop ? -14 : isTablet ? -12 : -8;
  const rearRotateY = isDesktop ? -22 : isTablet ? -19 : -15;
  const scaleStep = isDesktop ? 0.022 : isTablet ? 0.025 : 0.03;

  if (slot === 0) {
    return {
      x: baseX,
      y: baseY,
      z: baseZ,
      rotateY: baseRotateY,
      rotateX: 3,
      rotateZ: 0,
      scale: 1,
    };
  }

  return {
    x: baseX - slot * stepX,
    y: baseY - slot * stepY,
    z: baseZ - slot * stepZ,
    rotateY: rearRotateY - Math.min(slot * 0.7, 6),
    rotateX: 2,
    rotateZ: 0,
    scale: Math.max(0.66, 1 - slot * scaleStep),
  };
}
