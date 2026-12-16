import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "../../domain/index";
import GlobeSection from "./GlobeSection";

function stubReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? matches : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    }))
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderSection() {
  return render(
    <GlobeSection
      crises={sampleDataset.crises}
      selectedCrisisId={null}
      onSelect={vi.fn()}
    />
  );
}

describe("GlobeSection (WebGL unavailable in jsdom)", () => {
  it("announces reduced motion and keeps the text fallback", () => {
    stubReducedMotion(true);
    renderSection();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(
      /3D globe unavailable \(WebGL unavailable\)/i
    );
    expect(status).toHaveTextContent(
      /Reduced-motion preference detected: auto-rotation off/i
    );
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("omits the reduced-motion note when motion is allowed", () => {
    stubReducedMotion(false);
    renderSection();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(
      /3D globe unavailable \(WebGL unavailable\)/i
    );
    expect(status).not.toHaveTextContent(/Reduced-motion preference detected/i);
  });
});
