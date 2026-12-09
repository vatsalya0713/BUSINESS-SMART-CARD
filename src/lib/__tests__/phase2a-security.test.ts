import { describe, expect, it } from "vitest";

import { resolveTemplateRendererKey } from "@/features/templates/renderers";
import { TEMPLATE_REGISTRY } from "@/features/templates/registry";
import { resolveTokens } from "@/features/templates/tokens";
import { buildCsvString, sanitizeCsvCell } from "@/lib/csv";
import { toCardPublicView } from "@/lib/public-card";
import { toSafeWebUrl } from "@/lib/safe-url";
import { buildVCard } from "@/lib/vcard";
import { MOCK_CARDS } from "@/mocks/cards";
import { services } from "@/services";

describe("Phase 2A security hardening", () => {
  it("sanitizes invalid theme colors, fonts, enums, and unsafe backgroundImageUrl values", () => {
    const aurora = TEMPLATE_REGISTRY[0];
    const resolved = resolveTokens(aurora, {
      primaryColor: "red; background-image: url(https://evil.test)",
      accentColor: "#12ABEF",
      backgroundImageUrl: "javascript:alert(1)",
      // @ts-expect-error -- testing untrusted runtime override sanitization
      headingFont: "Comic Sans MS",
      // @ts-expect-error -- testing untrusted runtime enum sanitization
      radius: "999px",
    });

    expect(resolved.primaryColor).toBe(aurora.tokens.primaryColor);
    expect(resolved.accentColor).toBe("#12ABEF");
    expect(resolved.headingFont).toBe(aurora.tokens.headingFont);
    expect(resolved.radius).toBe(aurora.tokens.radius);
    expect("backgroundImageUrl" in resolved).toBe(false);

    const dataUriBg = resolveTokens(aurora, {
      backgroundImageUrl: "data:image/svg+xml,<svg onload=alert(1)>",
    });
    expect("backgroundImageUrl" in dataUriBg).toBe(false);
  });

  it("rejects SVG uploads in MediaService and allows PNG/JPEG/WebP within size limits", async () => {
    const svgAttempt = await services.media.createSignedUploadUrl({
      fileName: "logo.svg",
      // @ts-expect-error -- testing runtime rejection of disallowed MIME type
      mimeType: "image/svg+xml",
      sizeBytes: 1024,
      purpose: "logo",
    });
    expect(svgAttempt.ok).toBe(false);
    expect(svgAttempt.errorCode).toBe("VALIDATION_ERROR");

    const pngAttempt = await services.media.createSignedUploadUrl({
      fileName: "avatar.png",
      mimeType: "image/png",
      sizeBytes: 256_000,
      purpose: "avatar",
    });
    expect(pngAttempt.ok).toBe(true);
    expect(pngAttempt.data?.asset.isTemporaryDemoAsset).toBe(true);
  });

  it("neutralizes spreadsheet formula injection in CSV exports", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe(`"'=CMD|' /C calc'!A0"`);
    expect(sanitizeCsvCell("+1+1")).toBe(`"'+1+1"`);
    expect(sanitizeCsvCell("-10")).toBe(`"'-10"`);
    expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
    expect(sanitizeCsvCell("\t=HYPERLINK()")).toBe(`"'\t=HYPERLINK()"`);
    expect(sanitizeCsvCell("Normal Name")).toBe(`"Normal Name"`);

    const csv = buildCsvString([["Name", "Formula"], ["Aditi", "=2+2"]]);
    expect(csv).toContain(`"'=2+2"`);
  });

  it("neutralizes CR/LF injection in vCard output", () => {
    const base = structuredClone(MOCK_CARDS[0]);
    base.profile.fullName = "Aditi\r\nTEL;TYPE=CELL:+919999999999";
    base.business.companyName = "Acme\r\nEMAIL:attacker@evil.test";
    const vcf = buildVCard(base, "javascript:alert(1)");

    expect(vcf).not.toContain("\r\nTEL;TYPE=CELL:+919999999999");
    expect(vcf).not.toContain("\r\nEMAIL:attacker@evil.test");
    expect(vcf).not.toContain("javascript:alert(1)");
  });

  it("projects CardPublicView without private ownerId, organizationId, or stats fields", async () => {
    const sample = MOCK_CARDS[0];
    const dto = toCardPublicView(sample);
    const serialized = JSON.stringify(dto);

    expect(serialized).not.toContain("ownerId");
    expect(serialized).not.toContain("organizationId");
    expect(serialized).not.toContain("stats");

    const livePublic = await services.cards.getPublishedBySlug(sample.slug);
    expect(livePublic).not.toBeNull();
    expect("ownerId" in livePublic!).toBe(false);
    expect("stats" in livePublic!).toBe(false);
  });

  it("blocks unsafe URLs and resolves unknown template renderers cleanly to aurora", () => {
    expect(toSafeWebUrl("javascript:alert(1)")).toBeNull();
    expect(toSafeWebUrl("data:text/html,<script>")).toBeNull();
    expect(toSafeWebUrl("vbscript:msgbox(1)")).toBeNull();
    expect(toSafeWebUrl("example.com")).toBe("https://example.com/");

    expect(resolveTemplateRendererKey("nonexistent-template", undefined, "99.0.0")).toBe("aurora");
    expect(resolveTemplateRendererKey("custom-admin-tpl", "noir-luxe", "1.0.0")).toBe("noir-luxe");
  });
});
