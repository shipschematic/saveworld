import { expect, test } from "@playwright/test";

// Ticket 31: one URL-backed discovery model (q, category, status, region,
// open, under, crisis) shared identically by the crisis directory and the
// explore surface; refresh/deep-link/Back-Forward restore the same view.

const SHARED_QUERY =
  "?q=ukraine&category=conflict&status=ongoing&region=europe&crisis=ukraine-war";

test("directory deep link restores keyword, filters and selection; survives refresh", async ({
  page,
}) => {
  await page.goto(`/crises${SHARED_QUERY}`);

  const directory = page.getByRole("region", { name: /crisis directory/i });
  await expect(directory.getByLabel(/search crises/i)).toHaveValue("ukraine");
  await expect(directory.getByLabel(/^Conflict$/i)).toBeChecked();
  await expect(directory.getByLabel(/^Ongoing$/i)).toBeChecked();
  await expect(directory.getByLabel(/^Europe$/i)).toBeChecked();
  await expect(
    directory.getByRole("heading", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    directory.getByRole("heading", { name: /Sudan conflict/i })
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: /selected crisis preview/i })
      .getByRole("heading", {
        name: /Ukraine war/i,
      })
  ).toBeVisible();

  await page.reload();
  await expect(directory.getByLabel(/search crises/i)).toHaveValue("ukraine");
  await expect(directory.getByLabel(/^Europe$/i)).toBeChecked();
  await expect(
    page
      .getByRole("region", { name: /selected crisis preview/i })
      .getByRole("heading", {
        name: /Ukraine war/i,
      })
  ).toBeVisible();
});

test("directory Back/Forward restores prior filter and selection states", async ({
  page,
}) => {
  await page.goto("/crises");
  const directory = page.getByRole("region", { name: /crisis directory/i });

  await directory.getByLabel(/search crises/i).fill("sudan");
  await expect(page).toHaveURL(/[?&]q=sudan/);

  // Bounded retry: a pre-hydration click on a controlled checkbox can
  // be swallowed under load; click until the URL-backed state flips.
  const conflict = directory.getByLabel(/^Conflict$/i);
  await expect(async () => {
    if (!(await conflict.isChecked())) await conflict.click();
    await expect(conflict).toBeChecked({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await expect(page).toHaveURL(/[?&]category=conflict/);

  const sudanCard = directory.locator("article", {
    has: page.getByRole("heading", { name: /Sudan conflict/i }),
  });
  await sudanCard
    .getByRole("button", { name: /Show on map.*Sudan conflict/i })
    .click();
  await expect(page).toHaveURL(/crisis=sudan-conflict/);
  await expect(
    page.getByRole("region", { name: /selected crisis preview/i })
  ).toBeVisible();

  // Back: selection gone, filters remain.
  await page.goBack();
  await expect(page).not.toHaveURL(/crisis=/);
  await expect(
    page.getByRole("region", { name: /selected crisis preview/i })
  ).toHaveCount(0);
  await expect(directory.getByLabel(/search crises/i)).toHaveValue("sudan");
  await expect(directory.getByLabel(/^Conflict$/i)).toBeChecked();

  // Back: category gone, keyword (typed with replace) remains.
  await page.goBack();
  await expect(page).not.toHaveURL(/category=/);
  await expect(directory.getByLabel(/^Conflict$/i)).not.toBeChecked();
  await expect(directory.getByLabel(/search crises/i)).toHaveValue("sudan");

  // Forward twice: category, then selection, restored.
  await page.goForward();
  await expect(directory.getByLabel(/^Conflict$/i)).toBeChecked();
  await page.goForward();
  await expect(page).toHaveURL(/crisis=sudan-conflict/);
  await expect(
    page
      .getByRole("region", { name: /selected crisis preview/i })
      .getByRole("heading", {
        name: /Sudan conflict/i,
      })
  ).toBeVisible();
});

test("explore deep link with the same params narrows identically; survives refresh", async ({
  page,
}) => {
  await page.goto(`/explore${SHARED_QUERY}`);

  await expect(page.getByLabel(/search crises/i)).toHaveValue("ukraine");
  await expect(page.getByLabel(/^Europe$/i)).toBeChecked();
  await expect(
    page.getByRole("button", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Sudan conflict/i })
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: /Crisis preview: Ukraine war/i })
  ).toBeVisible();

  await page.reload();
  await expect(page.getByLabel(/search crises/i)).toHaveValue("ukraine");
  await expect(
    page.getByRole("button", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: /Crisis preview: Ukraine war/i })
  ).toBeVisible();
});

test("a URL built on the directory opens the identical view on explore", async ({
  page,
}) => {
  await page.goto(`/crises${SHARED_QUERY}`);
  const search = new URL(page.url()).search;

  await page.goto(`/explore${search}`);
  await expect(page.getByLabel(/search crises/i)).toHaveValue("ukraine");
  await expect(
    page.getByRole("button", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Sudan conflict/i })
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: /Crisis preview: Ukraine war/i })
  ).toBeVisible();
});

test("explore zero results: honest state, clear-filters available and restores the list", async ({
  page,
}) => {
  await page.goto("/explore?q=zzzz-no-match");

  await expect(
    page.getByText(/no crises match the current filters/i)
  ).toBeVisible();
  // Honest zero results: never implies absence of need.
  await expect(
    page.getByText(/does not mean no humanitarian need/i)
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Sudan conflict/i })
  ).toHaveCount(0);

  // The zero-state clear control (last of form + empty-state buttons).
  await page
    .getByRole("button", { name: /clear filters/i })
    .last()
    .click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(
    page.getByRole("button", { name: /Sudan conflict/i })
  ).toBeVisible();
});

test("explore narrowing controls write the shared URL and narrow the globe list", async ({
  page,
}) => {
  await page.goto("/explore");

  // A pre-hydration click on a controlled checkbox can be swallowed;
  // click until the URL-backed state actually flips (bounded retry).
  const europe = page.getByLabel(/^Europe$/i);
  await expect(async () => {
    if (!(await europe.isChecked())) await europe.click();
    await expect(europe).toBeChecked({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await expect(page).toHaveURL(/[?&]region=europe/);
  await expect(
    page.getByRole("button", { name: /Ukraine war/i })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Sudan conflict/i })
  ).toHaveCount(0);

  await page.getByLabel(/search crises/i).fill("ukraine");
  await expect(page).toHaveURL(/q=ukraine/);
  await expect(page).toHaveURL(/region=europe/);
});
