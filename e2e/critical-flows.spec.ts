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
    await expect(page.getByRole("heading", { name: /Your Business Identity\. One Smart Card\./i })).toBeVisible();
    await expect(page.locator('[data-testid^="showcase-template-"]')).toHaveCount(16);
    await assertNoHorizontalOverflow(page);

    // Verify template section has normal height (never locks or traps page scroll)
    const sectionWrapper = page.getByTestId("template-showcase-section");
    const templateDeck = page.getByTestId("template-3d-deck");
    const cardsZone = page.getByTestId("template-3d-cards-zone");
    const sectionBox = await sectionWrapper.boundingBox();
    expect(sectionBox).not.toBeNull();
    expect(sectionBox!.height).toBeLessThan(1200);

    // Scroll to the template section and place pointer over empty margin outside cards -> page scrolls freely
    await sectionWrapper.scrollIntoViewIfNeeded();
    const initialScrollY = await page.evaluate(() => window.scrollY);
    await page.mouse.move(40, 60);
    await page.mouse.wheel(0, 160);
    await page.waitForTimeout(120);
    const afterOutsideScrollY = await page.evaluate(() => window.scrollY);
    expect(afterOutsideScrollY).toBeGreaterThan(initialScrollY);

    // Scroll back cleanly to cards and verify initial slot order (Aurora slot 0, Counsel slot 15)
    await sectionWrapper.scrollIntoViewIfNeeded();
    await expect(templateDeck).toHaveAttribute("data-active-index", "0");
    const auroraCard = page.getByTestId("stacked-3d-card-aurora");
    const slateCard = page.getByTestId("stacked-3d-card-slate-pro");
    await expect(auroraCard).toHaveAttribute("data-slot", "0");

    // Direct Left -> Right mouse swipe on Aurora sends it behind the last card & brings Slate Pro to front
    const auroraBox = await auroraCard.boundingBox();
    expect(auroraBox).not.toBeNull();
    const startX = auroraBox!.x + auroraBox!.width / 2;
    const startY = auroraBox!.y + auroraBox!.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 95, startY - 10, { steps: 6 });
    await page.mouse.up();
    await expect(templateDeck).toHaveAttribute("data-active-index", "1");
    await expect(auroraCard).toHaveAttribute("data-slot", "15");
    await expect(slateCard).toHaveAttribute("data-slot", "0");

    // Hover over the expanded 3D cards zone -> wheel cycles remaining cards cleanly
    const zoneBox = await cardsZone.boundingBox();
    expect(zoneBox).not.toBeNull();
    await page.mouse.move(zoneBox!.x + zoneBox!.width / 2, zoneBox!.y + zoneBox!.height / 2);

    // Left -> Right wheel (deltaX < 0) pulls Meridian forward (1 -> 2)
    await page.waitForTimeout(320);
    await page.mouse.wheel(-120, 0);
    await expect(templateDeck).toHaveAttribute("data-active-index", "2");
    await expect(slateCard).toHaveAttribute("data-slot", "15");

    // Vertical Scroll Up wheel (deltaY > 0) pulls Clinic Care forward (2 -> 3)
    await page.waitForTimeout(320);
    await page.mouse.wheel(0, 120);
    await expect(templateDeck).toHaveAttribute("data-active-index", "3");

    // Right -> Left wheel (deltaX > 0) returns Meridian from behind (3 -> 2)
    await page.waitForTimeout(320);
    await page.mouse.wheel(120, 0);
    await expect(templateDeck).toHaveAttribute("data-active-index", "2");

    // Test front/back 3D flip on active card
    await page.getByRole("button", { name: "Flip active 3D card" }).click();
    await expect(templateDeck).toHaveAttribute("data-flipped", "true");

    // Scroll back to top for hero tests
    await page.evaluate(() => window.scrollTo(0, 0));

    // Check NFC product studio image loaded cleanly
    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img"))
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute("src") ?? img.alt),
    );
    expect(brokenImages).toEqual([]);

    // Hero 3D flip + switch hero preset card
    const heroCard = page.getByTestId("hero-physical-card-3d");
    await expect(heroCard).toHaveAttribute("data-flipped", "false");
    await page.getByRole("button", { name: "Flip hero physical card" }).click();
    await expect(heroCard).toHaveAttribute("data-flipped", "true");

    await page.getByRole("button", { name: /Real Estate/i }).click();
    await expect(page.getByText("Vikram Malhotra — Prime Estates")).toBeVisible();

    // Theme toggle works
    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();

    // How It Works 3-step showcase renders & cycles interactively
    const howSection = page.getByTestId("how-it-works-section");
    await howSection.scrollIntoViewIfNeeded();
    await expect(howSection).toBeVisible();
    await page.getByTestId("how-it-works-card-02").click();
    await expect(page.getByTestId("how-it-works-card-02")).toHaveAttribute("data-active", "true");
    await page.getByTestId("how-it-works-card-03").click();
    await expect(page.getByTestId("how-it-works-card-03")).toHaveAttribute("data-active", "true");

    // Laptop 1024px & Tablet 768px & Mobile 375px responsive checks
    for (const vp of [
      { width: 1024, height: 800 },
      { width: 768, height: 1024 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    expect(errors).toEqual([]);
  });

  test("template marketplace filtering, 3D previews, modal and responsive checks", async ({ page }) => {
    const errors = attachErrorGuard(page);

    // Desktop (1440px)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/templates");
    await expect(page.getByRole("heading", { name: /16 crafted templates/i })).toBeVisible();
    await expect(page.locator('[data-testid^="template-3d-preview-"]')).toHaveCount(16);
    await assertNoHorizontalOverflow(page);

    // Filter to Noir Luxe and verify real 3D flip + Full-Screen Preview Modal
    await page.getByPlaceholder(/Search templates/i).fill("Noir");
    await expect(page.getByRole("heading", { name: "Noir Luxe" })).toBeVisible();

    const noir3d = page.getByTestId("template-3d-preview-noir-luxe");
    await expect(noir3d).toHaveAttribute("data-flipped", "false");

    // Verify real pointer drag rotation reveals Reset button without flipping
    const box = await noir3d.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 60, cy - 20, { steps: 6 });
      await page.mouse.up();
    }
    const resetBtn = page.getByRole("button", { name: "Reset Noir Luxe preview angle" });
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();

    await page.getByRole("button", { name: "Flip Noir Luxe card preview" }).click();
    await expect(noir3d).toHaveAttribute("data-flipped", "true");

    await page.getByRole("button", { name: /^Preview$/i }).click();
    await expect(page.getByText("Drag to rotate • Click to flip")).toBeVisible();
    await expect(page.getByRole("link", { name: "Use This Template" })).toBeVisible();
    await page.keyboard.press("Escape");

    // Tablet (768px) responsive check
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);

    // Mobile (390px) responsive & touch scroll check
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);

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
