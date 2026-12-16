import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "./App";
import { stubDatasetFetch } from "./test/dataset-fetch";

function renderApp(route = "/") {
  stubDatasetFetch();
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

describe("global shell", () => {
  it("visitor without account sees navigation, search entry, main, footer on home", async () => {
    renderApp();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Primary" })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /save the world/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: /search/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /sign in|log in|create account/i })
    ).not.toBeInTheDocument();
    // Keyboard: focus can reach primary navigation link.
    const user = userEvent.setup();
    await user.tab();
    expect(
      screen.getByRole("link", { name: /skip to main content/i })
    ).toHaveFocus();
  });

  it("placeholder shell routes render distinct headings without account", async () => {
    const routes: Array<[string, string]> = [
      ["/explore", "Explore"],
      ["/crises", "Crises"],
      ["/organizations", "Organizations"],
      ["/opportunities", "Opportunities"],
      ["/about", "About"],
    ];
    for (const [route, label] of routes) {
      const { unmount } = renderApp(route);
      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: new RegExp(label, "i"),
        })
      ).toBeInTheDocument();
      unmount();
    }
  });

  it("unknown route shows not-found state with link home", async () => {
    renderApp("/no-such-page");
    expect(
      await screen.findByRole("heading", { level: 1, name: /page not found/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /return to home/i })
    ).toHaveAttribute("href", "/");
  });
});
