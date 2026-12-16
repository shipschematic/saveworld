import { expect, test } from "@playwright/test";

test.describe("explore globe", () => {
  test("WebGL unavailable: accessible crisis list fallback with selection and profile link", async ({
    page,
  }) => {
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

    await page.goto("/explore");

    await expect(
      page.getByRole("heading", { level: 1, name: /explore/i })
    ).toBeVisible();
    await expect(page.getByText(/3D globe unavailable/i)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);

    await page.getByRole("button", { name: /Sudan conflict/i }).click();
    await expect(page).toHaveURL(/[?&]crisis=sudan-conflict/);
    const preview = page.getByRole("region", {
      name: /Crisis preview: Sudan conflict/i,
    });
    await expect(preview).toBeVisible();
    await expect(preview.getByText(/freshness:\s*stale/i)).toBeVisible();
    await expect(page.getByText(/provenance only/i)).toBeVisible();
    await expect(page.getByText(/Sample data/i).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /View Sudan conflict.*crisis profile/i })
    ).toHaveAttribute("href", "/crises/sudan-conflict?crisis=sudan-conflict");
  });

  test("route renders usable list with or without WebGL; list-only toggle removes canvas", async ({
    page,
  }) => {
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { level: 1, name: /explore/i })
    ).toBeVisible();
    // Essential path works whether headless Chromium provides WebGL or not.
    await page.getByRole("button", { name: /Ukraine war/i }).click();
    await expect(page).toHaveURL(/[?&]crisis=ukraine-war/);
    await expect(
      page.getByRole("heading", { level: 2, name: /Ukraine war/i })
    ).toBeVisible();

    const toggle = page.getByRole("button", {
      name: /Show crisis list only/i,
    });
    if (await toggle.isVisible()) {
      // WebGL path rendered a real canvas (toggle only shows when available).
      await expect(page.locator("canvas").first()).toBeVisible();
      await toggle.click();
      await expect(page.locator("canvas")).toHaveCount(0);
      await page
        .getByRole("button", { name: /Gaza humanitarian emergency/i })
        .click();
      await expect(page).toHaveURL(/[?&]crisis=gaza-humanitarian-emergency/);
    }
  });

  test("reduced motion: auto-rotation announced off and list remains operable", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/explore");
    await expect(page.getByText(/auto-rotation off/i)).toBeVisible();
    await page
      .getByRole("button", { name: /Myanmar earthquake 2025/i })
      .click();
    await expect(page).toHaveURL(/[?&]crisis=myanmar-earthquake-2025/);
    await expect(
      page.getByRole("region", { name: /Crisis preview: Myanmar/i })
    ).toBeVisible();
  });
});
