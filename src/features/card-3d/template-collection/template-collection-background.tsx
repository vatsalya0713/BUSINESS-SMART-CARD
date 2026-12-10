"use client";

/**
 * Multi-layered Luxury Ivory Studio environment with sculptural architectural waves,
 * subtle champagne-gold hairline rims, soft studio radial lighting, and understated
 * corner botanical silhouettes behind the exhibition stage.
 */
export function TemplateCollectionBackground() {
  return (
    <div
      data-testid="template-collection-background"
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1: Warm Ivory & Soft Cream Studio Base Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 55% at 50% 42%, #FFFCF7 0%, #F8F2E9 56%, #EDE0CE 100%)",
        }}
      />

      {/* Layer 2 & 3: Architectural Sculptural Waves + Hairline Champagne Gold Curves */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="bsc-wave-cream" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF9F1" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#EDE0CE" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="bsc-wave-champagne" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5EAD9" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#FFF9F1" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="bsc-gold-hairline" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C69A43" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#D6AD63" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#A97936" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Left sweeping sculptural architectural ribbon */}
        <path
          d="M-60,180 C240,95 430,310 740,265 C1020,224 1230,90 1500,150 L1500,0 L-60,0 Z"
          fill="url(#bsc-wave-cream)"
        />
        <path
          d="M-40,565 C290,460 540,665 890,615 C1155,578 1320,455 1500,505 L1500,900 L-40,900 Z"
          fill="url(#bsc-wave-champagne)"
        />

        {/* Soft lower warm champagne plinth backdrop curve */}
        <path
          d="M0,715 C380,640 1050,645 1440,720 L1440,900 L0,900 Z"
          fill="#EFE3D2"
          opacity="0.48"
        />

        {/* Restrained champagne-gold architectural hairline contours */}
        <path
          d="M-40,210 C275,130 480,320 775,275 C1050,235 1240,120 1480,175"
          fill="none"
          stroke="url(#bsc-gold-hairline)"
          strokeWidth="1.25"
        />
        <path
          d="M-20,575 C320,475 565,672 905,620 C1165,580 1335,470 1480,515"
          fill="none"
          stroke="url(#bsc-gold-hairline)"
          strokeWidth="1.15"
        />
      </svg>

      {/* Layer 4: Soft Botanical Corner Leaves (Subtle Organic Depth Behind Content) */}
      <svg
        viewBox="0 0 260 260"
        className="absolute -top-6 -left-6 h-56 w-56 opacity-[0.14] blur-[1px] sm:h-72 sm:w-72"
      >
        <path
          d="M15,15 C85,20 140,72 165,148 C98,136 42,84 15,15 Z"
          fill="#A97936"
        />
        <path
          d="M18,75 C78,86 125,132 142,202 C82,190 36,140 18,75 Z"
          fill="#81786D"
        />
        <path
          d="M78,8 C138,24 185,72 204,132 C148,118 102,70 78,8 Z"
          fill="#C69A43"
        />
      </svg>

      <svg
        viewBox="0 0 260 260"
        className="absolute -right-8 -bottom-8 h-56 w-56 rotate-180 opacity-[0.13] blur-[1px] sm:h-72 sm:w-72"
      >
        <path
          d="M15,15 C85,20 140,72 165,148 C98,136 42,84 15,15 Z"
          fill="#A97936"
        />
        <path
          d="M25,85 C82,95 128,138 145,205 C88,194 42,146 25,85 Z"
          fill="#81786D"
        />
      </svg>
    </div>
  );
}
