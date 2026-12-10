"use client";

/**
 * Physical 3D elliptical Calacatta white marble exhibition pedestal with layered
 * organic gray/taupe/gold veining, grounded ambient occlusion contact shadows for
 * the standing card parade, and sculpted champagne-gold metallic edge thickness.
 */
export function MarbleDisplayPlatform() {
  return (
    <div
      data-testid="marble-display-platform"
      aria-hidden
      className="pointer-events-none relative z-10 mx-auto -mt-10 w-full max-w-[1110px] px-2 select-none sm:-mt-12"
    >
      {/* Grounding floor ambient contact shadow on the warm ivory studio stage */}
      <div
        className="mx-auto h-9 w-[90%] translate-y-12 rounded-[100%] blur-md"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(16, 31, 60, 0.2) 0%, rgba(169, 121, 54, 0.13) 48%, transparent 80%)",
        }}
      />

      {/* Sculpted 3D Pedestal Slab */}
      <div className="relative mx-auto -mt-6 w-full">
        {/* Brushed champagne-gold metallic lower bezel giving realistic plinth thickness */}
        <div
          className="h-20 w-full rounded-[100%] pb-3 shadow-[0_24px_42px_-18px_rgba(16,31,60,0.3)] sm:h-24 sm:pb-3.5"
          style={{
            background:
              "linear-gradient(90deg, #8F6428 0%, #E7C882 20%, #C69A43 50%, #F1D99B 80%, #8F6428 100%)",
          }}
        >
          {/* Upper polished Calacatta white marble display surface */}
          <div
            className="relative h-full w-full overflow-hidden rounded-[100%] border border-[#FFFCF7]/95"
            style={{
              background:
                "radial-gradient(ellipse 76% 88% at 54% 38%, #FFFFFF 0%, #FAF6EF 45%, #EFE4D4 82%, #E2D1BA 100%)",
              boxShadow:
                "inset 0 2px 6px rgba(255, 255, 255, 0.96), inset 0 -5px 12px rgba(169, 121, 54, 0.16)",
            }}
          >
            {/* Rich organic Calacatta marble gray, taupe & warm gold mineral veins */}
            <svg
              viewBox="0 0 1100 140"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full opacity-60"
            >
              <path
                d="M45,105 C175,62 285,112 435,64 C565,24 685,78 825,42 C915,20 995,52 1065,36"
                fill="none"
                stroke="#A89F94"
                strokeOpacity="0.28"
                strokeWidth="2.1"
              />
              <path
                d="M95,48 C230,82 340,34 495,88 C640,132 765,64 930,94"
                fill="none"
                stroke="#81786D"
                strokeOpacity="0.22"
                strokeWidth="1.25"
              />
              <path
                d="M275,116 C420,84 555,118 710,78 C835,46 935,76 1020,58"
                fill="none"
                stroke="#C69A43"
                strokeOpacity="0.24"
                strokeWidth="1.1"
              />
              <path
                d="M170,96 C265,78 330,96 410,68"
                fill="none"
                stroke="#A97936"
                strokeOpacity="0.18"
                strokeWidth="0.9"
              />
            </svg>

            {/* Studio overhead center specular sheen beneath cards */}
            <div
              className="absolute inset-x-[14%] top-1 h-7 rounded-full opacity-75"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.94) 0%, transparent 76%)",
              }}
            />

            {/* Receding ambient occlusion strip under standing parade slots (back-left to front-right) */}
            <div
              data-testid="marble-parade-contact-shadow"
              className="absolute top-[22%] left-[12%] h-5 w-[68%] -rotate-[1.8deg] rounded-[100%] blur-[4px]"
              style={{
                background:
                  "linear-gradient(90deg, rgba(16,31,60,0.06) 0%, rgba(16,31,60,0.16) 45%, rgba(16,31,60,0.28) 84%, transparent 100%)",
              }}
            />

            {/* Crisp tight foreground contact shadow immediately underneath active front card */}
            <div
              className="hidden sm:block absolute top-[28%] left-[52%] h-4 w-[35%] rounded-[100%] blur-[3px]"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(16, 31, 60, 0.34) 0%, rgba(16, 31, 60, 0.14) 55%, transparent 82%)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
