import { expect, test } from "@playwright/test";

/**
 * Ticket 38 (spec #17): document titles name the actual entity,
 * not-found states name what was requested, history restores reading
 * position while new navigations land deliberately, and the mobile
 * menu dismisses with Escape/outside interaction.
 */

test("detail titles use entity names with acronyms intact", async ({
  page,
}) => {
  await page.goto("/crises/sudan-conflict");
  await expect(page).toHaveTitle(
    "Sudan conflict (sample record) | SAVE THE WORLD"
  );
  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/ })
  ).toBeVisible();

  await page.goto("/organizations/unhcr");
  await expect(page).toHaveTitle("UNHCR | SAVE THE WORLD");

  await page.goto("/opportunities/wfp-logistics-remote-sample");
  await expect(page).toHaveTitle(
    "Logistics support roles (sample record — verify at WFP) | SAVE THE WORLD"
  );
});

test("missing-entity pages are titled as not found", async ({ page }) => {
  const cases: Array<[string, string]> = [
    ["/crises/no-such-crisis", "Crisis not found | SAVE THE WORLD"],
    [
      "/organizations/no-such-organization",
      "Organization not found | SAVE THE WORLD",
    ],
    ["/stories/no-such-story", "Story not found | SAVE THE WORLD"],
    [
      "/opportunities/no-such-opportunity",
      "Opportunity not found | SAVE THE WORLD",
    ],
  ];
  for (const [path, title] of cases) {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /not found/i
    );
  }
});

test("wildcard not-found names the requested path and links onward", async ({
  page,
}) => {
  await page.goto("/no-such-page/deeper");
  await expect(page).toHaveTitle("Page not found | SAVE THE WORLD");
  await expect(
    page.getByRole("heading", { level: 1, name: /page not found/i })
  ).toBeVisible();
  await expect(page.getByText(/\/no-such-page\/deeper/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /return to home/i })
  ).toHaveAttribute("href", "/");
  await expect(
    page.getByRole("link", { name: /browse crises/i })
  ).toHaveAttribute("href", "/crises");
});

test("organization not-found names the requested slug", async ({ page }) => {
  await page.goto("/organizations/no-such-organization");
  await expect(
    page.getByRole("heading", { level: 1, name: /organization not found/i })
  ).toBeVisible();
  await expect(page.getByText(/no-such-organization/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /return to home/i })
  ).toHaveAttribute("href", "/");
});

test("mobile menu: Escape closes and returns focus to the toggle; outside click closes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menuButton = page.getByRole("button", { name: /menu/i });
  await expect(menuButton).toBeVisible();

  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("navigation", { name: /^Primary mobile$/ })
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(menuButton).toBeFocused();

  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("heading", { level: 1, name: /save the world/i })
    .click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
});

test("new navigation lands at top with focus on main; Back/Forward restores reading position", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await page.goto("/methodology");
  await expect(
    page.getByRole("heading", { level: 1, name: /methodology/i })
  ).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);

  // Programmatic click: a Playwright click first scrolls the footer
  // link into view, which would change the very reading position this
  // test is trying to leave behind and later restore.
  await page.evaluate(() => {
    const link = document.querySelector<HTMLAnchorElement>(
      'footer nav a[href="/sources"]'
    );
    link?.click();
  });
  await expect(page).toHaveURL(/\/sources$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /sources/i })
  ).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.id))
    .toBe("main-content");

  await page.goBack();
  await expect(page).toHaveURL(/\/methodology$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /methodology/i })
  ).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(600);

  await page.goForward();
  await expect(page).toHaveURL(/\/sources$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
