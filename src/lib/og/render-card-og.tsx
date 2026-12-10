import { ImageResponse } from "next/og";
import QRCode from "qrcode";

import { publicCardUrl, siteConfig } from "@/config/site";
import { initials } from "@/lib/format";
import {
  type CardOgSide,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  computeCardOgVersion,
  getSafeOgImageAssetUrl,
  isValidOgSlug,
  resolveOgTemplatePalette,
  truncateOgText,
} from "@/lib/og/card-og";
import { isValidEmail, normalisePhone, prettyUrl, toSafeWebUrl } from "@/lib/safe-url";
import { getServerServices } from "@/services/server";

const MAX_ASSET_BYTES = 1_572_864;
const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/jpg"]);

async function fetchSafeImageDataUri(rawUrl?: string): Promise<string | null> {
  const safeUrl = getSafeOgImageAssetUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const res = await fetch(safeUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return null;

    const rawType = (res.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
    if (!rawType || !ALLOWED_IMAGE_MIME.has(rawType)) return null;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_ASSET_BYTES) return null;

    const mime = rawType === "image/jpg" ? "image/jpeg" : rawType;
    return `data:${mime};base64,${Buffer.from(buffer).toString("base64")}`;
  } catch {
    return null;
  }
}

async function generateCardQrDataUri(slug: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(publicCardUrl(slug), {
      width: 220,
      margin: 1,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });
  } catch {
    return null;
  }
}

function renderFallbackOgImage(cacheControl = "public, max-age=60"): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px",
          background: "linear-gradient(135deg, #FAF6EE 0%, #EFE4D1 55%, #E4D5BC 100%)",
          color: "#101F3C",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#101F3C",
              color: "#C69A43",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            B
          </div>
          <span style={{ fontSize: "24px", fontWeight: 700, color: "#101F3C" }}>
            {siteConfig.name}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "48px 56px",
            borderRadius: "28px",
            background: "linear-gradient(135deg, #101F3C 0%, #19305C 100%)",
            border: "2px solid #C69A43",
            color: "#FAF6EE",
            gap: "14px",
          }}
        >
          <span style={{ fontSize: "18px", letterSpacing: "0.18em", color: "#E5C158" }}>
            DIGITAL BUSINESS IDENTITY
          </span>
          <span style={{ fontSize: "48px", fontWeight: 700 }}>
            Your Business Identity. One Smart Card.
          </span>
          <span style={{ fontSize: "22px", color: "#CBD5E1" }}>
            View digital profile, save contact, and connect instantly.
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", color: "#5C5346" }}>
          <span>Digital Business Card</span>
          <span style={{ color: "#101F3C", fontWeight: 600 }}>Business Smart Card</span>
        </div>
      </div>
    ),
    {
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      headers: {
        "Cache-Control": cacheControl,
      },
    },
  );
}

function NfcIcon({ color }: { color: string }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 8.32a7.43 7.43 0 0 1 0 7.36" />
      <path d="M9.46 6.21a11.76 11.76 0 0 1 0 11.58" />
      <path d="M12.91 4.1a16.1 16.1 0 0 1 0 15.8" />
      <path d="M16.37 2a20.16 20.16 0 0 1 0 20" />
    </svg>
  );
}

function formatSocialBadge(platform: string): string {
  return platform.charAt(0).toUpperCase() + platform.slice(1);
}

