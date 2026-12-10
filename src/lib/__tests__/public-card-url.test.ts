import { cleanup, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn(async () => "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"),
  },
}));

import { publicCardPath, publicCardUrl, resolveConfiguredSiteUrl } from "@/config/site";
import { CardShareDialog } from "@/features/templates/components/card-share-dialog";
import { isLocalhostUrl } from "@/hooks/use-public-card-url";

describe("Public card URL resolution & CardShareDialog runtime origin", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("resolves canonical site URL in priority order and normalizes trailing slashes & protocols", () => {
    expect(
      resolveConfiguredSiteUrl({
        NEXT_PUBLIC_SITE_URL: " https://cards.acme.in/ ",
        NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "acme-prod.vercel.app",
        VERCEL_URL: "acme-preview.vercel.app",
      }),
    ).toBe("https://cards.acme.in");

    expect(
      resolveConfiguredSiteUrl({
        NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "acme-prod.vercel.app/",
        VERCEL_URL: "acme-preview.vercel.app",
      }),
    ).toBe("https://acme-prod.vercel.app");

    expect(
      resolveConfiguredSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "prod-host.vercel.app",
        VERCEL_URL: "preview-host.vercel.app",
      }),
    ).toBe("https://prod-host.vercel.app");

    expect(
      resolveConfiguredSiteUrl({
        NEXT_PUBLIC_VERCEL_URL: "preview-public.vercel.app",
        VERCEL_URL: "preview-server.vercel.app",
      }),
    ).toBe("https://preview-public.vercel.app");

    expect(
      resolveConfiguredSiteUrl({
        VERCEL_URL: "preview-server.vercel.app",
      }),
    ).toBe("https://preview-server.vercel.app");

    expect(resolveConfiguredSiteUrl({})).toBe("https://businesssmartcard.in");
  });

  it("builds publicCardUrl with optional runtime origin override and encoded slug", () => {
    expect(publicCardPath("aditi workshops")).toBe("/v/aditi%20workshops");
    expect(publicCardUrl("aditi-workshops", "https://my-card-app.vercel.app/")).toBe(
      "https://my-card-app.vercel.app/v/aditi-workshops",
    );
    expect(publicCardUrl("aditi workshops", "http://localhost:3000")).toBe(
      "http://localhost:3000/v/aditi%20workshops",
    );
  });

  it("detects localhost / loopback URLs accurately", () => {
    expect(isLocalhostUrl("http://localhost:3000/v/test")).toBe(true);
    expect(isLocalhostUrl("http://127.0.0.1:3000/v/test")).toBe(true);
    expect(isLocalhostUrl("http://[::1]:3000/v/test")).toBe(true);
    expect(isLocalhostUrl("http://0.0.0.0:3000/v/test")).toBe(true);
    expect(isLocalhostUrl("https://my-app.vercel.app/v/test")).toBe(false);
  });

  it("renders runtime window.location.origin URL in CardShareDialog & warns when Draft/Private or localhost", async () => {
    render(
      React.createElement(CardShareDialog, {
        open: true,
        onOpenChange: () => {},
        slug: "aditi-workshops",
        cardTitle: "Aditi Workshops",
        status: "draft",
        visibility: "public",
      }),
    );

    const expectedOrigin = window.location.origin.replace(/\/+$/, "");
    const expectedUrl = `${expectedOrigin}/v/aditi-workshops`;

    await waitFor(() => {
      const input = screen.getByLabelText("Public card URL") as HTMLInputElement;
      expect(input.value).toBe(expectedUrl);
      expect(input.value).not.toContain("businesssmartcard.in");
    });

    const waLink = screen.getByRole("link", { name: /whatsapp/i }) as HTMLAnchorElement;
    expect(waLink.href).toContain(encodeURIComponent(expectedUrl));

    expect(screen.getByRole("status").textContent).toMatch(/draft/i);
    expect(screen.getByRole("status").textContent).toMatch(/publish/i);

    if (isLocalhostUrl(expectedUrl)) {
      expect(screen.getByRole("note").textContent).toMatch(/localhost/i);
    }
  });
});
