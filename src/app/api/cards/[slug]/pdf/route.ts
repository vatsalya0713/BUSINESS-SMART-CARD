import { siteConfig } from "@/config/site";
import { isValidOgSlug } from "@/lib/og/card-og";
import {
  computeCard3DPdfVersion,
  generate3DInteractiveCardPdf,
} from "@/lib/pdf/generate-card-3d-pdf";
import {
  type CardPdfFormat,
  type CardPdfSide,
  computeCardPdfVersion,
  generateInteractiveCardPdf,
} from "@/lib/pdf/generate-card-pdf";
import { getServerServices } from "@/services/server";

type CardPdfMode = "standard" | "3d";

function parseMode(raw: string | null): CardPdfMode {
  return raw === "3d" ? "3d" : "standard";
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
    const side = parseSide(reqUrl.searchParams.get("side"));
    const format = parseFormat(reqUrl.searchParams.get("format"));
    const forceDownload = reqUrl.searchParams.get("download") === "1";
    const requestedVersion = reqUrl.searchParams.get("v");
    const origin = resolvePublicRequestOrigin(request);

    const generated =
      mode === "3d"
        ? await generate3DInteractiveCardPdf(card, { origin })
        : await generateInteractiveCardPdf(card, {
            origin,
            side,
            format,
          });

    const expectedVersion =
      mode === "3d" ? computeCard3DPdfVersion(card) : computeCardPdfVersion(card, side, format);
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
