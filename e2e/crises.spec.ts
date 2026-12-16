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

  // Region filter via the shared crisis filter model. Bounded retry
  // (ticket 31/33 pattern): a pre-hydration click on a controlled
  // checkbox can be swallowed while the map settles; click
  // until the URL-backed state actually flips.
  const europe = page.getByLabel(/^Europe$/);
  await expect(async () => {
    if (!(await europe.isChecked())) await europe.click();
    await expect(europe).toBeChecked({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await expect(
    directory.getByRole("heading", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    directory.getByRole("heading", { name: /Myanmar/i })
  ).toHaveCount(0);
  await expect(async () => {
    if (await europe.isChecked()) await europe.click();
    await expect(europe).not.toBeChecked({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });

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
  // crisisProfileHref carries the selection as ?crisis= (documented in
  // src/domain/filters.ts / filters.test.ts: profile href names the
  // crisis in the path and as the selection).
  await expect(
    preview.getByRole("link", { name: /view crisis profile/i })
  ).toHaveAttribute(
    "href",
    /^\/crises\/sudan-conflict\?crisis=sudan-conflict$/
  );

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
  // Ticket 32 continuity: the profile breadcrumb carries the selection
  // back to the directory (unit-asserted in CrisisProfilePage.test.tsx).
  await expect(page).toHaveURL(/\/crises\?crisis=sudan-conflict$/);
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

  // Bounded retry (ticket 31/33 pattern): same swallowed-click evidence
  // as the Europe filter above, observed here under tile-failure load.
  const naturalDisaster = directory.getByLabel(/natural disaster/i);
  await expect(async () => {
    if (!(await naturalDisaster.isChecked())) await naturalDisaster.click();
    await expect(naturalDisaster).toBeChecked({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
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

test("activating a map marker brings that crisis into view and focus", async ({
  page,
}) => {
  await page.goto("/crises");
  const preview = page.getByRole("region", {
    name: /selected crisis preview/i,
  });

  // Gaza is the reported case: clicking its marker must reveal Gaza.
  const gazaMarker = page.getByRole("button", {
    name: /Gaza.*on map: conflict/,
  });
  await expect(gazaMarker).toBeVisible({ timeout: 15_000 });
  await gazaMarker.click();
  await expect(page).toHaveURL(/crisis=gaza-humanitarian-emergency/);
  await expect(preview.getByRole("heading", { name: /Gaza/ })).toBeVisible();
  await expect(preview).toBeFocused();
  await expect(preview).toBeInViewport();

  // Another city: reset the view, then select Sudan and check it follows.
  await page.getByRole("button", { name: /reset map view/i }).click();
  const sudanMarker = page.getByRole("button", {
    name: /Sudan.*on map: conflict/,
  });
  await expect(sudanMarker).toBeVisible({ timeout: 15_000 });
  await sudanMarker.click();
  await expect(page).toHaveURL(/crisis=sudan-conflict/);
  await expect(
    preview.getByRole("heading", { name: /Sudan conflict/ })
  ).toBeVisible();
  await expect(preview).toBeInViewport();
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

test("crisis profile section navigation works by keyboard and pointer (ticket 26)", async ({
  page,
}) => {
  await page.goto("/crises/sudan-conflict");
  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/i })
  ).toBeVisible();

  const nav = page.getByRole("navigation", { name: /on this page/i });
  await expect(nav).toBeVisible();

  // Keyboard: focus the needs link, activate, focus lands on the heading.
  const needsLink = nav.getByRole("link", { name: /humanitarian needs/i });
  await needsLink.focus();
  await expect(needsLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#needs-heading$/);
  await expect(page.locator("#needs-heading")).toBeFocused();
  await expect(page.locator("#needs-heading")).toBeInViewport();

  // Pointer: same jump to appeals, focus still lands on the heading.
  await nav.getByRole("link", { name: /donation appeals/i }).click();
  await expect(page).toHaveURL(/#appeals-heading$/);
  await expect(page.locator("#appeals-heading")).toBeFocused();
  await expect(page.locator("#appeals-heading")).toBeInViewport();

  // Summary names the latest dated development (Sudan, 20 May 2026).
  await nav.getByRole("link", { name: /situation summary/i }).click();
  await expect(page.getByText(/last significant development/i)).toBeVisible();
  await expect(
    page.getByText(/20 May 2026 \(latest dated development/)
  ).toBeVisible();

  // Limitations closes the profile with honest unknowns.
  await nav.getByRole("link", { name: /limitations and unknowns/i }).click();
  await expect(page).toHaveURL(/#limitations-heading$/);
  await expect(page.locator("#limitations-heading")).toBeFocused();
  await expect(
    page.getByText(/absence of a record means none documented in this dataset/i)
  ).toBeVisible();
});
