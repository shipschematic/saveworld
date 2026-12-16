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

test("document head carries favicon, theme, social metadata, manifest and basemap preconnect", async ({
  page,
}) => {
  await page.goto("/");
  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveCount(1);
  const iconHref = await icon.getAttribute("href");
  expect(iconHref).toMatch(/favicon\.svg$/);
  const iconResponse = await page.request.get(iconHref!);
  expect(iconResponse.status()).toBe(200);

  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#faf8f4"
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    /SAVE THE WORLD/
  );
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    /humanitarian/i
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary"
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://saveworld.surge.sh/"
  );
  await expect(
    page.locator('link[rel="preconnect"][href="https://basemaps.cartocdn.com"]')
  ).toHaveCount(1);
  await expect(
    page.locator(
      'link[rel="preconnect"][href="https://tiles.basemaps.cartocdn.com"]'
    )
  ).toHaveCount(1);

  const manifestHref = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  expect(manifestHref).toMatch(/site\.webmanifest$/);
  const manifest = await page.request.get(manifestHref!);
  expect(manifest.status()).toBe(200);
  const manifestJson = await manifest.json();
  expect(manifestJson.name).toMatch(/SAVE THE WORLD/);
  expect(manifestJson.theme_color).toBe("#faf8f4");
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

test("search entry point navigates to results page with query", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: /search/i }).fill("sudan");
  await page.getByRole("button", { name: /^search$/i }).click();
  await expect(page).toHaveURL(/\/search\?q=sudan$/);
  await expect(page.getByText(/results for .sudan./i)).toBeVisible();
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
