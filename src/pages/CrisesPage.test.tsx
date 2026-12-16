import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Crisis } from "../domain/index";

const mapState = vi.hoisted(() => ({
  throwOnRender: false,
  crisesSeen: [] as Crisis[][],
}));

vi.mock("../components/map/CrisisMap", () => ({
  default: ({
    crises,
    selectedCrisisId,
    onSelectCrisis,
  }: {
    crises: Crisis[];
    selectedCrisisId: string | null;
    onSelectCrisis: (crisis: Crisis) => void;
  }) => {
    if (mapState.throwOnRender) throw new Error("map chunk exploded");
    mapState.crisesSeen.push(crises);
    const mappable = crises.filter((c) => c.location !== null);
    return (
      <div data-testid="crisis-map">
        <p>Selected on map: {selectedCrisisId ?? "none"}</p>
        {mappable.map((crisis) => (
          <button
            key={crisis.id}
            type="button"
            aria-label={`Show ${crisis.name} on map`}
            aria-pressed={selectedCrisisId === crisis.id}
            onClick={() => onSelectCrisis(crisis)}
          >
            {crisis.name}
          </button>
        ))}
      </div>
    );
  },
}));

import CrisesPage from "./CrisesPage";

// Fixed "now" inside the sample capture window: Sudan/Ukraine/Gaza records
// are current, Myanmar (reviewed 2026-03-02) is stale.
const NOW = "2026-06-15T12:00:00.000Z";

function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="location-search">{location.search}</output>
      <button type="button" onClick={() => navigate(-1)}>
        probe back
      </button>
      <button type="button" onClick={() => navigate(1)}>
        probe forward
      </button>
    </>
  );
}

function renderPage(route = "/crises", now: string | null = NOW) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/crises" element={<CrisesPage now={now ?? undefined} />} />
        <Route
          path="/crises/:slug"
          element={<div>crisis profile placeholder</div>}
        />
      </Routes>
      <LocationProbe />
    </MemoryRouter>
  );
}

function cardFor(name: RegExp): HTMLElement {
  const heading = screen.getByRole("heading", { name, level: 3 });
  const card = heading.closest("article");
  if (!card) throw new Error("crisis card not found");
  return card;
}

