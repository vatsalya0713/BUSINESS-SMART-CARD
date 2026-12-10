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

  const baseX = isDesktop ? 242 : isTablet ? 148 : 38;
  const stepX = isDesktop ? 48 : isTablet ? 36 : 22;
  const baseY = isDesktop ? 26 : isTablet ? 21 : 18;
  const stepY = isDesktop ? 3.2 : isTablet ? 2.8 : 2.3;
  const baseZ = isDesktop ? 115 : isTablet ? 82 : 42;
  const stepZ = isDesktop ? 52 : isTablet ? 40 : 28;
  const baseRotateY = isDesktop ? -16 : isTablet ? -13 : -9;
  const rearRotateY = isDesktop ? -25 : isTablet ? -21 : -16;
  const scaleStep = isDesktop ? 0.022 : isTablet ? 0.025 : 0.03;

  if (slot === 0) {
    return {
      x: baseX,
      y: baseY,
      z: baseZ,
      rotateY: baseRotateY,
      rotateX: 2.5,
      rotateZ: 0,
      scale: 1,
    };
  }

  return {
    x: baseX - slot * stepX,
    y: baseY - slot * stepY,
    z: baseZ - slot * stepZ,
    rotateY: rearRotateY - Math.min(slot * 0.65, 6),
    rotateX: 2,
    rotateZ: 0,
    scale: Math.max(0.67, 1 - slot * scaleStep),
  };
}
