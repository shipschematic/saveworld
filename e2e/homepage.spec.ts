import { expect, test } from "@playwright/test";

/**
 * Ticket 29: homepage as genuine global entry surface.
 *
 * Primary seam from spec #17: homepage → Explore → crisis profile.
 * Deterministic: WebGL disabled (globe on Explore), no tile-server
 * dependence, real-time clock untouched — freshness assertions only
 * check the labelled freshness/unknown/sample states render.
 */

async function disableWebGL(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      contextId: string,
      ...args: unknown[]
    ) {
      if (contextId === "webgl2" || contextId === "webgl") return null;
      return original.call(this, contextId as never, ...(args as never[]));
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
}

test("homepage → Explore → crisis profile journey passes with sample and freshness in context", async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto("/");

  const main = page.getByRole("main");
  await expect(main.getByText(/Sample data/i).first()).toBeVisible();
  await expect(main.getByText(/not comprehensive/i).first()).toBeVisible();
  await expect(
    main.getByText(/never as zero, and never as absence of need/i)
  ).toBeVisible();
  // Actual dataset selection rendered on the homepage itself.
  await expect(
    main.getByRole("link", { name: /Sudan conflict \(sample record\)/i })
  ).toBeVisible();
  await expect(main.getByText(/Freshness:/).first()).toBeVisible();
  // No external donation destination is exposed from the homepage.
  await expect(main.locator('a[href^="http"]')).toHaveCount(0);

  await main.getByRole("link", { name: "Explore" }).click();
  await expect(page).toHaveURL(/\/explore$/);
  await page.getByRole("button", { name: /Sudan conflict/i }).click();
  const preview = page.getByRole("region", {
    name: /Crisis preview: Sudan conflict/i,
  });
  await expect(preview).toBeVisible();
  await preview
    .getByRole("link", { name: /View Sudan conflict.*crisis profile/i })
    .click();

  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/i })
  ).toBeVisible();
  await expect(page.getByText(/Freshness:/).first()).toBeVisible();
  await expect(page.getByText(/Sample data/i).first()).toBeVisible();
});

test("reveal motion is decorative and disabled under reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const reduced = page.locator("[data-reveal]").first();
  await expect(reduced).toBeVisible();
  await expect(reduced).toHaveCSS("opacity", "1");
  await expect(reduced).toHaveCSS("animation-name", "none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(page.locator("[data-reveal]").first()).toHaveCSS(
    "animation-name",
    "reveal-rise"
  );
});

test("homepage selections and pathways link to their working surfaces", async ({
  page,
}) => {
  await page.goto("/");
  const main = page.getByRole("main");

  // The crisis band is a bounded selection, not a feed.
  await expect(
    main.getByRole("region", { name: "Crises in view" }).getByRole("listitem")
  ).toHaveCount(3);

  // Crisis selection → crisis profile.
  await main
    .getByRole("link", { name: /Sudan conflict \(sample record\)/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/crises\/sudan-conflict$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Sudan conflict/i })
  ).toBeVisible();

  // Pathway links → their listing surfaces.
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Donate" }).click();
  await expect(page).toHaveURL(/\/donate$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /donate/i })
  ).toBeVisible();

  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Needs" }).click();
  await expect(page).toHaveURL(/\/needs$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /needs/i })
  ).toBeVisible();

  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Stories" }).click();
  await expect(page).toHaveURL(/\/stories$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /stories/i })
  ).toBeVisible();
});
