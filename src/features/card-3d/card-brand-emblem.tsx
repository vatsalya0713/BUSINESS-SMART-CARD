"use client";

import type { Template3DLayoutVariant } from "./materials";

export interface TemplateBrandEmblemProps {
  variant: Template3DLayoutVariant;
  color: string;
  size?: number;
}

/**
 * Bespoke crisp vector brand crests crafted for each of the 16 physical card templates.
 * Designed to look like foil-stamped, debossed, or precision-printed stationery emblems.
 */
export function TemplateBrandEmblem({ variant, color, size = 32 }: TemplateBrandEmblemProps) {
  const strokeWidth = 1.65;

  switch (variant) {
    case "clinic-care-seal":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <circle cx="18" cy="18" r="15" stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
          <path
            d="M15.2 9.5h5.6v5.7h5.7v5.6h-5.7v5.7h-5.6v-5.7H9.5v-5.6h5.7V9.5Z"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        </svg>
      );

    case "noir-luxe-foil":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M18 4 31 18 18 32 5 18 18 4Z"
            stroke={color}
            strokeWidth="1.35"
          />
          <path
            d="M12 23V13l6 7 6-7v10"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "estate-prime-crest":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M6 16.5 18 7l12 9.5M9.5 15v13h17V15M15 28v-7h6v7"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="6" y1="28.5" x2="30" y2="28.5" stroke={color} strokeWidth="1.35" />
        </svg>
      );

    case "meridian-band":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <circle cx="18" cy="18" r="13.5" stroke={color} strokeWidth="1.35" />
          <ellipse cx="18" cy="18" rx="6.2" ry="13.5" stroke={color} strokeWidth="1.15" />
          <line x1="4.8" y1="18" x2="31.2" y2="18" stroke={color} strokeWidth="1.15" />
          <circle cx="18" cy="18" r="2.1" fill={color} />
        </svg>
      );

    case "aurora-prism":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <polygon
            points="18,4 30,11 30,25 18,32 6,25 6,11"
            stroke={color}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M12.2 24.5 18 10.5l5.8 14M14.4 20.2h7.2"
            stroke={color}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="7.5" r="1.1" fill={color} />
        </svg>
      );

    case "slate-precision":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M18 5 29 11.5v13L18 31 7 24.5v-13L18 5Z"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path d="M18 5v13l11 6.5M18 18 7 24.5" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" />
        </svg>
      );

    case "canvas-editorial":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <rect x="6" y="7" width="24" height="22" rx="2" stroke={color} strokeWidth="1.45" />
          <line x1="12" y1="7" x2="12" y2="29" stroke={color} strokeWidth="1.2" />
          <line x1="16" y1="14" x2="25" y2="14" stroke={color} strokeWidth="1.4" />
          <line x1="16" y1="19" x2="23" y2="19" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" />
        </svg>
      );

    case "scholar-archive":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M8 9.5c3.5 0 7 .9 10 2.7 3-1.8 6.5-2.7 10-2.7v17c-3.5 0-7 .9-10 2.7-3-1.8-6.5-2.7-10-2.7v-17Z"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <line x1="18" y1="12.2" x2="18" y2="29.2" stroke={color} strokeWidth="1.3" />
        </svg>
      );

    case "hearth-craft":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M18 6c-3 5-8 8.4-8 14.2a8 8 0 1 0 16 0C26 14.4 21 11 18 6Z"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M18 15.5c-1.5 2.3-3.2 3.8-3.2 6.2a3.2 3.2 0 1 0 6.4 0c0-2.4-1.7-3.9-3.2-6.2Z"
            stroke={color}
            strokeOpacity="0.65"
            strokeWidth="1.25"
          />
        </svg>
      );

    case "counsel-monogram":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <line x1="18" y1="6.5" x2="18" y2="28.5" stroke={color} strokeWidth={strokeWidth} />
          <line x1="9" y1="11.5" x2="27" y2="11.5" stroke={color} strokeWidth={strokeWidth} />
          <path
            d="m9 11.5-3.2 7.5h6.4L9 11.5ZM27 11.5l-3.2 7.5h6.4L27 11.5Z"
            stroke={color}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <line x1="12" y1="28.5" x2="24" y2="28.5" stroke={color} strokeWidth={strokeWidth} />
        </svg>
      );

    case "terminal-cli":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <rect x="5.5" y="7.5" width="25" height="21" rx="3.5" stroke={color} strokeWidth="1.45" />
          <path
            d="m11.5 14.5 4.2 3.5-4.2 3.5M18 21.5h6.5"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "ledger-vault":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M18 5.5 28.5 9.8v8.4c0 6.2-4.4 10.6-10.5 12.6C11.9 28.8 7.5 24.4 7.5 18.2V9.8L18 5.5Z"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <circle cx="18" cy="17.5" r="3.6" stroke={color} strokeWidth="1.35" />
        </svg>
      );

    case "studio-folio-frame":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M11 6v19h19M6 11h19v19"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="2.2" fill={color} />
        </svg>
      );

    case "zen-minimal":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M24.2 8.8A11.2 11.2 0 1 0 28.8 18"
            stroke={color}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="18" cy="18" r="2.1" fill={color} fillOpacity="0.6" />
        </svg>
      );

    case "verve-gradient":
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M7 22c3.5-8.5 8-12 11-4 3 8 7.5 4.5 11-4"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="27" cy="11" r="2" fill={color} />
        </svg>
      );

    case "atelier-couture":
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
          <path
            d="M18 4.2 31.8 18 18 31.8 4.2 18 18 4.2Z"
            stroke={color}
            strokeWidth="1.2"
          />
          <path
            d="M18 8.4 27.6 18 18 27.6 8.4 18 18 8.4Z"
            stroke={color}
            strokeOpacity="0.58"
            strokeWidth="0.95"
          />
          <path
            d="M13 22 18 10.5 23 22M14.8 18.4h6.4"
            stroke={color}
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="24.2" r="1.3" fill={color} />
        </svg>
      );
  }
}
