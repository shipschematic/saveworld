import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import AboutPage from "./AboutPage";

function renderAbout() {
  return render(
    <MemoryRouter initialEntries={["/about"]}>
      <AboutPage />
    </MemoryRouter>
  );
}

describe("about page (ticket 11)", () => {
  it("states mission, product principles, and hard commitments; no placeholder copy", () => {
    renderAbout();
    expect(
      screen.getByRole("heading", { level: 1, name: /about/i })
    ).toBeInTheDocument();
    // Mission / journey (spec product summary).
    expect(screen.getByText(/humanitarian intelligence/i)).toBeInTheDocument();
    expect(
      screen.getByText(/DISCOVER.*UNDERSTAND.*MATCH.*ACT.*MEASURE/s)
    ).toBeInTheDocument();
    // Key principles (spec §2.5), restated plainly.
    expect(screen.getByText(/humanity first/i)).toBeInTheDocument();
    expect(screen.getByText(/evidence before engagement/i)).toBeInTheDocument();
    expect(
      screen.getByText(/trust before recommendations/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/local organizations matter/i)).toBeInTheDocument();
    expect(
      screen.getByText(/transparency over artificial precision/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/buy verification/i).length).toBeGreaterThan(0);
    // No-donation-processing commitment.
    expect(
      screen.getByText(/never collects donations|does not collect donations/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/payment information/i)).toBeInTheDocument();
    // Placeholder/lorem must be gone.
    expect(document.body.textContent).not.toMatch(/coming soon|lorem/i);
  });

  it("links to methodology, sources and discovery routes that exist in App.tsx", () => {
    renderAbout();
    const hrefs = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/methodology");
    expect(hrefs).toContain("/sources");
    expect(hrefs).toContain("/crises");
    expect(hrefs).toContain("/organizations");
    expect(hrefs).toContain("/donate");
    expect(hrefs).toContain("/opportunities");
  });
});
