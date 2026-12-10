"use client";

import { motion, type MotionValue } from "framer-motion";

import { cn } from "@/lib/utils";
import type { PhysicalCardAppearance } from "./materials";

/**
 * Reusable physical surface texture, chamfered inner rim, and directional
 * specular reflection renderer for 3D business cards.
 */
export function CardMaterialRenderer({
  appearance,
  specularBg,
  roundedClass = "rounded-[18px]",
  insetRoundedClass = "rounded-[13px]",
  insetPaddingClass = "inset-[7px]",
  reducedMotion = false,
  className,
}: {
  appearance: PhysicalCardAppearance;
  specularBg?: MotionValue<string>;
  roundedClass?: string;
  insetRoundedClass?: string;
  insetPaddingClass?: string;
  reducedMotion?: boolean;
  className?: string;
}) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0", roundedClass, className)}>
      {/* Micro-weave / brushed grain / foil texture */}
      <div
        className={cn("absolute inset-0", roundedClass)}
        style={{ backgroundImage: appearance.textureOverlay }}
      />
      {/* Hairline embossed inlay frame */}
      <div
        className={cn("absolute border", insetPaddingClass, insetRoundedClass)}
        style={{ borderColor: appearance.innerBorderColor }}
      />
      {/* Chamfered beveled edge reflection */}
      <div
        className={cn("absolute inset-0", roundedClass)}
        style={{
          boxShadow: `inset 1px 1px 0 ${appearance.edgeHighlightColor}66, inset -1px -1px 0 ${appearance.edgeColor}99`,
        }}
      />
      {/* Dynamic pointer specular glint */}
      {!reducedMotion && specularBg && (
        <motion.div
          className={cn("absolute inset-0 mix-blend-soft-light", roundedClass)}
          style={{ backgroundImage: specularBg }}
        />
      )}
    </div>
  );
}
