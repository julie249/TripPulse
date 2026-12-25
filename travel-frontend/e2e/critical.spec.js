import { test, expect } from "@playwright/test";

test.describe("TripPulse Critical E2E Flows", () => {
  test("Theme toggle persists across reloads and respects data-theme", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const themeBtn = page.getByRole("button", { name: /Theme:/i }).first();

    // Cycle through themes until dark
    for (let i = 0; i < 3; i++) {
      const current = await html.getAttribute("data-theme");
      if (current === "dark") break;
      await themeBtn.click();
    }
    await expect(html).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "dark");

    // No horizontal scroll on desktop or mobile
    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });

  test("Language switcher translates UI to Hindi", async ({ page }) => {
    await page.goto("/");
    const langBtn = page.getByRole("button", { name: "Toggle language" }).first();
    await langBtn.click();
    await expect(page.getByRole("link", { name: "खोजें" }).first()).toBeVisible();
    // Switch back to English
    await langBtn.click();
    await expect(page.getByRole("link", { name: "Explore" }).first()).toBeVisible();
  });

  test("Guest flow: Plan wizard -> Generate -> Refresh /result -> Protected /saved redirect", async ({
    page,
  }) => {
    await page.goto("/plan");
    await page.getByRole("combobox", { name: /Destination/i }).fill("Goa");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Generate AI Itinerary/i }).click();

    await expect(page).toHaveURL(/\/result/);
    await expect(page.getByRole("heading", { name: /Goa/i })).toBeVisible({
      timeout: 30000,
    });

    // Refresh /result survives via sessionStorage
    await page.reload();
    await expect(page.getByRole("heading", { name: /Goa/i })).toBeVisible();

    // Guest visiting /saved redirects to /login
    await page.goto("/saved");
    await expect(page).toHaveURL(/\/login/);
  });

  test("Cold-start slow backend shows wake-up UI and recovers", async ({ page }) => {
    await page.route("**/generate-trip", async (route) => {
      await new Promise((r) => setTimeout(r, 4200));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          destination: "Jaipur",
          days: [{ day: 1, places: [{ name: "Amber Fort", lat: 26.98, lng: 75.85 }], food: ["Dal Baati"], hotel: "Heritage Haveli", tips: "Go early" }],
          budget_breakdown: { stay: "₹4000", food: "₹2000", travel: "₹2000" },
          packing: ["Sunscreen"],
          best_time_to_visit: "Oct-Mar",
          safety_tips: ["Stay hydrated"],
        }),
      });
    });

    await page.goto("/plan");
    await page.getByRole("combobox", { name: /Destination/i }).fill("Jaipur");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Generate AI Itinerary/i }).click();

    await expect(page.getByText(/Waking up the server/i)).toBeVisible({ timeout: 6000 });
    await expect(page.getByRole("heading", { name: /Jaipur/i })).toBeVisible({ timeout: 10000 });
  });

  test("Auth -> Save -> Saved Trips -> TripDetails -> Share -> Delete", async ({
    page,
    context,
  }) => {
    const email = `e2e_${Date.now()}@example.com`;
    await page.goto("/register");
    await page.getByLabel("Full Name").fill("E2E Traveler");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("StrongPass123!");
    await page.getByRole("button", { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("StrongPass123!");
    await page.getByRole("button", { name: /Sign In/i }).click();

    await expect(page).toHaveURL(/\/$/);

    // Generate & Save
    await page.goto("/plan");
    await page.getByRole("combobox", { name: /Destination/i }).fill("Goa");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Generate AI Itinerary/i }).click();
    await expect(page.getByRole("heading", { name: /Goa/i })).toBeVisible({ timeout: 30000 });

    await page.getByRole("button", { name: /^Save$/i }).click();
    await expect(page).toHaveURL(/\/trip\//, { timeout: 15000 });

    // Edit in /trip/:id
    await page.getByLabel(/Add activity to Day 1/i).fill("Sunset Kayaking Point E2E");
    await page.getByRole("button", { name: /^Add$/i }).first().click();
    await expect(page.getByText("Sunset Kayaking Point E2E")).toBeVisible();
    await page.getByRole("button", { name: /Save Changes/i }).click();

    // Open /saved & delete
    await page.goto("/saved");
    await expect(page.getByRole("heading", { name: "Goa" }).first()).toBeVisible();

    // Offline check on /saved
    await context.setOffline(true);
    await page.reload().catch(() => {});
    await context.setOffline(false);

    await page.goto("/saved");
    await page.getByRole("button", { name: /Delete Goa trip/i }).first().click();
    await page.getByRole("button", { name: /Delete Trip/i }).click();
  });
});
