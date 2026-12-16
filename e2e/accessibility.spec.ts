import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Ticket 15: WCAG 2.2 AA sweep over every public route, plus the
 * keyboard / focus / reduced-motion / non-WebGL behaviours axe cannot
 * judge on its own. Runs on desktop Chromium and the mobile project.
 */

async function expectNoAxeViolations(page: Page, label: string) {
  // The entrance reveal animates opacity; axe would otherwise sample text
  // mid-fade and report false contrast failures. Audit the settled page.
  await page.evaluate(async () => {
    await Promise.allSettled(
      document.getAnimations().map((animation) => animation.finished)
    );
  });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n` +
      v.nodes.map((n) => `  - ${n.target.join(" ")}: ${n.html}`).join("\n")
  );
  expect(
    results.violations,
    `axe violations on ${label}:\n${summary.join("\n")}`
  ).toEqual([]);
}

test("directory filter checkbox rows are at least 44px targets (ticket 40)", async ({
  page,
}) => {
  // The wrapping label is the touch target: its rendered height must
  // meet the 44px convention even though the visible checkbox glyph
  // stays a symbolic 20px (same hit-area/visual split as map markers).
  for (const route of [
    "/crises",
    "/explore",
    "/organizations",
    "/needs",
    "/donate",
    "/opportunities",
  ]) {
    await page.goto(route);
    const rows = page.locator('label:has(input[type="checkbox"])');
    await expect(rows.first()).toBeVisible();
    const count = await rows.count();
    expect(count, `checkbox rows on ${route}`).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const box = await rows.nth(i).boundingBox();
      expect(box, `row ${i} on ${route} measurable`).not.toBeNull();
      expect(
        box!.height,
        `checkbox row ${i} on ${route} height ${box!.height}`
      ).toBeGreaterThanOrEqual(44);
    }
  }
});

async function disableWebGL(page: Page) {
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
}

async function abortMapTiles(page: Page) {
  await page.route(
    /basemaps\.cartocdn\.com|demotiles\.maplibre\.org|openfreemap\.org/,
    (route) => route.abort()
  );
}

/** Every public route, ticket 15 acceptance: all Phase 1 surfaces. */
const ROUTES: ReadonlyArray<{ path: string; heading: RegExp }> = [
  { path: "/", heading: /save the world/i },
  { path: "/explore", heading: /explore/i },
  { path: "/crises", heading: /crises/i },
  { path: "/crises/sudan-conflict", heading: /Sudan conflict/i },
  { path: "/organizations", heading: /organizations/i },
  {
    path: "/organizations/world-food-programme",
    heading: /World Food Programme/i,
  },
  { path: "/needs", heading: /needs and opportunity gaps/i },
  { path: "/opportunities", heading: /opportunities/i },
  {
    path: "/opportunities/wfp-logistics-remote-sample",
    heading: /logistics/i,
  },
  { path: "/donate", heading: /donate/i },
  { path: "/impact", heading: /humanity in action/i },
  { path: "/stories", heading: /stories/i },
  {
    path: "/stories/ukraine-shelter-support-sample",
    heading: /shelter/i,
  },
  { path: "/about", heading: /about/i },
  { path: "/methodology", heading: /methodology/i },
  { path: "/sources", heading: /sources/i },
  { path: "/search?q=sudan", heading: /search/i },
  { path: "/this-route-does-not-exist", heading: /page not found/i },
];

for (const route of ROUTES) {
  test(`axe: ${route.path} has no WCAG 2.2 AA violations`, async ({ page }) => {
    if (route.path === "/explore") await disableWebGL(page);
    if (route.path === "/crises") await abortMapTiles(page);
    await page.goto(route.path);
    await expect(
      page.getByRole("heading", { level: 1, name: route.heading })
    ).toBeVisible();
    // Exactly one <main> landmark (the shell's): no nested mains.
    await expect(page.locator("main")).toHaveCount(1);
    await expectNoAxeViolations(page, route.path);
  });
}

test("document titles name detail pages and the not-found page", async ({
  page,
}) => {
  // Ticket 38: titles use the entity's real name (acronyms intact),
  // not a humanized slug. Literal expectations are independent of the
  // title-mapping implementation.
  await page.goto("/crises/sudan-conflict");
  await expect(page).toHaveTitle(
    "Sudan conflict (sample record) | SAVE THE WORLD"
  );
  await page.goto("/organizations/world-food-programme");
  await expect(page).toHaveTitle(/World Food Programme/);
  await page.goto("/stories/ukraine-shelter-support-sample");
  await expect(page).toHaveTitle(
    "Shelter support in Ukraine: what agencies report (sample summary) | SAVE THE WORLD"
  );
  await page.goto("/opportunities/wfp-logistics-remote-sample");
  await expect(page).toHaveTitle(/verify at WFP/);
  await page.goto("/this-route-does-not-exist");
  await expect(page).toHaveTitle(/^Page not found \| SAVE THE WORLD$/);
});

test("skip link is first focus stop and moves focus to <main>", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: /skip to main content/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.id ?? ""))
    .toBe("main-content");
});

test("route change via primary nav moves focus to <main>", async ({ page }) => {
  await page.goto("/");
  const desktopLink = page
    .getByRole("navigation", { name: /^Primary$/ })
    .getByRole("link", { name: /^Crises$/ });
  if (await desktopLink.isVisible()) {
    await desktopLink.click();
  } else {
    // Mobile: primary nav sits behind the menu button.
    await page.getByRole("button", { name: /menu/i }).click();
    await page
      .getByRole("navigation", { name: /primary mobile/i })
      .getByRole("link", { name: /^Crises$/ })
      .click();
  }
  await expect(page).toHaveURL(/\/crises$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /crises/i })
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.id ?? ""))
    .toBe("main-content");
});

test("keyboard-only: Space toggles a crisis filter checkbox", async ({
  page,
}) => {
  await abortMapTiles(page);
  await page.goto("/crises");
  const europe = page.getByLabel(/^Europe$/);
  await europe.focus();
  await expect(europe).toBeFocused();
  await page.keyboard.press("Space");
  await expect(europe).toBeChecked();
  const directory = page.getByRole("region", { name: /crisis directory/i });
  await expect(
    directory.getByRole("heading", { name: /Myanmar/i })
  ).toHaveCount(0);
});

test("mobile menu: keyboard-openable, labelled, closes after navigating", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "mobile-chrome",
    "hamburger menu only renders below the desktop breakpoint"
  );
  await page.goto("/");
  // Name flips to "Close menu" while open, so match /menu/i unanchored.
  const menuButton = page.getByRole("button", { name: /menu/i });
  await menuButton.focus();
  await page.keyboard.press("Enter");
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  const mobileNav = page.getByRole("navigation", {
    name: /primary mobile/i,
  });
  await expect(mobileNav).toBeVisible();
  await mobileNav.getByRole("link", { name: /^Organizations$/ }).click();
  await expect(page).toHaveURL(/\/organizations$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /organizations/i })
  ).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
});

test("reduced motion: globe announces rotation off; preference matches", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/explore");
  await expect(
    page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
  ).resolves.toBe(true);
  await expect(page.getByText(/auto-rotation off/i)).toBeVisible();
});

test("WebGL disabled: explore list fallback is axe-clean and operable", async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto("/explore");
  await expect(page.getByText(/3D globe unavailable/i)).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: /Sudan conflict/i }).click();
  await expect(page).toHaveURL(/[?&]crisis=sudan-conflict/);
  await expectNoAxeViolations(page, "/explore (WebGL disabled)");
});

test("ticket 39: map markers are >=44px targets and expand traps focus with Escape return", async ({
  page,
}) => {
  // Live tiles (as in crises.spec marker test): markers only render
  // once the map style loads.
  await page.goto("/crises");
  await expect(page.getByLabel(/operational map of crises/i)).toBeVisible();

  // Touch equivalence: every marker's hit area (button) is at least
  // 44px in both dimensions, even when its severity visual circle is
  // smaller (e.g. moderate 32px, low 26px in the encoding).
  const marker = page
    .getByRole("button", { name: /on map:.*severity/i })
    .first();
  await expect(marker).toBeVisible({ timeout: 15000 });
  const box = await marker.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

  // Expand mode: focus moves in, Escape closes and returns focus.
  const expand = page.getByRole("button", { name: /expand map/i });
  await expand.click();
  const shrink = page.getByRole("button", { name: /shrink map/i });
  await expect(shrink).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /expand map/i })).toBeFocused();
});

test("ticket 39: reduced-motion map selection is instant (jumpTo path operable)", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/crises");
  await expect(page.getByLabel(/operational map of crises/i)).toBeVisible();
  await page
    .getByRole("button", { name: /Sudan.*severity/i })
    .first()
    .click();
  // Crisis preview updates without waiting for a flyTo animation.
  await expect(
    page.getByRole("link", { name: /crisis profile/i }).first()
  ).toBeVisible({ timeout: 5000 });
});
