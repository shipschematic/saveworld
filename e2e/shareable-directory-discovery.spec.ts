import { expect, test } from "@playwright/test";

// Ticket 33: organizations, needs, donate and opportunities filters/search
// are URL-backed like crises (ticket 31); refresh/share/Back-Forward
// restore the same view, clears stay reachable at zero results, and
// no-records vs zero-matching copy stays distinct.

async function toggleUntilChecked(
  locator: ReturnType<import("@playwright/test").Page["getByLabel"]>,
  checked: boolean
) {
  // Bounded retry: a pre-hydration click on a controlled checkbox can be
  // swallowed under load; click until the URL-backed state flips.
  await expect(async () => {
    if ((await locator.isChecked()) !== checked) await locator.click();
    if (checked) {
      await expect(locator).toBeChecked({ timeout: 2_000 });
    } else {
      await expect(locator).not.toBeChecked({ timeout: 2_000 });
    }
  }).toPass({ timeout: 15_000 });
}

test("organizations deep link restores search and facet; survives refresh", async ({
  page,
}) => {
  await page.goto("/organizations?q=world&type=international-organization");

  const search = page.getByLabel(/search organizations by name/i);
  await expect(search).toHaveValue("world");
  await expect(page.getByLabel(/international organization/i)).toBeChecked();
  await expect(
    page.getByRole("link", { name: /World Food Programme/i })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Médecins Sans Frontières/i })
  ).toHaveCount(0);

  await page.reload();
  await expect(search).toHaveValue("world");
  await expect(
    page.getByRole("link", { name: /World Food Programme/i })
  ).toBeVisible();
});

test("organizations Back/Forward restores typed (replace) then toggled (push) states", async ({
  page,
}) => {
  await page.goto("/organizations");
  const search = page.getByLabel(/search organizations by name/i);
  await search.fill("world");
  await expect(page).toHaveURL(/[?&]q=world/);

  const type = page.getByLabel(/international organization/i);
  await toggleUntilChecked(type, true);
  await expect(page).toHaveURL(/type=international-organization/);

  // Back: toggle gone, typed keyword (replace semantics) remains.
  await page.goBack();
  await expect(page).not.toHaveURL(/type=/);
  await expect(type).not.toBeChecked();
  await expect(search).toHaveValue("world");

  // Forward restores the toggle (typing used replace, so one Back
  // already removed the toggle while keeping the full keyword).
  await page.goForward();
  await expect(page).toHaveURL(/type=international-organization/);
  await expect(type).toBeChecked();
});

test("organizations zero results: honest copy and panel clear reachable", async ({
  page,
}) => {
  await page.goto("/organizations?q=zzzz-no-such-organization");
  await expect(
    page.getByText(/No organizations match your search and filters/i)
  ).toBeVisible();
  await expect(
    page.getByText(/does not mean no organization is active/i)
  ).toBeVisible();

  await page.getByRole("button", { name: /clear search and filters/i }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(
    page.getByRole("link", { name: /World Food Programme/i })
  ).toBeVisible();
});

test("needs deep link restores crisis facet; survives refresh", async ({
  page,
}) => {
  await page.goto("/needs?crisis=crisis-sudan-conflict");
  await expect(page.getByText(/2 needs shown/i)).toBeVisible();
  await expect(page.getByLabel(/Sudan conflict/i)).toBeChecked();

  await page.reload();
  await expect(page.getByText(/2 needs shown/i)).toBeVisible();
  await expect(page.getByLabel(/Sudan conflict/i)).toBeChecked();
});

test("needs Back/Forward restores gap facet toggle", async ({ page }) => {
  await page.goto("/needs");
  await toggleUntilChecked(page.getByLabel(/under-addressed/i), true);
  await expect(page).toHaveURL(/gap=under-addressed/);
  await expect(page.getByText(/0 needs shown/i)).toBeVisible();

  await page.goBack();
  await expect(page).not.toHaveURL(/gap=/);
  await expect(page.getByText(/5 needs shown/i)).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/gap=under-addressed/);
  await expect(page.getByText(/0 needs shown/i)).toBeVisible();
});

test("needs zero results from deep link: honest copy, panel clear restores list", async ({
  page,
}) => {
  await page.goto("/needs?gap=under-addressed");
  await expect(
    page.getByText(/No needs match the selected filters/i)
  ).toBeVisible();
  await expect(page.getByText(/does not mean there is no need/i)).toBeVisible();

  await page.getByRole("button", { name: /clear filters/i }).click();
  await expect(page).not.toHaveURL(/gap=/);
  await expect(page.getByText(/5 needs shown/i)).toBeVisible();
});

test("donate deep link restores search text; clear reachable in the no-eligible state", async ({
  page,
}) => {
  await page.goto("/donate?q=ukraine");
  const search = page.getByLabel(/search donation appeals/i);
  await expect(search).toHaveValue("ukraine");

  await page.reload();
  await expect(search).toHaveValue("ukraine");

  // At the real clock every sample trust assessment has expired, so the
  // eligible listing itself is empty; filters must still be clearable.
  await expect(
    page.getByText(/No eligible donation appeals are listed right now/i).first()
  ).toBeVisible();
  await page.getByRole("button", { name: /clear search and filters/i }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(search).toHaveValue("");
});

test("opportunities deep link restores search text; survives refresh", async ({
  page,
}) => {
  await page.goto("/opportunities?q=shelter");
  await expect(page.getByLabel(/search opportunities/i)).toHaveValue("shelter");
  await expect(page.getByText(/1 opportunity shown/i)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel(/search opportunities/i)).toHaveValue("shelter");
  await expect(page.getByText(/1 opportunity shown/i)).toBeVisible();
});

test("opportunities Back/Forward restores typed then toggled states", async ({
  page,
}) => {
  await page.goto("/opportunities");
  const search = page.getByLabel(/search opportunities/i);
  await search.fill("shelter");
  await expect(page).toHaveURL(/[?&]q=shelter/);

  const logistics = page.getByLabel(/^Logistics$/i);
  await toggleUntilChecked(logistics, true);
  await expect(page).toHaveURL(/type=logistics/);

  await page.goBack();
  await expect(page).not.toHaveURL(/type=/);
  await expect(logistics).not.toBeChecked();
  await expect(search).toHaveValue("shelter");
  await expect(page.getByText(/1 opportunity shown/i)).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/type=logistics/);
  await expect(logistics).toBeChecked();
});

test("opportunities zero results: honest copy and panel clear restores list", async ({
  page,
}) => {
  await page.goto("/opportunities?q=zzzz-no-such-opportunity");
  await expect(
    page.getByText(/No opportunities match your filters/i)
  ).toBeVisible();

  await page.getByRole("button", { name: /clear search and filters/i }).click();
  await expect(page).not.toHaveURL(/q=/);
  await expect(page.getByText(/3 opportunities shown/i)).toBeVisible();
});

test("donate Back/Forward restores typed then toggled states", async ({
  page,
}) => {
  await page.goto("/donate");
  const search = page.getByLabel(/search donation appeals/i);
  await search.fill("ukraine");
  await expect(page).toHaveURL(/[?&]q=ukraine/);

  const emergency = page.getByLabel(/emergency response/i);
  await toggleUntilChecked(emergency, false);
  await expect(page).toHaveURL(/appeal=/);

  await page.goBack();
  await expect(page).not.toHaveURL(/appeal=/);
  await expect(emergency).toBeChecked();
  await expect(search).toHaveValue("ukraine");

  await page.goForward();
  await expect(page).toHaveURL(/appeal=/);
  await expect(emergency).not.toBeChecked();
});
