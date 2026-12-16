import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../../App";
import { stubDatasetFetch } from "../../test/dataset-fetch";

function renderApp(route = "/") {
  stubDatasetFetch();
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

describe("shell interactions", () => {
  it("search entry point navigates to search placeholder with query", async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole("heading", { level: 1, name: /save the world/i });
    await user.type(
      screen.getByRole("searchbox", { name: /search/i }),
      "flood relief"
    );
    await user.click(screen.getByRole("button", { name: /^search$/i }));
    expect(
      await screen.findByRole("heading", {
        name: /no results for .flood relief./i,
      })
    ).toBeInTheDocument();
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

  it("home renders without canvas or WebGL dependence", async () => {
    const { container } = renderApp();
    expect(
      await screen.findByRole("heading", { level: 1, name: /save the world/i })
    ).toBeInTheDocument();
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getAllByText(/without webgl/i).length).toBeGreaterThan(0);
  });
});
