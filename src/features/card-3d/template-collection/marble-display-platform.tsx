"use client";

/**
 * Physical 3D elliptical Calacatta white marble exhibition pedestal with natural veining,
 * sculpted champagne-gold metallic edge thickness, and soft warm studio floor shadow.
 */
export function MarbleDisplayPlatform() {
  return (
    <div
      data-testid="marble-display-platform"
      aria-hidden
      className="pointer-events-none relative z-10 mx-auto -mt-6 w-full max-w-[1090px] px-2 select-none sm:-mt-7"
    >
      {/* Grounding floor ambient contact shadow */}
      <div
        className="mx-auto h-8 w-[88%] translate-y-6 rounded-[100%] blur-md"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(16, 31, 60, 0.16) 0%, rgba(169, 121, 54, 0.11) 45%, transparent 78%)",
        }}
      />

      {/* Sculpted 3D Pedestal Slab */}
      <div className="relative mx-auto -mt-5 w-full">
        {/* Physical champagne-gold metallic lower bezel giving realistic plinth thickness */}
        <div
          className="h-14 w-full rounded-[100%] pb-2.5 shadow-[0_20px_36px_-18px_rgba(16,31,60,0.28)] sm:h-16 sm:pb-3"
          style={{
            background:
              "linear-gradient(90deg, #9A6D30 0%, #E7C882 22%, #C69A43 50%, #EED492 78%, #9A6D30 100%)",
          }}
        >
          {/* Upper polished Calacatta white marble display surface */}
          <div
            className="relative h-full w-full overflow-hidden rounded-[100%] border border-[#FFFCF7]/90"
            style={{
              background:
                "radial-gradient(ellipse 72% 85% at 58% 38%, #FFFFFF 0%, #FBF7F0 48%, #EFE4D4 86%, #E5D6C1 100%)",
              boxShadow:
                "inset 0 2px 6px rgba(255, 255, 255, 0.95), inset 0 -4px 10px rgba(169, 121, 54, 0.14)",
            }}
          >
            {/* Subtle Calacatta gold & taupe natural marble veins */}
            <svg
              viewBox="0 0 1000 120"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full opacity-45"
            >
              <path
                d="M70,88 C195,52 290,94 420,56 C540,22 650,68 785,38 C860,22 925,46 965,34"
                fill="none"
                stroke="#C69A43"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />
              <path
                d="M140,36 C260,64 340,24 475,72 C610,115 735,54 890,82"
                fill="none"
                stroke="#81786D"
                strokeOpacity="0.22"
                strokeWidth="0.95"
              />
              <path
                d="M310,98 C445,74 560,104 690,72"
                fill="none"
                stroke="#A97936"
                strokeOpacity="0.18"
                strokeWidth="0.8"
              />
            </svg>

            {/* Studio overhead center specular reflection beneath cards */}
            <div
              className="absolute inset-x-[12%] top-1 h-5 rounded-full opacity-65"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.9) 0%, transparent 75%)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
