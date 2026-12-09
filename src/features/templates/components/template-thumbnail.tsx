import { TEMPLATE_FONTS } from "@/lib/fonts";
import type { TemplateDefinition } from "@/types";

/**
 * Miniature visual preview thumbnail rendered purely from a template's layout
 * and design tokens. Gives each of the 16 templates a distinct look at a glance.
 */
export function TemplateThumbnail({ template }: { template: TemplateDefinition }) {
  const t = template.tokens;
  const headingFont = TEMPLATE_FONTS[t.headingFont]?.family ?? TEMPLATE_FONTS.geist.family;
  const bodyFont = TEMPLATE_FONTS[t.bodyFont]?.family ?? TEMPLATE_FONTS.geist.family;

  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden border-b p-3 select-none"
      style={{
        backgroundColor: t.backgroundColor,
        color: t.textColor,
        borderColor: t.borderColor,
        fontFamily: bodyFont,
        background:
          t.backgroundStyle === "gradient"
            ? `linear-gradient(135deg, ${t.primaryColor}, ${t.accentColor})`
            : t.backgroundColor,
      }}
    >
      {/* Layout-specific miniature header */}
      <div
        className="mx-auto flex h-full max-w-[82%] flex-col overflow-hidden border shadow-xs"
        style={{
          backgroundColor: t.surfaceColor,
          borderColor: t.borderColor,
          borderRadius: t.radius === "none" ? "0px" : t.radius === "full" ? "1rem" : "0.625rem",
          borderWidth: t.borderStyle === "bold" ? "2px" : "1px",
          boxShadow: t.borderStyle === "bold" ? `3px 3px 0 0 ${t.borderColor}` : undefined,
        }}
      >
        {template.layout === "terminal" ? (
          <div className="flex items-center gap-1 border-b px-2.5 py-1.5" style={{ borderColor: t.borderColor }}>
            <span className="size-1.5 rounded-full bg-red-400" />
            <span className="size-1.5 rounded-full bg-amber-400" />
            <span className="size-1.5 rounded-full bg-emerald-400" />
            <span className="ml-auto text-[9px]" style={{ color: t.primaryColor }}>
              ~/card
            </span>
          </div>
        ) : (
          <div
            className="h-9 w-full shrink-0"
            style={{
              background:
                template.layout === "full-bleed-photo" || template.layout === "cover-centered"
                  ? `linear-gradient(135deg, ${t.primaryColor}, ${t.accentColor})`
                  : template.layout === "minimal-stack"
                    ? "transparent"
                    : t.primaryColor,
              borderBottom: template.layout === "minimal-stack" ? `1px solid ${t.borderColor}` : undefined,
            }}
          />
        )}

        <div className="flex flex-1 flex-col justify-between p-2.5">
          <div
            className={
              template.layout === "cover-centered" || template.layout === "card-stack" || template.layout === "editorial"
                ? "flex flex-col items-center text-center"
                : "flex items-center gap-2"
            }
          >
            <span
              className="size-6 shrink-0 rounded-full border-2"
              style={{
                backgroundColor: `color-mix(in oklab, ${t.primaryColor} 25%, ${t.surfaceColor})`,
                borderColor: t.surfaceColor,
              }}
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold leading-tight" style={{ fontFamily: headingFont }}>
                {template.name}
              </p>
              <p className="truncate text-[9px]" style={{ color: t.mutedTextColor }}>
                Digital Identity
              </p>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1">
            <span
              className="h-3.5 rounded-sm"
              style={{
                backgroundColor: t.primaryColor,
                borderRadius: t.buttonStyle === "pill" ? "9999px" : "3px",
              }}
            />
            <span
              className="h-3.5 rounded-sm border"
              style={{ borderColor: t.borderColor, borderRadius: t.buttonStyle === "pill" ? "9999px" : "3px" }}
            />
            <span
              className="h-3.5 rounded-sm border"
              style={{ borderColor: t.borderColor, borderRadius: t.buttonStyle === "pill" ? "9999px" : "3px" }}
            />
          </div>

          <div className="mt-2 space-y-1">
            <div className="h-1.5 w-4/5 rounded-full opacity-20" style={{ backgroundColor: t.textColor }} />
            <div className="h-1.5 w-3/5 rounded-full opacity-15" style={{ backgroundColor: t.textColor }} />
          </div>
        </div>
      </div>
    </div>
  );
}
