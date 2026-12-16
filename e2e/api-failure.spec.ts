import { expect, test } from "@playwright/test";

/**
 * Ticket 13, spec §5: when the D1-backed API fails, pages must show an
 * honest error state — never bundled sample data presented as live.
 * (This spec deliberately uses the plain Playwright test, bypassing the
 * hermetic fixture in ./fixtures.)
 */
test("API failure shows error state, no stale sample content", async ({
  page,
}) => {
  await page.route("**/v1/dataset", async (route) => {
    await route.fulfill({ status: 503, body: "service unavailable" });
  });

  await page.goto("/crises");

  const alert = page.getByRole("alert");
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(/data could not be loaded/i);

  // No stale-as-live content: no crisis names, no sample banner claim.
  await expect(page.getByRole("heading", { name: /sudan/i })).toHaveCount(0);
  await expect(
    page.getByText(/illustrative only, not live crisis information/i)
  ).toHaveCount(0);

  // Retry is offered and stays in the error state while the API is down.
  await page.getByRole("button", { name: /try again/i }).click();
  await expect(alert).toBeVisible();
});
