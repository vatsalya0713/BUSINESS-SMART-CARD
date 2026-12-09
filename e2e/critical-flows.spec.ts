import { expect, test, type Page } from "@playwright/test";

function attachErrorGuard(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
}

test.describe("Business Smart Card — Phase 1 Critical Flows", () => {
  test("marketing homepage, hero preview, theme toggle and responsive check", async ({ page }) => {
    const errors = attachErrorGuard(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Your Business Identity. One Smart Card." })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Switch hero preset card
    await page.getByRole("button", { name: /Real Estate/i }).click();
    await expect(page.getByText("Vikram Malhotra — Prime Estates")).toBeVisible();

    // Theme toggle works
    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Mobile responsive check (375px)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await assertNoHorizontalOverflow(page);

    expect(errors).toEqual([]);
  });

  test("template marketplace filtering and template detail preview", async ({ page }) => {
    const errors = attachErrorGuard(page);
    await page.goto("/templates");
    await expect(page.getByRole("heading", { name: /16 crafted templates/i })).toBeVisible();

    await page.getByPlaceholder(/Search templates/i).fill("Noir");
    await expect(page.getByRole("heading", { name: "Noir Luxe" })).toBeVisible();

    await page.goto("/templates/aurora");
    await expect(page.getByRole("heading", { name: "Aurora" })).toBeVisible();
    await page.getByRole("button", { name: "Desktop" }).click();
    await assertNoHorizontalOverflow(page);

    expect(errors).toEqual([]);
  });

  test("authentication UI validation and onboarding multi-step flow", async ({ page }) => {
    const errors = attachErrorGuard(page);

    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Email is required")).toBeVisible();

    await page.goto("/signup");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your full name")).toBeVisible();

    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: /How will you use Business Smart Card/i })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("heading", { name: "Basic information" })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("public digital business card mobile rendering and enquiry validation", async ({ page }) => {
    const errors = attachErrorGuard(page);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/v/dr-ananya-rao");
    await expect(page.getByRole("heading", { name: "Dr. Ananya Rao" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save Contact" })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Submit empty enquiry shows validation errors
    await page.getByRole("button", { name: "Send Enquiry" }).click();
    await expect(page.getByText("Please enter your name")).toBeVisible();

    // Fill and submit demo enquiry
    await page.getByLabel("Your Name *").fill("Ankur Mehta");
    await page.getByLabel("Message *").fill("Looking to book an appointment next Friday.");
    await page.getByRole("button", { name: "Send Enquiry" }).click();
    await expect(page.getByText("Enquiry received (Demo)")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("dashboard overview, my cards, wizard, simple editor & advanced editor", async ({ page }) => {
    const errors = attachErrorGuard(page);

    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /Welcome back/i })).toBeVisible();
    await expect(page.getByText("Total Cards")).toBeVisible();

    await page.goto("/dashboard/cards");
    await expect(page.getByRole("heading", { name: "My Business Cards" })).toBeVisible();

    await page.goto("/dashboard/cards/create");
    await expect(page.getByRole("heading", { name: "Create New Business Card" })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("heading", { name: /Select business category/i })).toBeVisible();

    await page.goto("/dashboard/cards/card_demo_1/edit");
    await expect(page.getByText("Simple Card Editor")).toBeVisible();
    const nameInput = page.getByLabel("Full Name");
    await nameInput.fill("Aditi Sharma Updated");
    await expect(page.getByRole("heading", { name: "Aditi Sharma Updated" })).toBeVisible();

    await page.goto("/dashboard/cards/card_demo_1/advanced-editor");
    await expect(page.getByRole("button", { name: "Publish" })).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "Desktop" }).click();
    await assertNoHorizontalOverflow(page);

    expect(errors).toEqual([]);
  });

  test("QR manager, leads, analytics, team, billing and super admin routes", async ({ page }) => {
    const errors = attachErrorGuard(page);

    await page.goto("/dashboard/qr");
    await expect(page.getByRole("heading", { name: "QR Manager" })).toBeVisible();
    await expect(page.locator("img[alt^='QR code for']")).toBeVisible();

    await page.goto("/dashboard/leads");
    await expect(page.getByRole("heading", { name: "Enquiries & Leads" })).toBeVisible();
    await page.getByPlaceholder(/Search leads/i).fill("Rohit");
    await expect(page.getByText("Rohit Bansal")).toBeVisible();

    await page.goto("/dashboard/analytics");
    await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();
    await page.getByRole("button", { name: /Date range/i }).click();
    await page.getByRole("menuitemradio", { name: "Last 7 days" }).click();

    await page.goto("/dashboard/team");
    await expect(page.getByRole("heading", { name: "Team & Organization" })).toBeVisible();

    await page.goto("/dashboard/billing");
    await expect(page.getByRole("heading", { name: "Billing & Subscription" })).toBeVisible();

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Super Admin Overview" })).toBeVisible();

    await page.goto("/admin/templates");
    await expect(page.getByRole("heading", { name: "Template Management" })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
