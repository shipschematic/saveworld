import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import App from "../../App";

function HistoryProbe() {
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" onClick={() => navigate("/crises")}>
        probe go crises
      </button>
      <button type="button" onClick={() => navigate("/crises?q=sudan")}>
        probe go crises search
      </button>
      <button type="button" onClick={() => navigate(-1)}>
        probe back
      </button>
    </div>
  );
}

function renderApp(route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

describe("shell interactions", () => {
  it("search entry point navigates to results with query (ticket 30)", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    await user.type(
      screen.getByRole("searchbox", { name: /search/i }),
      "sudan"
    );
    await user.click(screen.getByRole("button", { name: /^search$/i }));
    expect(
      await screen.findByText(/results for .sudan./i, {}, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /crises/i })).toBeVisible();
  });

  it("mobile menu button expands navigation and link navigates", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    const button = screen.getByRole("button", { name: /menu/i });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const mobileNav = screen.getByRole("navigation", {
      name: "Primary mobile",
    });
    await user.click(within(mobileNav).getByRole("link", { name: "Crises" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /crises/i })
    ).toBeInTheDocument();
  });

  // Ticket 38: mobile menu dismissal.
  it("Escape closes the mobile menu and returns focus to the toggle", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    const button = screen.getByRole("button", { name: /menu/i });
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("navigation", { name: "Primary mobile" })
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Primary mobile" })
    ).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("outside interaction closes the mobile menu", async () => {
    const user = userEvent.setup();
    renderApp();
    const heading = await screen.findByRole("heading", {
      level: 1,
      name: /save the world/i,
    });
    const button = screen.getByRole("button", { name: /menu/i });
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    await user.click(heading);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Primary mobile" })
    ).not.toBeInTheDocument();
  });

  it("Escape with the mobile menu closed is a no-op", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    const button = screen.getByRole("button", { name: /menu/i });
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  // Ticket 38: history behaviour. jsdom cannot scroll, so the spy
  // observes the requested positions; the Playwright seam proves real
  // scroll restoration in a browser.
  it("new navigation lands at top with deliberate focus; Back restores the saved position; same-pathname state navigation keeps position", async () => {
    const scrollTo = vi.fn();
    let currentY = 0;
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      value: scrollTo,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      get: () => currentY,
    });
    try {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={["/about"]}>
          <App />
          <HistoryProbe />
        </MemoryRouter>
      );
      await screen.findByRole("heading", { level: 1, name: /about/i });
      scrollTo.mockClear();

      currentY = 500;
      await user.click(
        screen.getByRole("button", { name: /probe go crises$/ })
      );
      await screen.findByRole("heading", { level: 1, name: /^crises$/i });
      expect(scrollTo).toHaveBeenCalledWith(
        expect.objectContaining({ top: 0 })
      );
      expect(screen.getByRole("main")).toHaveFocus();

      // Same-pathname search navigation (shareable filter state) must
      // not reset scroll or steal focus.
      scrollTo.mockClear();
      currentY = 300;
      await user.click(
        screen.getByRole("button", { name: /probe go crises search/ })
      );
      expect(scrollTo).not.toHaveBeenCalled();

      // Back to the plain /crises entry restores its position (300);
      // Back again to /about restores 500.
      await user.click(screen.getByRole("button", { name: /probe back/ }));
      await screen.findByRole("heading", { level: 1, name: /^crises$/i });
      expect(scrollTo).toHaveBeenCalledWith(
        expect.objectContaining({ top: 300 })
      );

      scrollTo.mockClear();
      await user.click(screen.getByRole("button", { name: /probe back/ }));
      await screen.findByRole("heading", { level: 1, name: /about/i });
      expect(scrollTo).toHaveBeenCalledWith(
        expect.objectContaining({ top: 500 })
      );
    } finally {
      Object.defineProperty(window, "scrollTo", {
        configurable: true,
        value: () => undefined,
      });
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        get: () => 0,
      });
    }
  });

  it("marks current primary navigation link with aria-current", async () => {
    renderApp("/crises");
    await screen.findByRole("heading", { level: 1, name: /crises/i });
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(within(nav).getByRole("link", { name: "Crises" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("sets a section title for exact routes", async () => {
    renderApp("/crises");
    await screen.findByRole("heading", { level: 1, name: /crises/i });
    expect(document.title).toBe("Crises | SAVE THE WORLD");
  });

  // Ticket 38: detail titles name the actual entity (acronyms intact),
  // resolved centrally from the dataset — never a humanized slug.
  it.each([
    [
      "/crises/sudan-conflict",
      "Sudan conflict (sample record) | SAVE THE WORLD",
    ],
    [
      "/organizations/world-food-programme",
      "World Food Programme | SAVE THE WORLD",
    ],
    ["/organizations/unhcr", "UNHCR | SAVE THE WORLD"],
    [
      "/stories/ukraine-shelter-support-sample",
      "Shelter support in Ukraine: what agencies report (sample summary) | SAVE THE WORLD",
    ],
    [
      "/opportunities/wfp-logistics-remote-sample",
      "Logistics support roles (sample record — verify at WFP) | SAVE THE WORLD",
    ],
  ])(
    "sets the entity-name title for %s, not a humanized slug",
    async (route, expected) => {
      renderApp(route);
      // Shell effect runs on mount; the routed page heading proves render.
      await screen.findByRole("heading", { level: 1 });
      expect(document.title).toBe(expected);
    }
  );

  it.each([
    ["/crises/no-such-crisis", "Crisis not found | SAVE THE WORLD"],
    [
      "/organizations/no-such-organization",
      "Organization not found | SAVE THE WORLD",
    ],
    ["/stories/no-such-story", "Story not found | SAVE THE WORLD"],
    [
      "/opportunities/no-such-opportunity",
      "Opportunity not found | SAVE THE WORLD",
    ],
  ])(
    "titles a missing entity at %s as not found, not as if found",
    async (route, expected) => {
      renderApp(route);
      await screen.findByRole("heading", { level: 1 });
      expect(document.title).toBe(expected);
    }
  );

  it("sets a not-found title for unknown paths", async () => {
    renderApp("/no-such-page");
    await screen.findByRole("heading", { level: 1 });
    expect(document.title).toBe("Page not found | SAVE THE WORLD");
  });

  // Ticket 38: wildcard and per-entity not-found states name what was
  // requested and link onward, consistently.
  it("wildcard not-found names the requested path and links onward", async () => {
    renderApp("/no-such-page/deeper");
    expect(
      await screen.findByRole("heading", { level: 1, name: /page not found/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/\/no-such-page\/deeper/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /return to home/i })
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: /browse crises/i })
    ).toHaveAttribute("href", "/crises");
  });

  it("organization not-found names the requested slug and links onward", async () => {
    renderApp("/organizations/no-such-organization");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /organization not found/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/no-such-organization/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /return to home/i })
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: /organization directory/i })
    ).toHaveAttribute("href", "/organizations");
  });

  // Ticket 28 (spec #17): primary navigation must expose every essential
  // product area in both layouts. Expected destinations are the literal
  // route table from spec.md §4.5, independent of the shell's link arrays.
  // The order follows the grouped shell nav (Explore, Understand, About,
  // then the visually separate Donate pill); completeness, not order, is
  // the contract, but the pinned order catches accidental drops.
  const essentialDestinations: ReadonlyArray<
    readonly [label: string, href: string]
  > = [
    ["Home", "/"],
    ["Explore", "/explore"],
    ["Crises", "/crises"],
    ["Needs", "/needs"],
    ["Organizations", "/organizations"],
    ["Opportunities", "/opportunities"],
    ["Stories", "/stories"],
    ["Impact", "/impact"],
    ["About", "/about"],
    ["Donate", "/donate"],
  ];

  it("desktop primary navigation exposes every essential destination", async () => {
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(
      essentialDestinations.map(([label]) => label)
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      essentialDestinations.map(([, href]) => href)
    );
  });

  it("mobile primary navigation exposes every essential destination", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    await user.click(screen.getByRole("button", { name: /menu/i }));
    const nav = screen.getByRole("navigation", { name: "Primary mobile" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(
      essentialDestinations.map(([label]) => label)
    );
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      essentialDestinations.map(([, href]) => href)
    );
  });

  it("primary navigation has no dead placeholder links", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    await user.click(screen.getByRole("button", { name: /menu/i }));
    for (const navName of ["Primary", "Primary mobile", "Footer"] as const) {
      const nav = screen.getByRole("navigation", { name: navName });
      for (const link of within(nav).getAllByRole("link")) {
        expect(link.getAttribute("href")).toMatch(/^\//);
      }
    }
  });

  it.each([
    ["/needs", "Needs"],
    ["/donate", "Donate"],
    ["/stories/ukraine-shelter-support-sample", "Stories"],
    ["/impact", "Impact"],
    ["/crises/sudan-conflict", "Crises"],
    ["/organizations/world-food-programme", "Organizations"],
    ["/opportunities/wfp-logistics-remote-sample", "Opportunities"],
  ])(
    "marks only %s section (%s) current in desktop primary navigation",
    async (route, label) => {
      renderApp(route);
      await screen.findByRole("heading", { level: 1 });
      const nav = screen.getByRole("navigation", { name: "Primary" });
      const current = within(nav)
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page");
      expect(current).toHaveLength(1);
      expect(current[0]).toHaveTextContent(label);
    }
  );

  it("marks current section in mobile navigation with aria-current and active styling", async () => {
    const user = userEvent.setup();
    renderApp("/needs");
    await screen.findByRole("heading", { level: 1 });
    await user.click(screen.getByRole("button", { name: /menu/i }));
    const nav = screen.getByRole("navigation", { name: "Primary mobile" });
    const needs = within(nav).getByRole("link", { name: "Needs" });
    expect(needs).toHaveAttribute("aria-current", "page");
    expect(needs.className).toContain("nav-current");
    const crises = within(nav).getByRole("link", { name: "Crises" });
    expect(crises).not.toHaveAttribute("aria-current");
    expect(crises.className).not.toContain("nav-current");
  });

  it("footer navigation links every essential area plus transparency pages", async () => {
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    const nav = screen.getByRole("navigation", { name: "Footer" });
    const links = within(nav).getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")])
    ).toEqual([
      ["Explore", "/explore"],
      ["Crises", "/crises"],
      ["Needs", "/needs"],
      ["Organizations", "/organizations"],
      ["Opportunities", "/opportunities"],
      ["Donate", "/donate"],
      ["Stories", "/stories"],
      ["Impact", "/impact"],
      ["About", "/about"],
      ["Methodology", "/methodology"],
      ["Sources", "/sources"],
    ]);
  });

  it("home start-exploring links cover every essential area with working hrefs", async () => {
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    const main = screen.getByRole("main");
    const expected: ReadonlyArray<readonly [string, string]> = [
      ["Explore", "/explore"],
      ["Crises", "/crises"],
      ["Needs", "/needs"],
      ["Organizations", "/organizations"],
      ["Opportunities", "/opportunities"],
      ["Donate", "/donate"],
      ["Stories", "/stories"],
      ["Impact", "/impact"],
    ];
    for (const [label, href] of expected) {
      expect(within(main).getByRole("link", { name: label })).toHaveAttribute(
        "href",
        href
      );
    }
  });

  it("home renders without canvas or WebGL dependence", async () => {
    const { container } = renderApp();
    expect(
      await screen.findByRole("heading", { level: 1, name: /save the world/i })
    ).toBeInTheDocument();
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getAllByText(/without webgl/i).length).toBeGreaterThan(0);
  });
});
