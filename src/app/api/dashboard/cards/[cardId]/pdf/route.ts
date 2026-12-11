import { siteConfig } from "@/config/site";
import { generate3DInteractiveCardPdf } from "@/lib/pdf/generate-card-3d-pdf";
import {
  type CardPdfFormat,
  type CardPdfSide,
  generateInteractiveCardPdf,
} from "@/lib/pdf/generate-card-pdf";
import { generateFlipInteractiveCardPdf } from "@/lib/pdf/generate-flip-card-pdf";
import {
  generateLuxuryOnePageCardPdf,
  type LuxuryPdfLayout,
} from "@/lib/pdf/generate-luxury-card-pdf";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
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

const CARD_ID_REGEX = /^[a-z0-9_-]{3,80}$/i;

function resolveRequestOrigin(request: Request): string {
  try {
    const reqUrl = new URL(request.url);
    const reqHost = reqUrl.hostname.toLowerCase();
    if (reqHost && reqHost !== "localhost" && reqHost !== "127.0.0.1") {
      return reqUrl.origin.replace(/\/+$/, "");
    }
  } catch {
    // Fallback to configured site URL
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
  context: { params: Promise<{ cardId: string }> },
) {
  const { cardId } = await context.params;
  if (!CARD_ID_REGEX.test(cardId)) {
    return new Response("Invalid card identifier", {
      status: 400,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const serverServices = getServerServices();
  if (isSupabaseProviderEnabled()) {
    const ctx = await serverServices.session.getCurrentContext();
    if (!ctx) {
      return new Response("Unauthorized", {
        status: 401,
        headers: { "Cache-Control": "private, no-store" },
      });
    }
  }

  const card = await serverServices.cards.getById(cardId);
  if (!card) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  try {
    const reqUrl = new URL(request.url);
    const mode = parseMode(reqUrl.searchParams.get("mode"));
    const layout = parseLuxuryLayout(reqUrl.searchParams.get("layout"));
    const side = parseSide(reqUrl.searchParams.get("side"));
    const format = parseFormat(reqUrl.searchParams.get("format"));
    const forceDownload = reqUrl.searchParams.get("download") !== "0";
    const origin = resolveRequestOrigin(request);

    const generated =
      mode === "luxury"
        ? await generateLuxuryOnePageCardPdf(card, {
            origin,
            layout,
            useCache: false,
            isDraft: card.status !== "published" || card.visibility === "private",
          })
        : mode === "flip"
          ? await generateFlipInteractiveCardPdf(card, {
              origin,
              useCache: false,
              isDraft: card.status !== "published" || card.visibility === "private",
            })
          : mode === "3d"
            ? await generate3DInteractiveCardPdf(card, {
                origin,
                useCache: false,
              })
            : await generateInteractiveCardPdf(card, {
                origin,
                side,
                format,
                useCache: false,
              });

    return new Response(Buffer.from(generated.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${generated.filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (err) {
    console.error("[api/dashboard/cards/pdf] failed to generate owner PDF", {
      cardId,
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return new Response("Failed to generate draft card PDF.", {
      status: 500,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
