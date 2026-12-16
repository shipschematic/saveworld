import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ExplorePage from "./ExplorePage";

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
}

function renderExplore(route = "/explore", now?: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ExplorePage now={now} />
      <LocationProbe />
    </MemoryRouter>
  );
}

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
  vi.useRealTimers();
});

describe("explore globe route (WebGL unavailable in jsdom)", () => {
  it("renders accessible crisis list fallback with sample label, not blank globe", async () => {
    renderExplore();
    expect(
      screen.getByRole("heading", { level: 1, name: /explore/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/sample data — illustrative only/i)
    ).toBeInTheDocument();
    // Equivalent non-3D path: same crises as seed dataset, as buttons.
    expect(
      screen.getByRole("button", {
        name: /Sudan conflict.*conflict.*deteriorating.*critical/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Ukraine war.*conflict.*ongoing.*high/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Gaza humanitarian emergency/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Myanmar earthquake 2025.*natural-disaster.*recovery.*moderate/i,
      })
    ).toBeInTheDocument();
    // Honest fallback notice instead of broken canvas.
    expect(
      screen.getByText(/3D globe unavailable|text list/i)
    ).toBeInTheDocument();
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("selecting a crisis by pointer moves shared selected-crisis URL param and shows preview", async () => {
    renderExplore("/explore", "2026-06-15T12:00:00.000Z");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Sudan conflict/i }));
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "crisis=sudan-conflict"
    );
    expect(
      screen.getByRole("heading", { level: 2, name: /Sudan conflict/i })
    ).toBeInTheDocument();
    const preview = screen.getByRole("region", {
      name: /Crisis preview: Sudan conflict/i,
    });
    expect(
      within(preview).getByText(/Armed conflict in Sudan/i)
    ).toBeInTheDocument();
    expect(within(preview).getByText(/deteriorating/)).toBeInTheDocument();
    expect(within(preview).getByText(/critical/)).toBeInTheDocument();
    // Injected reference instant: Sudan reviewed 2026-06-10, instant 2026-06-15.
    expect(
      within(preview).getByText(/freshness:\s*current/i)
    ).toBeInTheDocument();
    expect(within(preview).getByText(/10 June 2026/)).toBeInTheDocument();
    // Source attribution resolved from attribution.sourceIds.
    expect(within(preview).getByText(/UNHCR Data Portal/)).toBeInTheDocument();
    expect(
      within(preview).getByText(/World Food Programme/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Sudan conflict.*crisis profile/i })
    ).toHaveAttribute("href", "/crises/sudan-conflict");
  });

  it("keyboard activation selects crisis and preview shows stale freshness for Myanmar", async () => {
    renderExplore("/explore", "2026-06-15T12:00:00.000Z");
    const user = userEvent.setup();
    const button = screen.getByRole("button", {
      name: /Myanmar earthquake 2025/i,
    });
    button.focus();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "crisis=myanmar-earthquake-2025"
    );
    expect(
      screen.getByRole("heading", { level: 2, name: /Myanmar earthquake/i })
    ).toBeInTheDocument();
    // Intentionally stale at capture (reviewed 2026-03-02): must show, not hide.
    const preview = screen.getByRole("region", {
      name: /Crisis preview: Myanmar/i,
    });
    expect(
      within(preview).getByText(/freshness:\s*stale/i)
    ).toBeInTheDocument();
    expect(within(preview).getByText(/2 March 2026/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Myanmar earthquake.*crisis profile/i })
    ).toHaveAttribute("href", "/crises/myanmar-earthquake-2025");
  });

  it("initial URL crisis param selects that crisis on load", () => {
    renderExplore("/explore?crisis=ukraine-war");
    expect(
      screen.getByRole("heading", { level: 2, name: /Ukraine war/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Ukraine war/i })
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/12 June 2026/)).toBeInTheDocument();
  });

  it("reduced-motion preference is announced and stops auto-rotation", () => {
    stubReducedMotion(true);
    renderExplore();
    expect(
      screen.getByText(
        /reduced-motion|auto-rotation (off|is off)|rotation.*off/i
      )
    ).toBeInTheDocument();
    // Essential info not hidden behind animation: list still operable.
    expect(
      screen.getByRole("button", { name: /Sudan conflict/i })
    ).toBeInTheDocument();
  });

  it("defaults to the unified reference instant: Sudan is stale in Dec 2026, capture date is provenance only", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    renderExplore();
    expect(screen.getByText(/sample data/i)).toBeInTheDocument();
    expect(screen.getByText(/captured 15 June 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/provenance only/i)).toBeInTheDocument();
    expect(screen.queryByText(/assessed at sample capture/i)).toBeNull();
    const button = screen.getByRole("button", { name: /Sudan conflict/i });
    expect(button).toHaveTextContent(/freshness:\s*stale/i);
    fireEvent.click(button);
    const preview = screen.getByRole("region", {
      name: /Crisis preview: Sudan conflict/i,
    });
    expect(
      within(preview).getByText(/freshness:\s*stale/i)
    ).toBeInTheDocument();
    expect(within(preview).queryByText(/at sample capture/i)).toBeNull();
  });
});
