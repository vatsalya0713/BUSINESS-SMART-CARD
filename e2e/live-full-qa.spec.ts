import { expect, test, type Page } from "@playwright/test";

function attachErrorGuard(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

async function assertCleanPage(page: Page, url: string, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  const res = await page.goto(url, { waitUntil: "domcontentloaded" });
  expect(res?.status(), `HTTP status for ${url}`).toBeLessThan(400);

  // Check zero horizontal overflow
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow, `Horizontal overflow on ${url} at ${viewport.width}px`).toBe(false);

  // Check any visible images finished loading cleanly (ignore lazy images offscreen unless loaded)
  const brokenImages = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("img"))
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.getAttribute("src") || img.alt);
  });
  expect(brokenImages, `Broken images on ${url}`).toEqual([]);
}

const ALL_PUBLIC_ROUTES = [
  "/",
  "/features",
  "/templates",
  "/templates/aurora",
  "/templates/noir-luxe",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
  "/v/dr-ananya-rao",
  "/v/vikram-malhotra",
  "/v/aarav-designs",
  "/v/priya-nair",
  "/v/rohan-chai-co",
];

const ALL_AUTH_ONBOARDING_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/onboarding",
];

const ALL_DASHBOARD_ROUTES = [
  "/dashboard",
  "/dashboard/cards",
  "/dashboard/cards/create",
  "/dashboard/cards/card_demo_1/edit",
  "/dashboard/cards/card_demo_1/advanced-editor",
  "/dashboard/templates",
  "/dashboard/leads",
  "/dashboard/contacts",
  "/dashboard/analytics",
  "/dashboard/qr",
  "/dashboard/team",
  "/dashboard/team/members",
  "/dashboard/team/invitations",
  "/dashboard/domains",
  "/dashboard/integrations",
  "/dashboard/billing",
  "/dashboard/settings",
];

const ALL_ADMIN_ROUTES = [
  "/admin",
  "/admin/users",
  "/admin/organizations",
  "/admin/cards",
  "/admin/templates",
  "/admin/categories",
  "/admin/subscriptions",
  "/admin/payments",
  "/admin/nfc-orders",
  "/admin/coupons",
  "/admin/reports",
  "/admin/support",
  "/admin/audit-logs",
  "/admin/settings",
];

test.describe("Live Server Complete Route & Visual Health Audit", () => {
  test("every marketing & public card route renders cleanly on desktop and mobile", async ({ page }) => {
    const errors = attachErrorGuard(page);
    for (const route of ALL_PUBLIC_ROUTES) {
      await assertCleanPage(page, route, { width: 1440, height: 900 });
      await assertCleanPage(page, route, { width: 375, height: 812 });
    }
    expect(errors).toEqual([]);
  });

  test("every auth & onboarding route renders cleanly on desktop and mobile", async ({ page }) => {
    const errors = attachErrorGuard(page);
    for (const route of ALL_AUTH_ONBOARDING_ROUTES) {
      await assertCleanPage(page, route, { width: 1280, height: 860 });
      await assertCleanPage(page, route, { width: 375, height: 812 });
    }
    expect(errors).toEqual([]);
  });

  test("every dashboard route renders cleanly on desktop and mobile", async ({ page }) => {
    const errors = attachErrorGuard(page);
    for (const route of ALL_DASHBOARD_ROUTES) {
      await assertCleanPage(page, route, { width: 1280, height: 860 });
      await assertCleanPage(page, route, { width: 375, height: 812 });
    }
    expect(errors).toEqual([]);
  });

  test("every super admin route renders cleanly on desktop and mobile", async ({ page }) => {
    const errors = attachErrorGuard(page);
    for (const route of ALL_ADMIN_ROUTES) {
      await assertCleanPage(page, route, { width: 1280, height: 860 });
      await assertCleanPage(page, route, { width: 375, height: 812 });
    }
    expect(errors).toEqual([]);
  });
});
