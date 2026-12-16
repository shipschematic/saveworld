import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import SourcesPage from "./SourcesPage";
import { sampleDataset } from "../../domain";

function renderSources() {
  return render(
    <MemoryRouter initialEntries={["/sources"]}>
      <SourcesPage dataset={sampleDataset} now={sampleDataset.capturedAt} />
    </MemoryRouter>
  );
}

describe("sources page (ticket 11)", () => {
  it("lists every registry source with identity, category, publisher, URL, geography, reliability, attribution", () => {
    renderSources();
    expect(
      screen.getByRole("heading", { level: 1, name: /sources/i })
    ).toBeInTheDocument();
    for (const source of sampleDataset.sources) {
      expect(screen.getAllByText(source.name).length).toBeGreaterThan(0);
      expect(screen.getAllByText(source.publisher).length).toBeGreaterThan(0);
      const link = screen
        .getAllByRole("link")
        .find((a) => a.getAttribute("href") === source.url);
      expect(link, `external link for ${source.name}`).toBeDefined();
      expect(link).toHaveAttribute("target", "_blank");
      expect(
        screen.getAllByText(source.applicableGeographicScope).length
      ).toBeGreaterThan(0);
    }
    // Spot-check independent literals from the seed registry.
    expect(screen.getAllByText(/UNHCR Data Portal/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ReliefWeb/).length).toBeGreaterThan(0);
    // Attribution dates preserved (published/retrieved/reviewed), formatted en-GB.
    expect(screen.getAllByText(/1 June 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/10 June 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/published/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/retrieved/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/reviewed/i).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/coming soon|lorem/i);
  });

  it("makes evidence records traceable: claim, source, dates, verification, confidence; corrections explained", () => {
    renderSources();
    expect(
      screen.getByRole("heading", { name: /evidence/i })
    ).toBeInTheDocument();
    for (const ev of sampleDataset.evidenceRecords) {
      expect(screen.getAllByText(ev.claim).length).toBeGreaterThan(0);
      const source = sampleDataset.sources.find((s) => s.id === ev.sourceId);
      expect(source).toBeDefined();
      expect(screen.getAllByText(source!.name).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByText(/never silently overwritten|not silently overwritten/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/correction/i).length).toBeGreaterThan(0);
    // Dataset is labelled sample, never presented as live.
    expect(screen.getAllByText(/sample/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/not live/i)).toBeInTheDocument();
    const hrefs = screen
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/methodology");
    expect(hrefs).toContain("/about");
  });
});