function stubScrollIntoView() {
  const scrollIntoView = vi.fn();
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: scrollIntoView,
  });
  return scrollIntoView;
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
  mapState.throwOnRender = false;
  mapState.crisesSeen.length = 0;
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("crisis directory (ticket 04)", () => {
  it("lists the four seed crises with status, freshness, attribution and confidence", () => {
    renderPage();
    for (const name of [
      /Sudan conflict/i,
      /Ukraine war/i,
      /Gaza/i,
      /Myanmar/i,
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    const sudan = cardFor(/Sudan conflict/i);
    expect(within(sudan).getByText(/Deteriorating/)).toBeInTheDocument();
    expect(within(sudan).getByText(/UNHCR Data Portal/)).toBeInTheDocument();
    expect(within(sudan).getAllByText(/10 Jun 2026/).length).toBeGreaterThan(0);
    expect(within(sudan).getByText(/Current/)).toBeInTheDocument();
    expect(within(sudan).getByText(/Medium confidence/)).toBeInTheDocument();
  });

  it("flags stale Myanmar rather than presenting it as live, and never shows unknown as zero", () => {
    renderPage();
    const myanmar = cardFor(/Myanmar earthquake/i);
    expect(within(myanmar).getByText(/Stale/)).toBeInTheDocument();
    expect(within(myanmar).getAllByText(/2 Mar 2026/).length).toBeGreaterThan(
      0
    );
    expect(within(myanmar).getByText(/not current/i)).toBeInTheDocument();
    expect(
      within(myanmar).getByText(/unknown is not zero/i)
    ).toBeInTheDocument();
    expect(
      within(myanmar).getByText(/Affected people: unknown/i)
    ).toBeInTheDocument();
  });

  it("labels the sample dataset honestly", () => {
    renderPage();
    expect(screen.getByText(/Sample data/i)).toBeInTheDocument();
  });

  it("defaults to the unified reference instant: Sudan is stale in Dec 2026 with capture date as provenance", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    renderPage("/crises", null);
    expect(screen.getByText(/Sample data/i)).toBeInTheDocument();
    expect(
      screen.getByText(/captured 15 Jun 2026|15 June 2026/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/provenance only/i)).toBeInTheDocument();
    const sudan = cardFor(/Sudan conflict/i);
    expect(within(sudan).getByText(/Stale/)).toBeInTheDocument();
    expect(within(sudan).queryByText(/Current/)).toBeNull();
  });

  it("links every crisis by stable slug to its profile route", () => {
    renderPage();
    expect(
      within(cardFor(/Sudan conflict/i))
        .getByRole("link", { name: /Sudan conflict.*profile|View.*Sudan/i })
        .getAttribute("href")
    ).toBe("/crises/sudan-conflict?crisis=sudan-conflict");
    expect(
      within(cardFor(/Myanmar/i))
        .getByRole("link", {
          name: /Myanmar.*profile|View.*Myanmar/i,
        })
        .getAttribute("href")
    ).toBe("/crises/myanmar-earthquake-2025?crisis=myanmar-earthquake-2025");
  });

  it("filters by search text, category, status and region", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/search crises/i), "myanmar");
    expect(
      screen.getByRole("heading", { name: /Myanmar/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Sudan conflict/i })
    ).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText(/search crises/i));

    await user.click(screen.getByLabelText(/natural disaster/i));
    expect(
      screen.getByRole("heading", { name: /Myanmar/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Ukraine war/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/natural disaster/i));

    await user.click(screen.getByLabelText(/deteriorating/i));
    expect(
      screen.getByRole("heading", { name: /Sudan conflict/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Gaza/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Ukraine war/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/deteriorating/i));

    await user.click(screen.getByLabelText(/^europe$/i));
    expect(
      screen.getByRole("heading", { name: /Ukraine war/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Sudan conflict/i })
    ).not.toBeInTheDocument();
  });

  it("filters by opportunity availability and under-addressed state honestly", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByLabelText(/open opportunities/i));
    expect(
      screen.getByRole("heading", { name: /Sudan conflict/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Myanmar/i })
    ).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(/open opportunities/i));

    await user.click(screen.getByLabelText(/under-addressed/i));
    expect(screen.getByText(/no crises match/i)).toBeInTheDocument();
    expect(screen.getByText(/does not mean/i)).toBeInTheDocument();
  });

  it("clear filters restores the full directory", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText(/search crises/i), "zzzz-no-match");
    expect(screen.getByText(/no crises match/i)).toBeInTheDocument();
    await user.click(
      screen.getAllByRole("button", { name: /clear filters/i })[0]
    );
    expect(
      screen.getByRole("heading", { name: /Sudan conflict/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Myanmar/i })
    ).toBeInTheDocument();
  });

  it("selecting from the directory syncs the map stub, preview and URL", async () => {
    const user = userEvent.setup();
    renderPage();
    const sudan = cardFor(/Sudan conflict/i);
    await user.click(
      within(sudan).getByRole("button", {
        name: /show on map: Sudan/i,
      })
    );
    expect(screen.getByTestId("crisis-map")).toHaveTextContent(
      "Selected on map: crisis-sudan-conflict"
    );
    const preview = screen.getByRole("region", { name: /selected crisis/i });
    expect(within(preview).getByText(/Sudan conflict/)).toBeInTheDocument();
    expect(
      within(preview).getByRole("link", { name: /view.*profile/i })
    ).toHaveAttribute("href", "/crises/sudan-conflict?crisis=sudan-conflict");
  });

  it("carries selection and filters to the profile and globe, and seeds card profiles (ticket 32)", () => {
    renderPage(
      "/crises?q=ukraine&category=conflict&status=ongoing&region=europe&crisis=ukraine-war"
    );
    const carried =
      "q=ukraine&category=conflict&status=ongoing&region=europe&crisis=ukraine-war";
    const preview = screen.getByRole("region", { name: /selected crisis/i });
    expect(
      within(preview).getByRole("link", { name: /view.*profile/i })
    ).toHaveAttribute("href", `/crises/ukraine-war?${carried}`);
    expect(
      screen.getByRole("link", { name: /explore.*globe|globe.*explore/i })
    ).toHaveAttribute("href", `/explore?${carried}`);
    const ukraine = cardFor(/Ukraine war/i);
    expect(
      within(ukraine)
        .getByRole("link", { name: /Ukraine war.*profile|View.*Ukraine/i })
        .getAttribute("href")
    ).toBe(`/crises/ukraine-war?${carried}`);
  });

  it("selecting on the map syncs the directory preview", async () => {
    const user = userEvent.setup();
    renderPage();
    const map = screen.getByTestId("crisis-map");
    await user.click(
      within(map).getByRole("button", { name: /Show .*Ukraine.* on map/i })
    );
    const preview = screen.getByRole("region", { name: /selected crisis/i });
    expect(within(preview).getByText(/Ukraine war/)).toBeInTheDocument();
    const ukraine = cardFor(/Ukraine war/i);
    expect(
      within(ukraine).getByRole("button", { name: /selected/i })
    ).toBeInTheDocument();
  });

  it("selecting on the map scrolls the preview into view and moves focus to it", async () => {
    const user = userEvent.setup();
    const scrollIntoView = stubScrollIntoView();
    renderPage();
    const map = screen.getByTestId("crisis-map");
    await user.click(
      within(map).getByRole("button", { name: /Show .*Ukraine.* on map/i })
    );
    const preview = screen.getByRole("region", { name: /selected crisis/i });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
      behavior: "smooth",
    });
    expect(preview).toHaveFocus();
    expect(preview).toHaveAttribute("tabindex", "-1");

    // Unrelated filter changes keep the selection but must not scroll again.
    await user.click(screen.getByLabelText(/natural disaster/i));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("map selection scrolls instantly when reduced motion is preferred", async () => {
    stubReducedMotion(true);
    const user = userEvent.setup();
    const scrollIntoView = stubScrollIntoView();
    renderPage();
    const map = screen.getByTestId("crisis-map");
    await user.click(
      within(map).getByRole("button", { name: /Show .*Gaza.* on map/i })
    );
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
      behavior: "auto",
    });
  });

  it("directory selection does not scroll the page", async () => {
    const user = userEvent.setup();
    const scrollIntoView = stubScrollIntoView();
    renderPage();
    const sudan = cardFor(/Sudan conflict/i);
    await user.click(
      within(sudan).getByRole("button", { name: /show on map: Sudan/i })
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("deep links and Back/Forward restore selection without forcing scrolls", async () => {
    const user = userEvent.setup();
    const scrollIntoView = stubScrollIntoView();
    render(
      <MemoryRouter
        initialEntries={["/crises", "/crises?crisis=ukraine-war"]}
        initialIndex={1}
      >
        <Routes>
          <Route path="/crises" element={<CrisesPage now={NOW} />} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    );
    expect(
      screen.getByRole("region", { name: /selected crisis/i })
    ).toBeInTheDocument();
    expect(scrollIntoView).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /probe back/i }));
    expect(scrollIntoView).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /probe forward/i }));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("selection-only URL changes do not rebuild the map crisis list", async () => {
    const user = userEvent.setup();
    renderPage();
    const before = mapState.crisesSeen[mapState.crisesSeen.length - 1];
    const map = screen.getByTestId("crisis-map");
    await user.click(
      within(map).getByRole("button", { name: /Show .*Ukraine.* on map/i })
    );
    expect(mapState.crisesSeen[mapState.crisesSeen.length - 1]).toBe(before);
  });

  it("restores the selected crisis from the URL deep link", () => {
    renderPage("/crises?crisis=gaza-humanitarian-emergency");
    expect(screen.getByTestId("crisis-map")).toHaveTextContent(
      "Selected on map: crisis-gaza-emergency"
    );
    const preview = screen.getByRole("region", { name: /selected crisis/i });
    expect(
      within(preview).getByRole("heading", { name: /Gaza/ })
    ).toBeInTheDocument();
  });

  it("deep link restores search text, filters and checkbox state (ticket 31)", () => {
    renderPage(
      "/crises?q=ukraine&category=conflict&status=ongoing&region=europe"
    );
    const search = screen.getByLabelText(/search crises/i) as HTMLInputElement;
    expect(search.value).toBe("ukraine");
    expect(screen.getByLabelText(/natural disaster/i)).not.toBeChecked();
    expect(screen.getByLabelText(/^conflict$/i)).toBeChecked();
    expect(screen.getByLabelText(/^ongoing$/i)).toBeChecked();
    expect(screen.getByLabelText(/^europe$/i)).toBeChecked();
    expect(
      screen.getByRole("heading", { name: /Ukraine war/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Sudan conflict/i })
    ).not.toBeInTheDocument();
  });

  it("deep link restores open-opportunities narrowing", () => {
    renderPage("/crises?open=1");
    expect(screen.getByLabelText(/open opportunities/i)).toBeChecked();
    expect(
      screen.getByRole("heading", { name: /Sudan conflict/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Myanmar/i })
    ).not.toBeInTheDocument();
  });

  it("unknown filter values in a deep link are ignored, not fatal", () => {
    renderPage("/crises?category=bogus&status=wat&region=nowhere&open=yes");
    for (const name of [
      /Sudan conflict/i,
      /Ukraine war/i,
      /Gaza/i,
      /Myanmar/i,
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
  });

  it("search and filter interactions write the URL; toggling off removes the param", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText(/search crises/i), "myanmar");
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "q=myanmar"
    );
    await user.click(screen.getByLabelText(/natural disaster/i));
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "category=natural-disaster"
    );
    await user.click(screen.getByLabelText(/natural disaster/i));
    const search = screen.getByTestId("location-search").textContent ?? "";
    expect(search).toContain("q=myanmar");
    expect(search).not.toContain("category=");
  });

  it("clear filters removes discovery params but keeps the crisis selection", async () => {
    const user = userEvent.setup();
    renderPage("/crises?crisis=sudan-conflict&q=zzzz-no-match");
    expect(screen.getByText(/no crises match/i)).toBeInTheDocument();
    await user.click(
      screen.getAllByRole("button", { name: /clear filters/i })[0]
    );
    const search = screen.getByTestId("location-search").textContent ?? "";
    expect(search).toContain("crisis=sudan-conflict");
    expect(search).not.toContain("q=");
    // Card heading (h3) plus selected-crisis preview heading (h2).
    expect(
      screen.getAllByRole("heading", { name: /Sudan conflict/i }).length
    ).toBeGreaterThan(0);
  });

  it("Back/Forward restores prior filter and selection states", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter
        initialEntries={["/crises", "/crises?q=ukraine&crisis=ukraine-war"]}
        initialIndex={1}
      >
        <Routes>
          <Route path="/crises" element={<CrisesPage now={NOW} />} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    );
    expect(
      screen.getByRole("region", { name: /selected crisis/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /probe back/i }));
    expect(screen.getByTestId("location-search")).toHaveTextContent(/^$/);
    expect(
      screen.queryByRole("region", { name: /selected crisis/i })
    ).not.toBeInTheDocument();
    expect(
      (screen.getByLabelText(/search crises/i) as HTMLInputElement).value
    ).toBe("");
    await user.click(screen.getByRole("button", { name: /probe forward/i }));
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "q=ukraine"
    );
    expect(
      (screen.getByLabelText(/search crises/i) as HTMLInputElement).value
    ).toBe("ukraine");
    expect(
      screen.getByRole("region", { name: /selected crisis/i })
    ).toBeInTheDocument();
  });

  it("directory remains fully usable when the map fails", async () => {
    mapState.throwOnRender = true;
    renderPage();
    expect(screen.getByText(/map unavailable/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Sudan conflict/i })
    ).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByLabelText(/natural disaster/i));
    expect(
      screen.getByRole("heading", { name: /Myanmar/i })
    ).toBeInTheDocument();
  });

  it("offers a text alternative: the directory list is present without the map", () => {
    renderPage();
    expect(
      screen.getByRole("region", { name: /crisis directory/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/text alternative/i).length).toBeGreaterThan(0);
  });
});
