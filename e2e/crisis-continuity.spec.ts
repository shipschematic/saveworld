import { expect, test } from "@playwright/test";

// Ticket 32: globe -> map -> directory -> profile continuity. Selecting a
// crisis anywhere and following onward links must carry the shared
// ticket-31 discovery state (q/category/status/region/open/under/crisis)
// across surfaces via the URL, must work with WebGL disabled, and must
// stay consistent through Back/Forward.

const SHARED_QUERY =
  "?q=ukraine&category=conflict&status=ongoing&region=europe&crisis=ukraine-war";

test("globe preview carries selection and filters to profile, map and back to globe", async ({
  page,
}) => {
  await page.goto(`/explore${SHARED_QUERY}`);

  const preview = page.getByRole("region", {
    name: /Crisis preview: Ukraine war/i,
  });
  await expect(preview).toBeVisible();

  // Globe preview -> crisis profile (click, not a bare goto).
  await preview
    .getByRole("link", { name: /View Ukraine war.*crisis profile/i })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/crises/ukraine-war\\?${SHARED_QUERY.slice(1)}`)
  );
  await expect(
    page.getByRole("heading", { level: 1, name: /Ukraine war/i })
  ).toBeVisible();

  // Profile -> operational map/directory: same selection and filters.
  await page.getByRole("link", { name: /operational map/i }).click();
  await expect(page).toHaveURL(
    new RegExp(`/crises\\?${SHARED_QUERY.slice(1)}`)
  );
  await expect(
    page.getByRole("region", { name: /selected crisis preview/i })
  ).toBeVisible();
  await expect(page.getByLabel(/search crises/i)).toHaveValue("ukraine");

  // Directory card profile link carries the same context.
  await expect(
    page.getByRole("link", { name: /View crisis profile: Ukraine war/i })
  ).toHaveAttribute("href", `/crises/ukraine-war${SHARED_QUERY}`);

  // Map/directory preview -> globe: selection and filters restored there.
  await page.getByRole("link", { name: /Explore on the globe/i }).click();
  await expect(page).toHaveURL(
    new RegExp(`/explore\\?${SHARED_QUERY.slice(1)}`)
  );
  await expect(
    page.getByRole("region", { name: /Crisis preview: Ukraine war/i })
  ).toBeVisible();
  await expect(page.getByLabel(/search crises/i)).toHaveValue("ukraine");
});

test("directory selection carries to the profile and back via the breadcrumb", async ({
  page,
}) => {
  await page.goto("/crises");

  await page
    .getByRole("button", { name: /Show on map: Sudan conflict/i })
    .click();
  await expect(page).toHaveURL(/[?&]crisis=sudan-conflict/);

  const preview = page.getByRole("region", {
    name: /selected crisis preview/i,
  });
  await expect(preview).toBeVisible();
  await preview.getByRole("link", { name: /View crisis profile/i }).click();

  await expect(page).toHaveURL(
    /\/crises\/sudan-conflict\?crisis=sudan-conflict/
  );
  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/i })
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: /breadcrumb/i })
      .getByRole("link", { name: /^crises$/i })
  ).toHaveAttribute("href", "/crises?crisis=sudan-conflict");

  // Back returns to the directory with the selection intact; Forward
  // returns to the profile.
  await page.goBack();
  await expect(page).toHaveURL(/\/crises\?crisis=sudan-conflict/);
  await expect(
    page.getByRole("region", { name: /selected crisis preview/i })
  ).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/\/crises\/sudan-conflict/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/i })
  ).toBeVisible();
});

test("direct profile deep link works without navigating through the globe", async ({
  page,
}) => {
  await page.goto("/crises/ukraine-war");
  await expect(
    page.getByRole("heading", { level: 1, name: /Ukraine war/i })
  ).toBeVisible();
  // Even a bare deep link seeds the selection when navigating onward.
  await expect(
    page
      .getByRole("navigation", { name: /breadcrumb/i })
      .getByRole("link", { name: /^crises$/i })
  ).toHaveAttribute("href", "/crises?crisis=ukraine-war");
});

test("WebGL disabled: list, preview, map/directory and profile continuity still works", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      contextId: string,
      ...args: unknown[]
    ) {
      if (contextId === "webgl2" || contextId === "webgl") {
        return null;
      }
      return original.call(this, contextId as never, ...(args as never[]));
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await page.goto(`/explore${SHARED_QUERY}`);

  // Globe is unavailable, but the equivalent list + preview carry the
  // identical journey with no account and no WebGL.
  await expect(page.getByText(/3D globe unavailable/i)).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Ukraine war/i })
  ).toBeVisible();
  const preview = page.getByRole("region", {
    name: /Crisis preview: Ukraine war/i,
  });
  await expect(preview).toBeVisible();
  await expect(
    preview.getByRole("link", { name: /View Ukraine war.*crisis profile/i })
  ).toHaveAttribute("href", `/crises/ukraine-war${SHARED_QUERY}`);

  // Preview -> operational map/directory without WebGL.
  await preview
    .getByRole("link", { name: /View Ukraine war.*operational map/i })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/crises\\?${SHARED_QUERY.slice(1)}`)
  );
  await expect(
    page.getByRole("heading", { level: 2, name: /crisis directory/i })
  ).toBeVisible();
  await expect(page.getByText(/Ukraine war/).first()).toBeVisible();
});
