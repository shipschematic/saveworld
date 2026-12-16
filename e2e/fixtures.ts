import { test as base, expect } from "@playwright/test";
import { sampleDataset } from "../src/domain/seed-data";

/**
 * Hermetic API fixture (ticket 13): intercepts the dataset request and
 * fulfils it with the seed dataset as API-shaped JSON, so e2e runs do
 * not depend on the live worker. The previous unmocked behaviour (real
 * network to the deployed API) made runs flaky and non-reproducible.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("**/v1/dataset", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sampleDataset),
      });
    });
    await use(page);
  },
});

export { expect };
