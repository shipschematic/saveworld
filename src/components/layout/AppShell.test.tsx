import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../../App";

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

  it.each([
    ["/crises/sudan-conflict", /Sudan Conflict/],
    ["/organizations/world-food-programme", /World Food Programme/],
    [
      "/stories/ukraine-shelter-support-sample",
      /Ukraine Shelter Support Sample/,
    ],
    [
      "/opportunities/wfp-logistics-remote-sample",
      /Wfp Logistics Remote Sample/,
    ],
  ])(
    "sets a humanized detail title for %s, not the shell default",
    async (route, expected) => {
      renderApp(route);
      // Shell effect runs on mount; the routed page heading proves render.
      await screen.findByRole("heading", { level: 1 });
      expect(document.title).toMatch(expected);
      expect(document.title).not.toBe("SAVE THE WORLD");
      expect(document.title).toContain("SAVE THE WORLD");
    }
  );

  it("sets a not-found title for unknown paths", async () => {
    renderApp("/no-such-page");
    await screen.findByRole("heading", { level: 1 });
    expect(document.title).toBe("Page not found | SAVE THE WORLD");
  });

  // Ticket 28 (spec #17): primary navigation must expose every essential
  // product area in both layouts. Expected destinations are the literal
  // route table from spec.md §4.5, independent of the shell's link arrays.
  const essentialDestinations: ReadonlyArray<
    readonly [label: string, href: string]
  > = [
    ["Home", "/"],
    ["Explore", "/explore"],
    ["Crises", "/crises"],
    ["Needs", "/needs"],
    ["Organizations", "/organizations"],
    ["Opportunities", "/opportunities"],
    ["Donate", "/donate"],
    ["Stories", "/stories"],
    ["Impact", "/impact"],
    ["About", "/about"],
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
    expect(needs.className).toContain("decoration-amber-300");
    const crises = within(nav).getByRole("link", { name: "Crises" });
    expect(crises).not.toHaveAttribute("aria-current");
    expect(crises.className).not.toContain("decoration-amber-300");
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
