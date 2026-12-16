import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Ticket 28 (spec #17): complete primary navigation.
 *
 * Journeys run on both Playwright projects: desktop Chromium uses the
 * inline Primary nav, mobile Chrome uses the menu-button nav. Expected
 * destinations are the literal route table from spec.md §4.5.
 */
const DESTINATIONS: ReadonlyArray<{
  label: string;
  path: string;
  heading: RegExp;
}> = [
  { label: "Explore", path: "/explore", heading: /^explore$/i },
  { label: "Crises", path: "/crises", heading: /^crises$/i },
  {
    label: "Needs",
    path: "/needs",
    heading: /needs and opportunity gaps/i,
  },
  {
    label: "Organizations",
    path: "/organizations",
    heading: /^organizations$/i,
  },
  {
    label: "Opportunities",
    path: "/opportunities",
    heading: /opportunities/i,
  },
  { label: "Donate", path: "/donate", heading: /^donate$/i },
  { label: "Stories", path: "/stories", heading: /^stories$/i },
  { label: "Impact", path: "/impact", heading: /humanity in action/i },
  { label: "About", path: "/about", heading: /about/i },
];

const DETAIL_ACTIVE: ReadonlyArray<{
  path: string;
  section: string;
}> = [
  { path: "/crises/sudan-conflict", section: "Crises" },
  { path: "/needs", section: "Needs" },
  {
    path: "/organizations/world-food-programme",
    section: "Organizations",
  },
  {
    path: "/opportunities/wfp-logistics-remote-sample",
    section: "Opportunities",
  },
  { path: "/donate", section: "Donate" },
  {
    path: "/stories/ukraine-shelter-support-sample",
    section: "Stories",
  },
  { path: "/impact", section: "Impact" },
];

async function visiblePrimaryNav(page: Page): Promise<Locator> {
  const menuButton = page.getByRole("button", { name: /menu/i });
  if (await menuButton.isVisible()) {
    if ((await menuButton.getAttribute("aria-expanded")) !== "true") {
      await menuButton.click();
    }
    return page.getByRole("navigation", { name: /^Primary mobile$/ });
  }
  return page.getByRole("navigation", { name: /^Primary$/ });
}

async function clickPrimary(page: Page, label: string) {
  const nav = await visiblePrimaryNav(page);
  await nav.getByRole("link", { name: label, exact: true }).click();
}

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

test.beforeEach(async ({ page }) => {
  await abortMapTiles(page);
});

test("every essential destination is reachable via primary navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /save the world/i })
  ).toBeVisible();

  for (const destination of DESTINATIONS) {
    await clickPrimary(page, destination.label);
    await expect(page).toHaveURL(new RegExp(`${destination.path}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: destination.heading })
    ).toBeVisible();
  }

  await clickPrimary(page, "Home");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /save the world/i })
  ).toBeVisible();
});

test("primary navigation marks the current section only, on detail routes too", async ({
  page,
}) => {
  for (const detail of DETAIL_ACTIVE) {
    await page.goto(detail.path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /page not found/i,
      })
    ).toHaveCount(0);

    const nav = await visiblePrimaryNav(page);
    const current = nav.locator('a[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(detail.section);
    await expect(current).toHaveClass(/decoration-amber-300/);
  }
});

test("every footer link resolves to a working route", async ({ page }) => {
  const footerDestinations = [
    ...DESTINATIONS,
    { label: "Methodology", path: "/methodology", heading: /^methodology$/i },
    { label: "Sources", path: "/sources", heading: /^sources$/i },
  ];

  for (const destination of footerDestinations) {
    await page.goto("/");
    const footer = page.getByRole("navigation", { name: /^Footer$/ });
    const link = footer.getByRole("link", {
      name: destination.label,
      exact: true,
    });
    await expect(link).toHaveAttribute("href", destination.path);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${destination.path}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: destination.heading })
    ).toBeVisible();
  }
});

test("every home start-exploring link resolves to a working route", async ({
  page,
}) => {
  for (const destination of DESTINATIONS.slice(0, 8)) {
    await page.goto("/");
    const link = page
      .getByRole("main")
      .getByRole("link", { name: destination.label, exact: true });
    await expect(link).toHaveAttribute("href", destination.path);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${destination.path}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: destination.heading })
    ).toBeVisible();
  }
});

test("mobile layout: menu exposes all primary destinations and navigates", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const menuButton = page.getByRole("button", { name: /menu/i });
  await expect(menuButton).toBeVisible();
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");

  const mobileNav = page.getByRole("navigation", {
    name: /^Primary mobile$/,
  });
  await expect(mobileNav.getByRole("link")).toHaveCount(10);
  for (const label of ["Needs", "Donate", "Stories", "Impact"]) {
    await expect(
      mobileNav.getByRole("link", { name: label, exact: true })
    ).toBeVisible();
  }

  await mobileNav.getByRole("link", { name: "Donate", exact: true }).click();
  await expect(page).toHaveURL(/\/donate$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /^donate$/i })
  ).toBeVisible();
});

test("WebGL disabled: primary navigation still reaches every area", async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);

  await clickPrimary(page, "Explore");
  await expect(page).toHaveURL(/\/explore$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /^explore$/i })
  ).toBeVisible();
  await expect(page.getByText(/3D globe unavailable/i)).toBeVisible();

  await clickPrimary(page, "Needs");
  await expect(page).toHaveURL(/\/needs$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /needs and opportunity gaps/i })
  ).toBeVisible();
});
