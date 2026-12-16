import { expect, test } from "@playwright/test";

test("crisis directory journey: filter, select syncs URL and preview, profile link resolves", async ({
  page,
}) => {
  await page.goto("/crises");
  await expect(
    page.getByRole("heading", { level: 1, name: /crises/i })
  ).toBeVisible();

  const directory = page.getByRole("region", { name: /crisis directory/i });
  await expect(
    directory.getByRole("heading", { name: /Sudan conflict/i })
  ).toBeVisible();
  await expect(page.getByText(/Sample data/i).first()).toBeVisible();

  // Search filter narrows the directory without touching the map.
  await page.getByLabel(/search crises/i).fill("ukraine");
  await expect(
    directory.getByRole("heading", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    directory.getByRole("heading", { name: /Sudan conflict/i })
  ).toHaveCount(0);
  await page.getByLabel(/search crises/i).fill("");

  // Region filter via the shared crisis filter model.
  await page.getByLabel(/^Europe$/).check();
  await expect(
    directory.getByRole("heading", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    directory.getByRole("heading", { name: /Myanmar/i })
  ).toHaveCount(0);
  await page.getByLabel(/^Europe$/).uncheck();

  // Selecting from the directory syncs the URL and the preview.
  const sudanCard = directory.locator("article", {
    has: page.getByRole("heading", { name: /Sudan conflict/i }),
  });
  await sudanCard
    .getByRole("button", { name: /Show on map.*Sudan conflict/i })
    .click();
  await expect(page).toHaveURL(/\/crises\?crisis=sudan-conflict$/);
  const preview = page.getByRole("region", {
    name: /selected crisis preview/i,
  });
  await expect(
    preview.getByRole("heading", { name: /Sudan conflict/ })
  ).toBeVisible();
  await expect(
    preview.getByRole("link", { name: /view crisis profile/i })
  ).toHaveAttribute("href", "/crises/sudan-conflict");

  // Stable slug deep link resolves to the real crisis profile (ticket 05),
  // not ticket 04's placeholder.
  await page.goto("/crises/sudan-conflict");
  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/i })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Situation summary/i })
  ).toBeVisible();
  await expect(page.getByText(/Crisis profile coming soon/i)).toHaveCount(0);
  await page
    .getByRole("navigation", { name: /breadcrumb/i })
    .getByRole("link", { name: /^Crises$/ })
    .click();
  await expect(page).toHaveURL(/\/crises$/);
});

test("directory stays fully usable when map tiles/styles are unavailable", async ({
  page,
}) => {
  await page.route(
    /basemaps\.cartocdn\.com|demotiles\.maplibre\.org|openfreemap\.org/,
    (route) => route.abort()
  );
  await page.goto("/crises");
  await expect(page.getByRole("alert")).toContainText(
    /operational map unavailable/i,
    { timeout: 20_000 }
  );

  const directory = page.getByRole("region", { name: /crisis directory/i });
  await expect(
    directory.getByRole("heading", { name: /Myanmar/i })
  ).toBeVisible();
  await expect(directory.getByText(/Stale/).first()).toBeVisible();

  await directory.getByLabel(/natural disaster/i).check();
  await expect(
    directory.getByRole("heading", { name: /Myanmar/i })
  ).toBeVisible();
  await expect(
    directory.getByRole("heading", { name: /Ukraine war/i })
  ).toHaveCount(0);
});

test("profile and directory freshness agree for the same crisis at the unified instant", async ({
  page,
}) => {
  await page.goto("/crises");
  const directory = page.getByRole("region", { name: /crisis directory/i });
  const sudanCard = directory.locator("article", {
    has: page.getByRole("heading", { name: /Sudan conflict/i }),
  });
  await expect(sudanCard.getByText(/Stale/)).toBeVisible();
  await expect(page.getByText(/Sample data/i).first()).toBeVisible();
  await expect(page.getByText(/provenance only/i)).toBeVisible();

  await page.goto("/crises/sudan-conflict");
  await expect(page.getByText(/Freshness: Stale/).first()).toBeVisible();
  await expect(page.getByText(/Sample data/i).first()).toBeVisible();
  await expect(page.getByText(/provenance only/i)).toBeVisible();
  await expect(page.getByText(/captured 15 June 2026/i)).toBeVisible();
});

test("operational map markers state encoding in their names, legend explains it, and the map expands", async ({
  page,
}, testInfo) => {
  await page.goto("/crises");

  await expect(page.getByText(/Map legend:/)).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText(/Marker size grows with severity/)).toBeVisible();
  await expect(page.locator(".maplibregl-ctrl-scale")).toBeAttached({
    timeout: 15000,
  });

  const sudanMarker = page.getByRole("button", {
    name: /Sudan conflict.*on map: conflict \(diamond marker\).*deteriorating \(ring cue\).*severity critical.*stale record/i,
  });
  await expect(sudanMarker).toBeVisible({ timeout: 15000 });
  // On the mobile viewport the initial fit can crop Myanmar out of the
  // visible bounds (markers only render for the visible area), so only
  // assert its map marker where the whole dataset fits.
  if (testInfo.project.name === "chromium") {
    await expect(
      page.getByRole("button", {
        name: /Myanmar.*natural-disaster \(triangle cone marker\).*recovery \(flat base ring cue\).*severity moderate/i,
      })
    ).toBeVisible({ timeout: 15000 });
  }

  const expand = page.getByRole("button", { name: /^Expand map$/ });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expand.click();
  await expect(
    page.getByRole("button", { name: /^Shrink map$/ })
  ).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: /^Shrink map$/ }).click();
  await expect(
    page.getByRole("button", { name: /^Expand map$/ })
  ).toHaveAttribute("aria-expanded", "false");

  await sudanMarker.click();
  await expect(page).toHaveURL(/crisis=sudan-conflict/);
  const preview = page.getByRole("region", {
    name: /selected crisis preview/i,
  });
  await expect(
    preview.getByRole("heading", { name: /Sudan conflict/ })
  ).toBeVisible();
});

test("deep link with crisis parameter restores the preview", async ({
  page,
}) => {
  await page.goto("/crises?crisis=gaza-humanitarian-emergency");
  const preview = page.getByRole("region", {
    name: /selected crisis preview/i,
  });
  await expect(preview.getByRole("heading", { name: /Gaza/ })).toBeVisible();
});
