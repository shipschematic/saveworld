import { expect, test } from "@playwright/test";

/**
 * Ticket 15: end-to-end journeys DISCOVER → UNDERSTAND → MATCH → ACT →
 * MEASURE (spec §4.4), desktop + mobile projects. Deterministic: WebGL
 * disabled where the globe is involved, no tile-server dependence.
 * Ticket 14 (admin workflows) is waived by the static-Surge decision:
 * the journey asserts there is no admin surface, nothing more.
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

test("DISCOVER → UNDERSTAND: globe list selection opens crisis profile with freshness and unknown quantities", async ({
  page,
}) => {
  await disableWebGL(page);
  await page.goto("/");
  await page
    .getByRole("link", { name: /^Explore$/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/explore$/);
  await page.getByRole("button", { name: /Sudan conflict/i }).click();
  await expect(page).toHaveURL(/[?&]crisis=sudan-conflict/);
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
  // Unknown is shown honestly, never as zero or absence of need (spec §5).
  await expect(
    page.getByText(/Unknown — not reliably reported/i).first()
  ).toBeVisible();
  await expect(page.getByText(/Sample data/i).first()).toBeVisible();
});

test("ACT: crisis-profile opportunity call lands on the opportunity detail page, never straight external (ticket 24)", async ({
  page,
}) => {
  await page.goto("/crises/sudan-conflict");
  const opps = page.getByRole("region", {
    name: /opportunities to help/i,
  });
  await expect(opps).toBeVisible();
  // No direct external application link is offered from the crisis profile.
  await expect(
    opps.getByRole("link", { name: /view opportunity through/i })
  ).toHaveCount(0);
  await opps
    .getByRole("link", { name: /view opportunity details/i })
    .first()
    .click();
  // The detail page carries eligibility/safety context before any
  // external step.
  await expect(page).toHaveURL(/\/opportunities\/wfp-logistics-remote-sample$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Logistics/i })
  ).toBeVisible();
  const apply = page.getByRole("link", { name: /Apply through/i });
  if ((await apply.count()) > 0) {
    await expect(apply).toHaveAttribute("target", "_blank");
    await expect(apply).toHaveAttribute("rel", /noopener/);
    await expect(apply).toHaveAttribute("rel", /noreferrer/);
  } else {
    await expect(
      page.getByText(/Applications are not currently open/i)
    ).toBeVisible();
  }
});

test("MATCH: organization trust and crisis relevance are separate axes", async ({
  page,
}) => {
  await page.goto("/organizations/world-food-programme");
  await expect(
    page.getByRole("heading", { level: 1, name: /World Food Programme/i })
  ).toBeVisible();
  // Trust axis: classification badge, expiry shown honestly at runtime
  // (seed assessment expired 2026-12-01; runtime clock is past that).
  await expect(page.getByText(/Trust: VERIFIED/).first()).toBeVisible();
  await expect(page.getByText(/Assessment expired/).first()).toBeVisible();
  // Relevance axis: related-crisis evidence is its own section, not a
  // trust score and never merged into one ranking.
  await expect(
    page.getByRole("heading", { name: /Related crises and crisis relevance/i })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Sudan conflict/i }).first()
  ).toBeVisible();
  // Trust transparency: basis kind and sample-editorial labelling are text,
  // and the long profile offers section navigation on the same axis.
  await expect(
    page.getByText(/sample editorial assessment/i).first()
  ).toBeVisible();
  await expect(
    page.getByText(/not independent verification/i).first()
  ).toBeVisible();
  await expect(
    page.getByText(/source kind: Platform editorial/i).first()
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: /on this page/i })
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: /on this page/i })
    .getByRole("link", { name: /trust classification/i })
    .click();
  await expect(page).toHaveURL(/#trust-heading$/);
});

test("MATCH: under-addressed need discovery shows evidence labels, no score", async ({
  page,
}) => {
  await page.goto("/needs");
  await expect(
    page.getByRole("heading", { level: 1, name: /Needs and opportunity gaps/i })
  ).toBeVisible();
  await expect(page.getByText(/no composite/i)).toBeVisible();

  await expect(page.getByText(/5 needs shown/i)).toBeVisible();

  // No seed need qualifies as under-addressed on the documented evidence
  // (unit-asserted in NeedsPage.test.tsx): the filter journey therefore
  // proves the honest empty state — missing evidence is never presented
  // as absence of need — and clear-filters restores the full list.
  // Bounded retry (ticket 31/33 pattern): a pre-hydration click on a
  // controlled checkbox can be swallowed under load.
  const underAddressed = page.getByLabel(/under-addressed/i);
  await expect(async () => {
    if (!(await underAddressed.isChecked())) await underAddressed.click();
    await expect(underAddressed).toBeChecked({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByText(/0 needs shown/i)).toBeVisible();
  await expect(
    page.getByText(/No needs match the selected filters/i)
  ).toBeVisible();
  await expect(page.getByText(/does not mean there is no need/i)).toBeVisible();
  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page.getByText(/5 needs shown/i)).toBeVisible();
});

test("MATCH: documented shortage distinguished from information gap; linked evidence inspectable (ticket 27)", async ({
  page,
}) => {
  await page.goto("/needs");
  const sudanFood = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", { name: /food and nutrition.*sudan/i }),
    })
    .first();
  await expect(sudanFood).toBeVisible();
  // Directly reported evidence and the derived assessment are separate
  // layers; seed evidence is unknown, so this card is an information
  // gap — never presented as a documented shortage.
  await expect(
    sudanFood.getByText(/directly reported evidence/i)
  ).toBeVisible();
  await expect(
    sudanFood.getByText(/derived opportunity gap assessment/i)
  ).toBeVisible();
  await expect(
    sudanFood.getByText(/^Information gap — insufficient evidence$/i)
  ).toBeVisible();
  await expect(sudanFood.getByText(/^Documented shortage$/i)).toHaveCount(0);
  await expect(
    sudanFood.getByText(/unknown.*not reliably reported/i).first()
  ).toBeVisible();

  // Linked evidence behind the apparent gap is inspectable from the card.
  const sourceLink = sudanFood.getByRole("link", {
    name: /world food programme source record/i,
  });
  await expect(sourceLink.first()).toHaveAttribute(
    "href",
    /\/sources#source-src-wfp/
  );
  await sourceLink.first().click();
  await expect(page).toHaveURL(/\/sources#source-src-wfp$/);
  await expect(
    page.getByRole("heading", { name: /world food programme/i }).first()
  ).toBeVisible();
});

test("ACT: donation CTA is external-only with official destination and last-checked date, or explicitly gated closed", async ({
  page,
}) => {
  await page.goto("/donate");
  await expect(
    page.getByRole("heading", { level: 1, name: /donate/i })
  ).toBeVisible();
  await expect(page.getByText(/does not collect/i).first()).toBeVisible();
  const cta = page
    .getByRole("link", { name: /Donate through World Food Programme/i })
    .first();
  if ((await cta.count()) > 0) {
    // Eligible path: only ever the organization's official destination.
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "https://www.wfp.org/");
    await expect(cta).toHaveAttribute("target", "_blank");
    await expect(cta).toHaveAttribute("rel", /noopener/);
    await expect(cta).toHaveAttribute("rel", /noreferrer/);
    await expect(
      page.getByText(/Destination last checked/i).first()
    ).toBeVisible();
  } else {
    // Gated path (expired trust at runtime): no appeals are presented as
    // eligible donation destinations, and no in-platform payment is offered.
    await expect(
      page.getByRole("heading", {
        name: /No eligible donation appeals are listed/i,
      })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Donate through/i })
    ).toHaveCount(0);
  }
});

test("ACT: opportunity application is external-only or explicitly gated closed", async ({
  page,
}) => {
  await page.goto("/opportunities/wfp-logistics-remote-sample");
  await expect(
    page.getByRole("heading", { level: 1, name: /Logistics/i })
  ).toBeVisible();
  const apply = page.getByRole("link", { name: /Apply through/i });
  if ((await apply.count()) > 0) {
    // Actionable path: only ever the organization's official destination.
    await expect(apply).toHaveAttribute("href", "https://www.wfp.org/");
    await expect(apply).toHaveAttribute("target", "_blank");
    await expect(apply).toHaveAttribute("rel", /noopener/);
  } else {
    // Gated path (expired trust at runtime): reasons are stated, and no
    // in-platform application form is offered instead.
    await expect(
      page.getByText(/Applications are not currently open/i)
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /submit|send application/i })
    ).toHaveCount(0);
  }
});

test("MEASURE: story detail shows publication state; impact separates verification labels", async ({
  page,
}) => {
  await page.goto("/stories");
  await page
    .getByRole("link", { name: /Shelter support in Ukraine/i })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: /Shelter support in Ukraine/i })
  ).toBeVisible();
  await expect(page.getByText(/^Published$/).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Related crisis and organizations/i })
  ).toBeVisible();

  await page.goto("/impact");
  await expect(
    page.getByRole("heading", { level: 1, name: /Humanity in Action/i })
  ).toBeVisible();
  // Seed data contains only organization-reported records, so only that
  // group renders (empty verification groups are omitted, never faked).
  await expect(
    page.getByRole("heading", { name: /Organization-reported results/i })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Emergency food assistance in Sudan/i })
  ).toBeVisible();
  // Organization-reported evidence is labelled as not independently verified.
  await expect(
    page.getByText(/reported this result itself/i).first()
  ).toBeVisible();
});

test("find within Stories filters listed published stories; clearing restores them", async ({
  page,
}) => {
  await page.goto("/stories");
  const find = page.getByRole("searchbox", { name: /Find within/ });
  await expect(find).toBeVisible();
  await find.fill("Myanmar");
  await expect(
    page.getByRole("link", { name: /Myanmar earthquake recovery/i })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Shelter support in Ukraine/i })
  ).toHaveCount(0);
  await expect(page.getByText(/1 of 2 published stories shown/)).toBeVisible();

  await find.fill("zzzznomatch");
  await expect(
    page.getByText(/No listed published stories match/)
  ).toBeVisible();
  await expect(page.getByText(/no need/i)).toBeVisible();

  await page.getByRole("button", { name: /Clear find/ }).click();
  await expect(
    page.getByRole("link", { name: /Shelter support in Ukraine/i })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Myanmar earthquake recovery/i })
  ).toBeVisible();
});

test("find within Impact filters records without changing evidence-trail groups", async ({
  page,
}) => {
  await page.goto("/impact");
  const find = page.getByRole("searchbox", { name: /Find within/ });
  await expect(find).toBeVisible();
  await find.fill("food assistance sudan");
  await expect(
    page.getByRole("heading", { name: /Emergency food assistance in Sudan/i })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Organization-reported results/i })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Shelter assistance in Ukraine/i })
  ).toHaveCount(0);
  await page.getByRole("button", { name: /Clear find/ }).click();
  await expect(
    page.getByRole("heading", { name: /Shelter assistance in Ukraine/i })
  ).toBeVisible();
});

test("search: shell search syncs q to URL; empty results are explicit", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: /search/i }).fill("ukraine");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=ukraine$/);
  await expect(page.getByText(/ukraine/i).first()).toBeVisible();

  await page.goto("/search?q=zzzznoresult");
  await expect(page.getByText(/No results/i).first()).toBeVisible();
});

test("unknown slugs and the waived admin surface render honest not-found states", async ({
  page,
}) => {
  await page.goto("/crises/no-such-crisis");
  await expect(
    page.getByRole("heading", { level: 1, name: /Crisis not found/i })
  ).toBeVisible();

  await page.goto("/organizations/no-such-organization");
  await expect(
    page.getByRole("heading", { level: 1, name: /Organization not found/i })
  ).toBeVisible();

  // Ticket 14 waived by user decision (static Surge-only frontend):
  // there is no admin route; /admin falls back to the public 404.
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { level: 1, name: /page not found/i })
  ).toBeVisible();
});
