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
    // Ticket 34: the WebGL-disabled fallback stays fully equivalent —
    // every crisis is reachable as a text button, and no globe-only
    // legend is presented as if the globe were visible.
    await expect(page.getByText(/Graticule lines are latitude/i)).toHaveCount(
      0
    );
    for (const name of [
      /Sudan conflict/i,
      /Ukraine war/i,
      /Gaza humanitarian emergency/i,
      /Myanmar earthquake 2025/i,
    ]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }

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

  // Ticket 34 primary seam (ISSUE-007): the default globe view must
  // show the complete sphere with crisis markers visible, at desktop,
  // tablet and mobile widths. Pixel evidence comes from a real canvas
  // screenshot decoded in-page: the sphere's bounding box must clear
  // every edge (not cropped) and front-facing marker colours must be
  // present (not hidden on the far hemisphere). Reduced motion makes
  // the initial framing static and deterministic for the screenshot.
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    test(`complete sphere with visible markers at ${viewport.width}×${viewport.height} (reduced motion)`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(viewport);
      await page.goto("/explore");

      const canvas = page.locator("canvas").first();
      await expect(canvas).toBeVisible({ timeout: 15000 });
      await expect(
        page.getByText(/Graticule lines are latitude/i)
      ).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth
      );
      expect(overflow).toBeLessThanOrEqual(viewport.width);

      // Screenshot the globe container (role="group", ticket 39), not
      // the canvas element: mobile overlay scrollbars can enter a
      // canvas-element clip at the right edge and fake a cropped sphere.
      const globe = page.getByRole("group", { name: /Stylised 3D globe/i });
      await expect(globe).toBeVisible();
      // Emulated mobile Chrome draws a translucent overlay scrollbar a
      // device pixel wide over the container edge. It is browser chrome,
      // not globe content, and its dark neutral colour defeats the strip
      // scan below. Hide scrollbars so the bbox is measured against the
      // true container edges (a cropped sphere would still reach them).
      await page.addStyleTag({
        content:
          "::-webkit-scrollbar { display: none; } html { scrollbar-width: none; }",
      });
      const screenshot = await globe.screenshot();
      const analysis = await page.evaluate(
        async ({ image }) => {
          const img = new Image();
          img.src = `data:image/png;base64,${image}`;
          await img.decode();
          const offscreen = document.createElement("canvas");
          offscreen.width = img.naturalWidth;
          offscreen.height = img.naturalHeight;
          const ctx = offscreen.getContext("2d");
          if (!ctx) throw new Error("2d context unavailable");
          ctx.drawImage(img, 0, 0);
          const { width, height } = offscreen;
          const data = ctx.getImageData(0, 0, width, height).data;

          // Element screenshots are clipped on device-pixel
          // boundaries. When the element sits at a fractional CSS
          // offset (the shell lays the globe out at e.g. y=1718.375)
          // or the device pixel ratio is fractional (mobile Chrome,
          // DPR 2.75), the clip can include up to one device pixel of
          // rounding plus one CSS pixel of the page behind the
          // container on each edge. That page is warm surface
          // #faf8f4 after the redesign, which is neither the slate-950
          // container nor a neutral scrollbar, so the scans below must
          // not treat it as globe content. The guard band is smaller
          // than the 2% margin asserted, so a genuinely cropped sphere
          // still fails.
          const edgeGuard = Math.ceil(window.devicePixelRatio) + 1;

          // Overlay scrollbars can add a grey strip inside the element
          // edge; exclude it from the framing evidence (a cropped
          // sphere would still reach it).
          let contentRight = width;
          stripScan: for (let x = width - 1; x >= width * 0.9; x -= 1) {
            let grey = 0;
            let total = 0;
            for (let y = 0; y < height; y += 8) {
              const i = (y * width + x) * 4;
              total += 1;
              const r = data[i] ?? 0;
              const g = data[i + 1] ?? 0;
              const b = data[i + 2] ?? 0;
              if (
                Math.abs(r - g) < 12 &&
                Math.abs(g - b) < 18 &&
                r > 40 &&
                r < 200
              ) {
                grey += 1;
              }
            }
            if (grey / total > 0.8) {
              contentRight = x;
            } else {
              break stripScan;
            }
          }
          contentRight = Math.max(contentRight, edgeGuard + 1);

          // Category colours present among the sample crises
          // (conflict red, natural-disaster orange) — markers render
          // with emissive material, so allow shading tolerance.
          const markerColors: Array<[number, number, number]> = [
            [0xf8, 0x71, 0x71],
            [0xfb, 0x92, 0x3c],
          ];
          let minX = width;
          let maxX = -1;
          let minY = height;
          let maxY = -1;
          let markerPixels = 0;
          const step = 2;
          // Element screenshots are composited opaque over the
          // slate-950 container, so "globe" pixels are those far
          // from the container background rgb(2, 6, 23).
          for (let y = edgeGuard; y < height - edgeGuard; y += step) {
            for (let x = edgeGuard; x < contentRight; x += step) {
              const i = (y * width + x) * 4;
              const r = data[i] ?? 0;
              const g = data[i + 1] ?? 0;
              const b = data[i + 2] ?? 0;
              const bgDistanceSquared =
                (r - 2) * (r - 2) + (g - 6) * (g - 6) + (b - 23) * (b - 23);
              if (bgDistanceSquared < 30 * 30) continue;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              const nearMarker = markerColors.some(
                ([mr, mg, mb]) =>
                  Math.abs(r - mr) < 70 &&
                  Math.abs(g - mg) < 70 &&
                  Math.abs(b - mb) < 70
              );
              if (nearMarker) markerPixels += 1;
            }
          }
          return {
            width,
            contentRight,
            height,
            edgeGuard,
            minX,
            maxX,
            minY,
            maxY,
            markerPixels,
          };
        },
        { image: screenshot.toString("base64") }
      );

      expect(analysis.maxX).toBeGreaterThan(-1);
      const usableHeight = analysis.height - 2 * analysis.edgeGuard;
      const usableWidth = analysis.contentRight - analysis.edgeGuard;
      const topMargin = (analysis.minY - analysis.edgeGuard) / usableHeight;
      const bottomMargin =
        (analysis.height - analysis.edgeGuard - analysis.maxY) / usableHeight;
      const leftMargin = (analysis.minX - analysis.edgeGuard) / usableWidth;
      const rightMargin = (analysis.contentRight - analysis.maxX) / usableWidth;
      // Complete sphere: clear of every canvas edge (ISSUE-007 crop).
      expect(topMargin).toBeGreaterThan(0.02);
      expect(bottomMargin).toBeGreaterThan(0.02);
      expect(leftMargin).toBeGreaterThan(0.02);
      expect(rightMargin).toBeGreaterThan(0.02);
      // The sphere is the first impression: it fills most of the frame.
      const heightFraction = (analysis.maxY - analysis.minY) / usableHeight;
      expect(heightFraction).toBeGreaterThan(0.55);
      expect(heightFraction).toBeLessThan(0.96);
      // Front-facing markers in the default view (step-2 sampling).
      expect(analysis.markerPixels).toBeGreaterThan(20);
    });
  }

  test("pointer drag rotates the globe, keeps touch scrolling off, and does not select", async ({
    page,
  }) => {
    // Reduced motion snaps the drag to its target, so before/after
    // screenshots differ only because of the drag itself.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/explore");
    const canvas = page.locator("canvas").first();
    await expect(canvas).toBeVisible({ timeout: 15000 });
    await canvas.scrollIntoViewIfNeeded();

    // On touch devices a drag must rotate the globe, not pan the page.
    expect(
      await canvas.evaluate((element) => getComputedStyle(element).touchAction)
    ).toBe("none");

    const box = await canvas.boundingBox();
    if (!box) throw new Error("canvas has no bounding box");
    const before = await canvas.screenshot();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width / 2 + 140,
      box.y + box.height / 2 + 60,
      { steps: 10 }
    );
    await page.mouse.up();
    await page.waitForTimeout(250);
    const after = await canvas.screenshot();

    expect(after.equals(before)).toBe(false);
    // Dragging is rotation, not a marker click.
    await expect(page).not.toHaveURL(/[?&]crisis=/);
  });

  test("keyboard: labelled rotate buttons and arrow keys operate the globe (ticket 39)", async ({
    page,
  }) => {
    await page.goto("/explore");
    await expect(page.locator("canvas").first()).toBeVisible({
      timeout: 15000,
    });

    // No pointer required: four labelled rotate buttons exist and are
    // at least 44px targets.
    for (const name of [
      "Rotate globe left",
      "Rotate globe right",
      "Rotate globe up",
      "Rotate globe down",
    ]) {
      const button = page.getByRole("button", { name });
      await expect(button).toBeVisible();
      await expect(button).toBeEnabled();
      const box = await button.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    // Keyboard activation of a rotate button.
    const right = page.getByRole("button", { name: "Rotate globe right" });
    await right.focus();
    await expect(right).toBeFocused();
    await page.keyboard.press("Enter");

    // Arrow keys on the focusable globe group also rotate (and do not
    // scroll the page away).
    const group = page.getByRole("group", { name: /Stylised 3D globe/i });
    await group.focus();
    await expect(group).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    await expect(group).toBeFocused();

    // The text equivalents remain available after keyboard rotation.
    await expect(page.getByText(/Graticule lines are latitude/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Sudan conflict/i })
    ).toBeVisible();
  });
});
