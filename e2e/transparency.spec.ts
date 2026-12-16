import { expect, test } from "@playwright/test";

test("transparency pages render real content and cross-link", async ({
  page,
}) => {
  await page.goto("/about");
  await expect(
    page.getByRole("heading", { level: 1, name: /about/i })
  ).toBeVisible();
  await expect(page.getByText(/never collect donations/i)).toBeVisible();
  await expect(page.getByText(/coming soon/i)).toHaveCount(0);
  await page
    .getByRole("link", { name: /^Methodology$/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/methodology$/);

  await expect(
    page.getByRole("heading", { level: 1, name: /methodology/i })
  ).toBeVisible();
  await expect(page.getByText(/no composite score/i)).toBeVisible();
  await expect(page.getByText(/within 30 days/i)).toBeVisible();
  await expect(page.getByText(/up to 90 days/i)).toBeVisible();

  await page.goto("/sources");
  await expect(
    page.getByRole("heading", { level: 1, name: /sources/i })
  ).toBeVisible();
  await expect(page.getByText(/UNHCR Data Portal/).first()).toBeVisible();
  await expect(page.getByText(/Evidence records/).first()).toBeVisible();
  await expect(page.getByText(/not live crisis information/i)).toBeVisible();
});

test("find within Sources filters registry and evidence, keeps attribution; clearing restores", async ({
  page,
}) => {
  await page.goto("/sources");
  const find = page.getByRole("searchbox", { name: /Find within/ });
  await expect(find).toBeVisible();
  await find.fill("reliefweb");
  await expect(page.getByText(/ReliefWeb/).first()).toBeVisible();
  await expect(page.getByText(/Publisher/).first()).toBeVisible();
  await expect(page.getByText(/UNHCR Data Portal/)).toHaveCount(0);
  await expect(page.getByText(/1 of \d+ sources/).first()).toBeVisible();

  await page.getByRole("button", { name: /Clear find/ }).click();
  await expect(page.getByText(/UNHCR Data Portal/).first()).toBeVisible();
});
