import { expect, test } from "@playwright/test";

test("deployed shell renders home with navigation, search entry and footer", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: /save the world/i })
  ).toBeVisible();
  if (await page.getByRole("button", { name: /menu/i }).isVisible()) {
    await expect(
      page.getByRole("navigation", { name: "Primary" })
    ).toBeHidden();
  } else {
    await expect(
      page.getByRole("navigation", { name: "Primary" })
    ).toBeVisible();
  }
  await expect(page.getByRole("searchbox", { name: /search/i })).toBeVisible();
  await expect(
    page.getByRole("contentinfo", { name: "Site footer" })
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("skip link is first focusable element and targets main", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: /skip to main content/i });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toHaveAttribute("href", "#main-content");
  await skipLink.click();
  await expect(page.locator("#main-content")).toBeFocused();
});

test("search entry point navigates to honest empty search page", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("searchbox", { name: /search/i })
    .fill("volunteer translator");
  await page.getByRole("button", { name: /^search$/i }).click();
  await expect(page).toHaveURL(/\/search\?q=volunteer%20translator$/);
  await expect(
    page.getByRole("heading", {
      name: /no results for .volunteer translator./i,
    })
  ).toBeVisible();
});

test("direct route loads on refresh", async ({ page }) => {
  await page.goto("/crises");
  await expect(
    page.getByRole("heading", { level: 1, name: /crises/i })
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: /crises/i })
  ).toBeVisible();
});

test("unknown route shows page not found with home link", async ({ page }) => {
  await page.goto("/this-route-does-not-exist");
  await expect(
    page.getByRole("heading", { level: 1, name: /page not found/i })
  ).toBeVisible();
  await page.getByRole("link", { name: /^return to home$/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /save the world/i })
  ).toBeVisible();
});

test("mobile menu expands and navigates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menuButton = page.getByRole("button", { name: /menu/i });
  await expect(menuButton).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("navigation", { name: "Primary mobile" })
    .getByRole("link", { name: "Organizations" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: /organizations/i })
  ).toBeVisible();
});
