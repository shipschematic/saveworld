import { expect, test } from "@playwright/test";

/**
 * Ticket 37: design-token adoption evidence at the browser seam.
 * Long transparency pages gain in-page contents navigation; caution /
 * sample notes render with identical computed styling on every surface.
 */

test("methodology contents nav jumps to the trust section", async ({
  page,
}) => {
  await page.goto("/methodology");
  const nav = page.getByRole("navigation", { name: /on this page/i });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: /trust classification/i }).click();
  await expect(page).toHaveURL(/#trust-method-heading$/);
  const heading = page.locator("#trust-method-heading");
  await expect(heading).toBeVisible();
  // Fragment navigation scrolled the section heading into the viewport
  // (smooth scrolling animates, so poll until it settles).
  await expect
    .poll(async () =>
      heading.evaluate((el) => Math.round(el.getBoundingClientRect().top))
    )
    .toBeLessThan(400);
});

test("about and sources contents nav jump to their sections", async ({
  page,
}) => {
  await page.goto("/about");
  await page
    .getByRole("navigation", { name: /on this page/i })
    .getByRole("link", { name: /^mission$/i })
    .click();
  await expect(page).toHaveURL(/#mission-heading$/);
  await expect(page.locator("#mission-heading")).toBeVisible();

  await page.goto("/sources");
  await page
    .getByRole("navigation", { name: /on this page/i })
    .getByRole("link", { name: /evidence records/i })
    .click();
  await expect(page).toHaveURL(/#evidence-heading$/);
  await expect(page.locator("#evidence-heading")).toBeVisible();
});

test("sample-data caution notes share identical computed styling", async ({
  page,
}) => {
  async function noteStyle(path: string) {
    await page.goto(path);
    const note = page.getByRole("note").first();
    await expect(note).toBeVisible();
    return note.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        borderColor: cs.borderTopColor,
        backgroundColor: cs.backgroundColor,
        color: cs.color,
        borderRadius: cs.borderTopLeftRadius,
        paddingTop: cs.paddingTop,
      };
    });
  }

  const about = await noteStyle("/about");
  const stories = await noteStyle("/stories");
  const home = await noteStyle("/");
  expect(stories).toEqual(about);
  expect(home).toEqual(about);
});
