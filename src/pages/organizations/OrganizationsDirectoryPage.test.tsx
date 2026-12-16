import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import OrganizationsDirectoryPage from "./OrganizationsDirectoryPage";

const now = new Date("2026-06-15T12:00:00.000Z");

function renderDirectory(
  dataset: DomainDataset = sampleDataset,
  route = "/organizations"
) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <OrganizationsDirectoryPage dataset={dataset} now={now} />
    </MemoryRouter>
  );
}

function profileLinks(): HTMLAnchorElement[] {
  return screen
    .queryAllByRole("link")
    .filter((el) =>
      /^\/organizations\/[^/]+$/.test(el.getAttribute("href") ?? "")
    ) as HTMLAnchorElement[];
}

function profileLinkNames(): string[] {
  return profileLinks().map((el) => el.textContent?.trim() ?? "");
}

describe("organization directory", () => {
  it("lists seed organizations alphabetically with sample-data labelling and trust badges", () => {
    renderDirectory();
    expect(
      screen.getByRole("heading", { level: 1, name: /organizations/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/sample data/i)).toBeInTheDocument();
    const names = profileLinkNames();
    expect(names).toEqual([
      expect.stringContaining("Example Community Relief Collective"),
      expect.stringContaining("Médecins Sans Frontières"),
      expect.stringContaining("UNHCR"),
      expect.stringContaining("World Food Programme"),
      expect.stringContaining("World Health Organization"),
    ]);
    expect(
      screen.getAllByText(/^Trust: (VERIFIED|REVIEWED|UNVERIFIED)/)
    ).toHaveLength(5);
    // Alphabetical order is explicitly not a trust/relevance ranking.
    expect(screen.getAllByText(/alphabetical/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/not a trust or recommendation ranking|never.*ranking/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no organization can purchase/i)
    ).toBeInTheDocument();
    // Trust kept separate from crisis relevance.
    expect(
      screen.getAllByText(/separate from trust|separate concept/i).length
    ).toBeGreaterThan(0);
    // No trusted donation CTA on directory cards.
    expect(
      screen.queryByRole("link", { name: /donate/i })
    ).not.toBeInTheDocument();
  });

  it("searches organizations by name (case-insensitive)", async () => {
    const user = userEvent.setup();
    renderDirectory();
    const search = screen.getByRole("searchbox", {
      name: /search organizations by name/i,
    });
    await user.type(search, "world food");
    const names = profileLinkNames();
    expect(names).toHaveLength(1);
    expect(names[0]).toContain("World Food Programme");
  });

  it("filters by focus area (healthcare)", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.click(screen.getByRole("checkbox", { name: /healthcare/i }));
    const names = profileLinkNames().join(" | ");
    expect(names).toContain("Médecins Sans Frontières");
    expect(names).toContain("World Health Organization");
    expect(names).not.toContain("UNHCR");
    expect(names).not.toContain("World Food Programme");
  });

  it("filters by geography (region)", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.click(screen.getByRole("checkbox", { name: /middle east/i }));
    const names = profileLinkNames().join(" | ");
    expect(names).toContain("Médecins Sans Frontières");
    expect(names).toContain("UNHCR");
    expect(names).toContain("World Food Programme");
    expect(names).toContain("World Health Organization");
    expect(names).not.toContain("Example Community Relief Collective");
  });

  it("distinguishes local/community from international types, same discovery process", async () => {
    const user = userEvent.setup();
    renderDirectory();
    expect(
      screen.getByText(/same discovery process|eligible for the same/i)
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("checkbox", { name: /community group/i })
    );
    const names = profileLinkNames();
    expect(names).toHaveLength(1);
    expect(names[0]).toContain("Example Community Relief Collective");
    expect(screen.getAllByText(/UNVERIFIED/).length).toBeGreaterThan(0);
  });

  it("filters by trust classification", async () => {
    const user = userEvent.setup();
    renderDirectory();
    await user.click(screen.getByRole("checkbox", { name: /^VERIFIED$/ }));
    const names = profileLinkNames().join(" | ");
    expect(names).toContain("World Food Programme");
    expect(names).toContain("UNHCR");
    expect(names).toContain("World Health Organization");
    expect(names).not.toContain("Médecins Sans Frontières");
    expect(names).not.toContain("Example Community Relief Collective");
  });

  it("shows empty state for no matches and clear-filters restores all", async () => {
    const user = userEvent.setup();
    renderDirectory();
    const search = screen.getByRole("searchbox", {
      name: /search organizations by name/i,
    });
    await user.type(search, "zzz-no-such-organization");
    expect(profileLinks()).toHaveLength(0);
    expect(
      screen.getAllByText(/no organizations match/i).length
    ).toBeGreaterThan(0);
    await user.click(
      screen.getByRole("button", { name: /clear.*(search|filter)/i })
    );
    expect(profileLinks()).toHaveLength(5);
  });

  it("flags expired trust assessments on cards (downgraded display)", () => {
    const expired: DomainDataset = {
      ...sampleDataset,
      trustAssessments: sampleDataset.trustAssessments.map((a) =>
        a.organizationId === "org-wfp"
          ? { ...a, reviewExpiresAt: "2026-06-10T00:00:00.000Z" }
          : a
      ),
    };
    renderDirectory(expired);
    const wfpCard = profileLinks()
      .map((el) => el.closest("li") ?? el.parentElement)
      .find((el) => el?.textContent?.includes("World Food Programme"));
    expect(wfpCard).not.toBeNull();
    expect(
      within(wfpCard as HTMLElement).getByText(/expired/i)
    ).toBeInTheDocument();
  });
});

describe("organization directory shareable state (ticket 33)", () => {
  it("deep link restores search text and trust facet", () => {
    renderDirectory(sampleDataset, "/organizations?q=world&trust=VERIFIED");
    expect(
      screen.getByRole("searchbox", { name: /search organizations by name/i })
    ).toHaveValue("world");
    expect(screen.getByRole("checkbox", { name: /^VERIFIED$/ })).toBeChecked();
    const names = profileLinkNames().join(" | ");
    expect(names).toContain("World Food Programme");
    expect(names).toContain("World Health Organization");
    expect(names).not.toContain("Médecins Sans Frontières");
  });

  it("ignores invalid facet values; zero-match copy is distinct and panel clear restores all", async () => {
    const user = userEvent.setup();
    renderDirectory(
      sampleDataset,
      "/organizations?trust=BOGUS,VERIFIED&type=community-group"
    );
    expect(profileLinks()).toHaveLength(0);
    expect(
      screen.getByText(/No organizations match your search and filters/i)
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /clear.*(search|filter)/i })
    );
    expect(profileLinks()).toHaveLength(5);
  });

  it("distinguishes no records in dataset from zero matching filters", () => {
    renderDirectory({ ...sampleDataset, organizations: [] });
    expect(
      screen.getByText(/No organizations in this dataset/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/No organizations match your search and filters/i)
    ).not.toBeInTheDocument();
  });
});