export async function renderCardOgResponse(
  request: Request,
  slug: string,
  explicitSide?: CardOgSide,
): Promise<Response> {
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
    const requestUrl = new URL(request.url);
    const side: CardOgSide =
      explicitSide ?? (requestUrl.searchParams.get("side") === "back" ? "back" : "front");

    const palette = resolveOgTemplatePalette(card);
    const fullName =
      truncateOgText(card.profile.fullName, 40) ||
      truncateOgText(card.name, 40) ||
      "Digital Business Card";
    const designation = truncateOgText(card.profile.designation, 56);
    const companyName =
      truncateOgText(card.business.companyName, 44) || "Independent Professional";
    const tagline = truncateOgText(card.business.tagline, 76);
    const avatarInitials = initials(fullName) || "BC";
    const companyInitials = initials(companyName) || "B";

    const expectedVersion = computeCardOgVersion(card, side);
    const requestedVersion = requestUrl.searchParams.get("v");

    const headers: Record<string, string> = {};
    if (card.visibility === "unlisted") {
      headers["Cache-Control"] = "public, max-age=300, s-maxage=3600, stale-while-revalidate=300";
      headers["X-Robots-Tag"] = "noindex, nofollow";
    } else if (requestedVersion === expectedVersion) {
      headers["Cache-Control"] = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";
    } else {
      headers["Cache-Control"] = "public, max-age=300, s-maxage=3600, stale-while-revalidate=300";
    }

    if (side === "back") {
      const qrDataUri = await generateCardQrDataUri(card.slug);

      const safePhone = normalisePhone(card.contact.phone) ? truncateOgText(card.contact.phone, 28) : "";
      const safeWa = normalisePhone(card.contact.whatsapp) ? truncateOgText(card.contact.whatsapp, 28) : "";
      const safeEmail = isValidEmail(card.contact.email) ? truncateOgText(card.contact.email, 42) : "";
      const safeWeb = toSafeWebUrl(card.contact.website) ? truncateOgText(prettyUrl(card.contact.website), 38) : "";
      const safeAddress = truncateOgText(card.contact.address, 48);
      const safeSocials = card.socials
        .filter((s) => Boolean(toSafeWebUrl(s.url)))
        .slice(0, 4)
        .map((s) => formatSocialBadge(s.platform));

      const contactRows = [
        safePhone ? { label: "Phone", value: safePhone, accent: palette.accentColor } : null,
        safeWa ? { label: "WhatsApp", value: safeWa, accent: "#34D399" } : null,
        safeEmail ? { label: "Email", value: safeEmail, accent: palette.accentColor } : null,
        safeWeb ? { label: "Website", value: safeWeb, accent: palette.accentColor } : null,
        safeAddress ? { label: "Address", value: safeAddress, accent: palette.accentColor } : null,
      ].filter((item): item is { label: string; value: string; accent: string } => Boolean(item));

      return new ImageResponse(
        (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "38px 64px",
              background: "linear-gradient(135deg, #FAF6EE 0%, #F1E8D7 52%, #E8DCC7 100%)",
              color: "#101F3C",
              fontFamily: "sans-serif",
            }}
          >
            {/* Top Studio Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "9px",
                    background: "#101F3C",
                    color: "#C69A43",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "18px",
                    fontWeight: 700,
                  }}
                >
                  B
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "20px", fontWeight: 700, color: "#101F3C", lineHeight: 1.15 }}>
                    {siteConfig.name}
                  </span>
                  <span style={{ fontSize: "12px", letterSpacing: "0.14em", color: "#8A661F", fontWeight: 600 }}>
                    {fullName.toUpperCase()}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 16px",
                  borderRadius: "999px",
                  background: "rgba(255, 255, 255, 0.78)",
                  border: "1px solid #DECAA8",
                  fontSize: "14px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: "#101F3C",
                }}
              >
                <span>{`BACK SIDE · ${palette.editionLabel}`}</span>
              </div>
            </div>

            {/* Center Physical Card Back Surface */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                width: "100%",
              }}
            >
              <div
                style={{
                  width: "960px",
                  height: "412px",
                  borderRadius: "28px",
                  background: palette.cardBg,
                  border: `2px solid ${palette.borderColor}`,
                  boxShadow: "0 28px 64px rgba(16, 31, 60, 0.22)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  overflow: "hidden",
                }}
              >
                {/* Top Metallic Accent Bar */}
                <div
                  style={{
                    width: "100%",
                    height: "7px",
                    background: palette.accentColor,
                    display: "flex",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    flex: 1,
                    padding: "26px 44px 24px 44px",
                  }}
                >
                  {/* Back Header Row */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderBottom: `1px solid ${palette.borderColor}`,
                      paddingBottom: "14px",
                      width: "100%",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "20px",
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        color: palette.accentColor,
                      }}
                    >
                      {companyName.toUpperCase()}
                    </span>
                    <NfcIcon color={palette.accentColor} />
                  </div>

                  {/* Back Main Split Body: QR Plate + Validated Public Contacts */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "36px",
                      width: "100%",
                    }}
                  >
                    {/* QR Box */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <div
                        style={{
                          width: "176px",
                          height: "176px",
                          borderRadius: "18px",
                          background: "#FFFFFF",
                          border: `2px solid ${palette.borderColor}`,
                          padding: "10px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {qrDataUri ? (
                          // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse img element
                          <img
                            src={qrDataUri}
                            alt={`QR code for ${fullName}`}
                            width={154}
                            height={154}
                            style={{ width: "154px", height: "154px" }}
                          />
                        ) : (
                          <span style={{ fontSize: "16px", fontWeight: 700, color: "#101F3C" }}>QR</span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          letterSpacing: "0.16em",
                          color: palette.mutedColor,
                        }}
                      >
                        SCAN TO CONNECT
                      </span>
                    </div>

                    {/* Contact Details Matrix */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        flex: 1,
                      }}
                    >
                      {contactRows.length > 0 ? (
                        contactRows.slice(0, 4).map((row) => (
                          <div
                            key={row.label}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "14px",
                            }}
                          >
                            <span
                              style={{
                                width: "110px",
                                fontSize: "14px",
                                fontWeight: 700,
                                letterSpacing: "0.08em",
                                color: row.accent,
                              }}
                            >
                              {row.label.toUpperCase()}
                            </span>
                            <span
                              style={{
                                fontSize: "21px",
                                fontWeight: 500,
                                color: palette.textColor,
                              }}
                            >
                              {row.value}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          <span style={{ fontSize: "26px", fontWeight: 700, color: palette.textColor }}>
                            {fullName}
                          </span>
                          <span style={{ fontSize: "18px", color: palette.mutedColor }}>
                            Scan QR code or open the link to connect and save contact.
                          </span>
                        </div>
                      )}

                      {safeSocials.length > 0 && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginTop: "6px",
                          }}
                        >
                          {safeSocials.map((label) => (
                            <div
                              key={label}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                padding: "5px 12px",
                                borderRadius: "999px",
                                background: palette.badgeBg,
                                border: `1px solid ${palette.borderColor}`,
                                color: palette.badgeText,
                                fontSize: "13px",
                                fontWeight: 600,
                              }}
                            >
                              <span>{label}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Back Footer Strip */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderTop: `1px solid ${palette.borderColor}`,
                      paddingTop: "14px",
                      width: "100%",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "17px",
                        color: palette.mutedColor,
                        letterSpacing: "0.04em",
                      }}
                    >
                      {`/${card.slug}`}
                    </span>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        padding: "6px 14px",
                        borderRadius: "999px",
                        background: palette.badgeBg,
                        color: palette.badgeText,
                        fontSize: "14px",
                        fontWeight: 600,
                      }}
                    >
                      <span>WhatsApp · Call · Email · Save Contact</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Studio Strip */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                fontSize: "17px",
                color: "#5C5346",
              }}
            >
              <span style={{ fontWeight: 600, color: "#101F3C" }}>
                Open Link to Flip 3D Card &amp; Connect Instantly
              </span>
              <span style={{ color: "#8A661F", fontWeight: 600 }}>
                Verified Digital Card
              </span>
            </div>
          </div>
        ),
        {
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          headers,
        },
      );
    }

    const [avatarDataUri, logoDataUri] = await Promise.all([
      fetchSafeImageDataUri(card.profile.photoUrl),
      fetchSafeImageDataUri(card.business.logoUrl),
    ]);

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "38px 64px",
            background: "linear-gradient(135deg, #FAF6EE 0%, #F1E8D7 52%, #E8DCC7 100%)",
            color: "#101F3C",
            fontFamily: "sans-serif",
            position: "relative",
          }}
        >
          {/* Top Studio Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9px",
                  background: "#101F3C",
                  color: "#C69A43",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                B
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "20px", fontWeight: 700, color: "#101F3C", lineHeight: 1.15 }}>
                  {siteConfig.name}
                </span>
                <span style={{ fontSize: "12px", letterSpacing: "0.14em", color: "#8A661F", fontWeight: 600 }}>
                  DIGITAL BUSINESS IDENTITY
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                borderRadius: "999px",
                background: "rgba(255, 255, 255, 0.78)",
                border: "1px solid #DECAA8",
                fontSize: "14px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                color: "#101F3C",
              }}
            >
              <span>{palette.editionLabel}</span>
            </div>
          </div>

          {/* Center Physical Card Front Surface */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              width: "100%",
            }}
          >
            <div
              style={{
                width: "960px",
                height: "412px",
                borderRadius: "28px",
                background: palette.cardBg,
                border: `2px solid ${palette.borderColor}`,
                boxShadow: "0 28px 64px rgba(16, 31, 60, 0.22)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "7px",
                  background: palette.accentColor,
                  display: "flex",
                }}
              />

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  flex: 1,
                  padding: "30px 44px 28px 44px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    {logoDataUri ? (
                      // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse img element
                      <img
                        src={logoDataUri}
                        alt={companyName}
                        width={46}
                        height={46}
                        style={{
                          width: "46px",
                          height: "46px",
                          borderRadius: "10px",
                          objectFit: "cover",
                          border: `1px solid ${palette.borderColor}`,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "46px",
                          height: "46px",
                          borderRadius: "10px",
                          background: palette.badgeBg,
                          border: `1px solid ${palette.borderColor}`,
                          color: palette.accentColor,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "18px",
                          fontWeight: 700,
                        }}
                      >
                        {companyInitials}
                      </div>
                    )}
                    <span
                      style={{
                        fontSize: "21px",
                        fontWeight: 600,
                        color: palette.mutedColor,
                        letterSpacing: "0.02em",
                      }}
                    >
                      {companyName}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <NfcIcon color={palette.accentColor} />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "30px",
                    width: "100%",
                  }}
                >
                  {avatarDataUri ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse img element
                    <img
                      src={avatarDataUri}
                      alt={fullName}
                      width={126}
                      height={126}
                      style={{
                        width: "126px",
                        height: "126px",
                        borderRadius: "63px",
                        objectFit: "cover",
                        border: `3px solid ${palette.accentColor}`,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "126px",
                        height: "126px",
                        borderRadius: "63px",
                        background: palette.avatarBg,
                        border: `3px solid ${palette.accentColor}`,
                        color: palette.avatarText,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "44px",
                        fontWeight: 700,
                      }}
                    >
                      {avatarInitials}
                    </div>
                  )}

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      flex: 1,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "44px",
                        fontWeight: 700,
                        color: palette.textColor,
                        lineHeight: 1.1,
                      }}
                    >
                      {fullName}
                    </span>
                    {designation ? (
                      <span
                        style={{
                          fontSize: "24px",
                          fontWeight: 500,
                          color: palette.accentColor,
                          lineHeight: 1.25,
                        }}
                      >
                        {designation}
                      </span>
                    ) : null}
                    {tagline ? (
                      <span
                        style={{
                          fontSize: "18px",
                          color: palette.mutedColor,
                          lineHeight: 1.3,
                          marginTop: "2px",
                        }}
                      >
                        {tagline}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderTop: `1px solid ${palette.borderColor}`,
                    paddingTop: "16px",
                    width: "100%",
                  }}
                >
                  <span
                    style={{
                      fontSize: "17px",
                      color: palette.mutedColor,
                      letterSpacing: "0.04em",
                    }}
                  >
                    {`/${card.slug}`}
                  </span>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "6px 14px",
                      borderRadius: "999px",
                      background: palette.badgeBg,
                      color: palette.badgeText,
                      fontSize: "14px",
                      fontWeight: 600,
                    }}
                  >
                    <span>Digital Business Card</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              fontSize: "17px",
              color: "#5C5346",
            }}
          >
            <span style={{ fontWeight: 600, color: "#101F3C" }}>
              View Profile · Save Contact · Connect Instantly
            </span>
            <span style={{ color: "#8A661F", fontWeight: 600 }}>
              Verified Digital Card
            </span>
          </div>
        </div>
      ),
      {
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        headers,
      },
    );
  } catch (err) {
    console.error("[og/card] failed to generate card preview image", {
      slug,
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return renderFallbackOgImage();
  }
}
