import { expect, test } from "@playwright/test";

/**
 * Ticket 30 (draft 13 of spec 17): functional global search.
 * Primary seam: header search → URL ?q= → grouped results → destination.
 * Query restored on direct load, refresh, Back and Forward.
 */

test("header search finds grouped results and crisis destination works", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: /search/i }).fill("ukraine");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=ukraine$/);
  await expect(page.getByText(/results for .ukraine./i)).toBeVisible();
  // Grouped/labelled by type
  await expect(page.getByRole("heading", { name: /crises/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /needs/i })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /opportunities/i })
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /stories/i })).toBeVisible();
  // Limitation stated instead of fake results for non-indexed types
  await expect(
    page.getByText(/does not include donation appeals/i)
  ).toBeVisible();

  await page
    .getByRole("link", { name: /^Ukraine war \(sample record\)$/i })
    .click();
  await expect(page).toHaveURL(/\/crises\/ukraine-war$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Ukraine war/i })
  ).toBeVisible();
});

test("direct load and refresh restore query in results and header box", async ({
  page,
}) => {
  await page.goto("/search?q=sudan");
  await expect(page.getByText(/results for .sudan./i)).toBeVisible();
  await expect(page.getByRole("searchbox", { name: /search/i })).toHaveValue(
    "sudan"
  );
  await page.reload();
  await expect(page.getByText(/results for .sudan./i)).toBeVisible();
  await expect(page.getByRole("searchbox", { name: /search/i })).toHaveValue(
    "sudan"
  );
});

test("Back and Forward restore the header search box from the URL", async ({
  page,
}) => {
  await page.goto("/search?q=sudan");
  await expect(page.getByRole("searchbox", { name: /search/i })).toHaveValue(
    "sudan"
  );
  await page.getByRole("searchbox", { name: /search/i }).fill("ukraine");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=ukraine$/);
  await expect(page.getByRole("searchbox", { name: /search/i })).toHaveValue(
    "ukraine"
  );

  await page.goBack();
  await expect(page).toHaveURL(/\/search\?q=sudan$/);
  await expect(page.getByRole("searchbox", { name: /search/i })).toHaveValue(
    "sudan"
  );
  await expect(page.getByText(/results for .sudan./i)).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/\/search\?q=ukraine$/);
  await expect(page.getByRole("searchbox", { name: /search/i })).toHaveValue(
    "ukraine"
  );
});

test("empty results are honest: explain query, never imply no need, offer revise/clear", async ({
  page,
}) => {
  await page.goto("/search?q=zzzznoresult");
  await expect(
    page.getByRole("heading", { name: /no results for .zzzznoresult./i })
  ).toBeVisible();
  await expect(
    page.getByText(/does not mean there is no humanitarian need/i)
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /revise search/i })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /clear search/i })).toBeVisible();
});

test("unverified organization is labelled unverified, never trusted", async ({
  page,
}) => {
  await page.goto("/search?q=example%20community");
  await expect(page.getByText(/UNVERIFIED/i).first()).toBeVisible();
  await expect(
    page.getByText(/not a trusted donation destination/i)
  ).toBeVisible();
});

test("need result links to its anchored card on /needs", async ({ page }) => {
  await page.goto("/search?q=ukraine%20shelter");
  const needLink = page
    .getByRole("link", { name: /Shelter and housing/i })
    .first();
  await expect(needLink).toHaveAttribute("href", "/needs#need-ukraine-shelter");
  await needLink.click();
  await expect(page).toHaveURL(/\/needs#need-ukraine-shelter$/);
  await expect(page.locator("#need-ukraine-shelter")).toBeVisible();
});
