"use client";

import { motion, type MotionValue } from "framer-motion";

import { cn } from "@/lib/utils";
import type { PhysicalCardAppearance } from "./materials";

/**
 * Reusable physical studio surface renderer: micro-paper/metal grain, 3-point softbox
 * lighting falloff, chamfered perimeter bevels, hairline inlay frame, and pointer specular glint.
 */
export function CardMaterialRenderer({
  appearance,
  specularBg,
  specularActive = false,
  roundedClass = "rounded-[18px]",
  insetRoundedClass = "rounded-[12px]",
  insetPaddingClass = "inset-[8px]",
  reducedMotion = false,
  className,
}: {
  appearance: PhysicalCardAppearance;
  specularBg?: MotionValue<string>;
  specularActive?: boolean;
  roundedClass?: string;
  insetRoundedClass?: string;
  insetPaddingClass?: string;
  reducedMotion?: boolean;
  className?: string;
}) {
  const { roughness, metallic } = appearance.materialConfig;
  const microOpacity = Math.max(0.32, Math.min(0.85, roughness * 0.85 + 0.15));
  const studioKeyOpacity = appearance.isDark ? 0.14 + metallic * 0.1 : 0.42 + (1 - roughness) * 0.18;

  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0", roundedClass, className)}>
      {/* Tactile stock grain / linen weave / brushed metal / velvet micro-texture */}
      <div
        className={cn("absolute inset-0", roundedClass)}
        style={{
          backgroundImage: `${appearance.microTextureUrl}, ${appearance.textureOverlay}`,
          backgroundRepeat: "repeat, no-repeat",
          opacity: microOpacity,
        }}
      />

      {/* Softbox 3-point studio lighting: upper-left key + subtle lower-right warm fill */}
      <div
        className={cn("absolute inset-0", roundedClass)}
        style={{
          backgroundImage: `radial-gradient(ellipse 88% 72% at 14% 8%, rgba(255,255,255,${studioKeyOpacity.toFixed(
            2,
          )}) 0%, rgba(255,255,255,0.03) 48%, transparent 72%), linear-gradient(150deg, rgba(255,250,240,0.08) 0%, transparent 45%, rgba(16,31,60,${
            appearance.isDark ? "0.24" : "0.05"
          }) 100%)`,
        }}
      />

      {/* Precision inlaid hairline frame (subtle letterpress / foil rule) */}
      <div
        className={cn("absolute border", insetPaddingClass, insetRoundedClass)}
        style={{ borderColor: appearance.innerBorderColor }}
      />

      {/* Chamfered perimeter bevel catchlight */}
      <div
        className={cn("absolute inset-0", roundedClass)}
        style={{
          boxShadow: `inset 1.5px 1.5px 0 ${appearance.edgeHighlightColor}66, inset -1.5px -1.5px 0 ${appearance.edgeColor}99, inset 0 0 0 1px ${appearance.innerBorderColor}`,
        }}
      />

      {/* Dynamic pointer-driven specular reflection (active only on hover/drag — never a static center hotspot) */}
      {!reducedMotion && specularBg && specularActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: appearance.materialConfig.reflectionStrength * 0.72 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={cn("absolute inset-0", roundedClass)}
          style={{
            backgroundImage: specularBg,
          }}
        />
      )}
    </div>
  );
}
