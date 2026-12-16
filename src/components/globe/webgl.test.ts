import { afterEach, describe, expect, it, vi } from "vitest";
import { isWebGLAvailable } from "./webgl";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("isWebGLAvailable", () => {
  it("returns false when no WebGL context can be created (jsdom/default)", () => {
    const spy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(null);
    expect(isWebGLAvailable()).toBe(false);
    spy.mockRestore();
  });

  it("returns false when context creation throws", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => {
        throw new Error("WebGL blocked");
      }
    );
    expect(isWebGLAvailable()).toBe(false);
  });

  it("returns true when a WebGL2 context can be created", () => {
    const fakeGl = {
      getExtension: () => ({ loseContext: () => undefined }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      fakeGl as unknown as RenderingContext
    );
    expect(isWebGLAvailable()).toBe(true);
  });
});
