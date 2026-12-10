import { publicCardUrl, siteConfig } from "@/config/site";
import { isValidOgSlug } from "@/lib/og/card-og";
import { sanitizePdfText } from "@/lib/pdf/generate-card-pdf";
import { buildVCard } from "@/lib/vcard";
import { getServerServices } from "@/services/server";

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

  const resolution = await getServerServices().cards.resolveSlug(slug);
  if (resolution.status === "not_found" || !resolution.card) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const card = resolution.card;
  const origin = resolvePublicRequestOrigin(request);
  const vcfContent = buildVCard(card, publicCardUrl(card.slug, origin));
  const safeBase = sanitizePdfText(card.profile.fullName || card.name || card.slug, 60)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const filename = `${safeBase || "Contact"}.vcf`;

  const headers: Record<string, string> = {
    "Content-Type": "text/vcard; charset=utf-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control":
      card.visibility === "unlisted"
        ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=300"
        : "public, max-age=300, s-maxage=3600, stale-while-revalidate=300",
  };

  if (card.visibility === "unlisted") {
    headers["X-Robots-Tag"] = "noindex, nofollow";
  }

  return new Response(vcfContent, { status: 200, headers });
}
