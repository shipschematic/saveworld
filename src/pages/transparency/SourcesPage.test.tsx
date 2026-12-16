import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import SourcesPage from "./SourcesPage";
import { sampleDataset } from "../../domain";

function renderSources() {
  return render(
    <MemoryRouter initialEntries={["/sources"]}>
      <SourcesPage dataset={sampleDataset} now="2026-06-15T12:00:00.000Z" />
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

  it("find filters the source registry and evidence records together, keeps attribution visible, and clearing restores both lists", async () => {
    const user = userEvent.setup();
    renderSources();
    const input = screen.getByRole("searchbox", {
      name: /find within listed sources and evidence/i,
    });
    await user.type(input, "reliefweb");
    // ReliefWeb source card stays, with its attribution visible.
    const reliefCard = screen
      .getAllByText("ReliefWeb")[0]
      .closest("li, article, div");
    expect(reliefCard).not.toBeNull();
    expect(reliefCard!.textContent).toMatch(/PublisherUN OCHA/);
    expect(reliefCard!.textContent).toMatch(
      /Attribution for this registry entry/
    );
    // A non-matching registry source is filtered out.
    expect(screen.queryByText("UNHCR Data Portal")).not.toBeInTheDocument();
    // ReliefWeb-sourced evidence stays; UNHCR-sourced evidence is filtered out.
    expect(
      screen.getByText(/earthquake shelter needs in myanmar/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/continued large-scale displacement in sudan/i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/sources and .* evidence records shown/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear find/i }));
    expect(input).toHaveValue("");
    expect(screen.getAllByText("UNHCR Data Portal").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/continued large-scale displacement in sudan/i)
    ).toBeInTheDocument();
  });

  it("find with no matches explains that no listed record matches — never absence of need — and clearing restores both lists", async () => {
    const user = userEvent.setup();
    renderSources();
    const input = screen.getByRole("searchbox", {
      name: /find within listed sources and evidence/i,
    });
    await user.type(input, "zzznoresultterm");
    expect(
      screen.getByRole("heading", {
        name: /no sources or evidence records match your find/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no listed source or evidence record matches/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not evidence that there is no need/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("UNHCR Data Portal")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clear find/i }));
    expect(screen.getAllByText("UNHCR Data Portal").length).toBeGreaterThan(0);
  });

  it("labels registry entries no displayed claim cites, and does not label cited sources (ticket 40)", () => {
    renderSources();
    function cardFor(name: string) {
      const el = screen.getByRole("heading", { name, level: 3 });
      const card = el.closest("li");
      expect(card, `card for ${name}`).not.toBeNull();
      return card!;
    }
    // Registry-only in the sample seed: present in the registry, but no
    // displayed claim (evidence record or record attribution) cites them.
    for (const name of [
      "UNICEF",
      "International Committee of the Red Cross",
      "UN OCHA",
    ]) {
      expect(cardFor(name).textContent).toMatch(
        /registry entry only.*no displayed claim/i
      );
    }
    // Referenced sources carry no such label.
    expect(cardFor("ReliefWeb").textContent).not.toMatch(
      /registry entry only/i
    );
    expect(cardFor("World Food Programme").textContent).not.toMatch(
      /registry entry only/i
    );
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
