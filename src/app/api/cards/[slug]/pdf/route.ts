import { siteConfig } from "@/config/site";
import { isValidOgSlug } from "@/lib/og/card-og";
import {
  computeCard3DPdfVersion,
  generate3DInteractiveCardPdf,
} from "@/lib/pdf/generate-card-3d-pdf";
import {
  computeCardPdfVersion,
  type CardPdfFormat,
  type CardPdfSide,
  generateInteractiveCardPdf,
} from "@/lib/pdf/generate-card-pdf";
import {
  computeCardFlipPdfVersion,
  generateFlipInteractiveCardPdf,
} from "@/lib/pdf/generate-flip-card-pdf";
import {
  computeLuxuryCardPdfVersion,
  generateLuxuryOnePageCardPdf,
  type LuxuryPdfLayout,
} from "@/lib/pdf/generate-luxury-card-pdf";
import { getServerServices } from "@/services/server";

type CardPdfMode = "luxury" | "flip" | "standard" | "3d";

function parseMode(raw: string | null): CardPdfMode {
  if (raw === "luxury") return "luxury";
  if (raw === "flip") return "flip";
  if (raw === "3d") return "3d";
  return "standard";
}

function parseLuxuryLayout(raw: string | null): LuxuryPdfLayout {
  return raw === "mobile" ? "mobile" : "desktop";
}

function resolvePublicRequestOrigin(request: Request): string {
  try {
    const reqUrl = new URL(request.url);
    const reqHost = reqUrl.hostname.toLowerCase();
    if (reqHost && reqHost !== "localhost" && reqHost !== "127.0.0.1") {
      return reqUrl.origin.replace(/\/+$/, "");
    }
  } catch {
    // Fall back to configured site URL
  }
  return siteConfig.url;
}

function parseSide(raw: string | null): CardPdfSide {
  if (raw === "front" || raw === "back" || raw === "complete") return raw;
  return "complete";
}

function parseFormat(raw: string | null): CardPdfFormat {
  return raw === "print" ? "print" : "digital";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidOgSlug(slug)) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const resolution = await getServerServices().cards.resolveSlug(slug);
    if (resolution.status === "not_found" || !resolution.card) {
      return new Response("Not Found", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const card = resolution.card;
    const reqUrl = new URL(request.url);
    const mode = parseMode(reqUrl.searchParams.get("mode"));
    const layout = parseLuxuryLayout(reqUrl.searchParams.get("layout"));
    const side = parseSide(reqUrl.searchParams.get("side"));
    const format = parseFormat(reqUrl.searchParams.get("format"));
    const forceDownload = reqUrl.searchParams.get("download") === "1";
    const requestedVersion = reqUrl.searchParams.get("v");
    const origin = resolvePublicRequestOrigin(request);

    const generated =
      mode === "luxury"
        ? await generateLuxuryOnePageCardPdf(card, { origin, layout, isDraft: false })
        : mode === "flip"
          ? await generateFlipInteractiveCardPdf(card, { origin, isDraft: false })
          : mode === "3d"
            ? await generate3DInteractiveCardPdf(card, { origin })
            : await generateInteractiveCardPdf(card, {
                origin,
                side,
                format,
              });

    const expectedVersion =
      mode === "luxury"
        ? computeLuxuryCardPdfVersion(card, layout)
        : mode === "flip"
          ? computeCardFlipPdfVersion(card)
          : mode === "3d"
            ? computeCard3DPdfVersion(card)
            : computeCardPdfVersion(card, side, format);
    const headers: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${generated.filename}"`,
      "X-Content-Type-Options": "nosniff",
    };

    if (card.visibility === "unlisted") {
      headers["Cache-Control"] = "public, max-age=300, s-maxage=3600, stale-while-revalidate=300";
      headers["X-Robots-Tag"] = "noindex, nofollow";
    } else if (requestedVersion === expectedVersion) {
      headers["Cache-Control"] = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";
    } else {
      headers["Cache-Control"] = "public, max-age=300, s-maxage=3600, stale-while-revalidate=300";
    }

    return new Response(Buffer.from(generated.bytes), {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error("[api/cards/pdf] failed to generate interactive card PDF", {
      slug,
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return new Response("Failed to generate business card PDF.", {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
