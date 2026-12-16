import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset, type DomainDataset } from "../../domain";
import App from "../../App";
import CrisisProfilePage from "./CrisisProfilePage";

function renderProfile(
  path: string,
  dataset: DomainDataset = sampleDataset,
  state?: unknown,
  now: string | null = "2026-06-15T12:00:00.000Z"
) {
  return render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: path.split("?")[0],
          search: path.includes("?") ? path.slice(path.indexOf("?")) : "",
          state,
        },
      ]}
    >
      <Routes>
        <Route
          path="/crises/:slug"
          element={
            <CrisisProfilePage dataset={dataset} now={now ?? undefined} />
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

function section(name: RegExp) {
  return screen.getByRole("region", { name });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("crisis profile page", () => {
  it("renders the seed crisis by slug with header, summary, freshness and sample labelling", () => {
    renderProfile("/crises/sudan-conflict");
    expect(
      screen.getByRole("heading", { level: 1, name: /sudan conflict/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/deteriorating/i)).toBeInTheDocument();
    expect(screen.getAllByText(/conflict/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/africa/i)).toBeInTheDocument();
    expect(screen.getAllByText(/sudan/i).length).toBeGreaterThan(0);
    // Sample labelling, never presented as live.
    expect(screen.getAllByText(/sample data/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/not live/i).length).toBeGreaterThan(0);
    // Summary section.
    const summary = section(/situation summary/i);
    expect(within(summary).getAllByText(/sudan/i).length).toBeGreaterThan(0);
    // Header freshness/attribution/confidence at the injected reference instant.
    expect(screen.getAllByText(/last reviewed/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/10 june 2026/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/confidence:\s*medium/i).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/freshness:\s*current/i).length).toBeGreaterThan(
      0
    );
    // Affected people unknown, never zero.
    expect(screen.getAllByText(/affected people/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/unknown/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/0 people/i)).not.toBeInTheDocument();
  });

  it("unknown slug shows honest not-found state with recovery links", () => {
    renderProfile("/crises/no-such-crisis");
    expect(
      screen.getByRole("heading", { level: 1, name: /crisis not found/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/no-such-crisis/)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /sudan conflict/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /browse crises/i })
    ).toHaveAttribute("href", "/crises");
    expect(
      screen.getByRole("link", { name: /return to home/i })
    ).toHaveAttribute("href", "/");
  });

  it("groups needs by phase/category with unknown quantities and source attribution", () => {
    renderProfile("/crises/sudan-conflict");
    const needs = section(/humanitarian needs/i);
    expect(
      within(needs).getByRole("heading", { name: /immediate emergency needs/i })
    ).toBeInTheDocument();
    expect(
      within(needs).getByText(/food assistance needs in sudan/i)
    ).toBeInTheDocument();
    expect(
      within(needs).getAllByText(/food and nutrition/i).length
    ).toBeGreaterThan(0);
    expect(
      within(needs).getByText(/emergency shelter needs/i)
    ).toBeInTheDocument();
    // Unknown quantities shown as unknown, not 0 / no need. The profile
    // renders each figure as a hairline fact row (term + definition), so the
    // label and value are separate nodes; check them together.
    const factRow = (term: RegExp) =>
      within(needs)
        .getAllByText(term)
        .map((node) => node.parentElement?.textContent ?? "");
    expect(factRow(/^quantity:$/i).some((text) => /unknown/i.test(text))).toBe(
      true
    );
    expect(
      factRow(/^unmet requirement:$/i).some((text) => /unknown/i.test(text))
    ).toBe(true);
    expect(within(needs).queryByText(/:\s*0(\.|$)/)).not.toBeInTheDocument();
    // Attribution: named source + dates + freshness on needs.
    expect(
      within(needs).getByText(/world food programme/i)
    ).toBeInTheDocument();
    expect(
      within(needs).getAllByText(/published 1 may 2026/i).length
    ).toBeGreaterThan(0);
    expect(
      within(needs).getAllByText(/retrieved 10 june 2026/i).length
    ).toBeGreaterThan(0);
    // Gap assessment honest: insufficient evidence, no invented gap/score.
    expect(
      within(needs).getAllByText(
        /cannot be confidently assessed|insufficient evidence/i
      ).length
    ).toBeGreaterThan(0);
  });

  it("lists responding organizations from evidence-based relationships with trust shown separately", () => {
    renderProfile("/crises/sudan-conflict");
    const orgs = section(/responding organizations/i);
    const wfp = within(orgs).getByRole("link", {
      name: /world food programme/i,
    });
    expect(wfp).toHaveAttribute("href", "/organizations/world-food-programme");
    expect(
      within(orgs).getByRole("link", { name: /^unhcr$/i })
    ).toBeInTheDocument();
    // Trust axis displayed separately from involvement/role.
    expect(
      within(orgs).getAllByText(/trust:\s*verified/i).length
    ).toBeGreaterThan(0);
    expect(within(orgs).getAllByText(/role:/i).length).toBeGreaterThan(0);
    expect(within(orgs).getAllByText(/last confirmed/i).length).toBeGreaterThan(
      0
    );
    // Organizations without a documented relationship for this crisis are absent here.
    expect(
      within(orgs).queryByText(/médecins sans frontières/i)
    ).not.toBeInTheDocument();
  });

  it("only eligible appeals get a donation CTA to the official destination; UNVERIFIED paused appeal never does", () => {
    const specificDataset: DomainDataset = {
      ...sampleDataset,
      donationAppeals: sampleDataset.donationAppeals.map((appeal) =>
        appeal.id === "appeal-wfp-sudan"
          ? { ...appeal, officialDestinationUrl: "https://www.wfp.org/donate" }
          : appeal
      ),
    };
    renderProfile("/crises/sudan-conflict", specificDataset);
    const appeals = section(/donation appeals/i);
    const cta = within(appeals).getByRole("link", {
      name: /donate through world food programme/i,
    });
    expect(cta).toHaveAttribute("href", "https://www.wfp.org/donate");
    expect(cta).toHaveAttribute("target", "_blank");
    expect(
      within(appeals).getAllByText(/last checked 12 june 2026/i).length
    ).toBeGreaterThan(0);
    expect(
      within(appeals).getAllByText(/processed by the organization/i).length
    ).toBeGreaterThan(0);
    // Fictional UNVERIFIED org's paused appeal: no donate link anywhere.
    expect(
      screen.queryByRole("link", { name: /donate.*example community/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /donate/i })?.getAttribute("href")
    ).not.toBe("https://example.org/donate");
    const donateLinks = screen.getAllByRole("link", {
      name: /donate through/i,
    });
    expect(donateLinks.map((l) => l.getAttribute("href"))).not.toContain(
      "https://example.org/donate"
    );
    expect(within(appeals).getAllByText(/unverified/i).length).toBeGreaterThan(
      0
    );
    expect(
      within(appeals).getByText(
        /not presented as a trusted donation destination/i
      )
    ).toBeInTheDocument();
    // Funding states distinguished, unknown shown honestly. Funding figures
    // are hairline fact rows (term + definition), so check the row together.
    expect(
      within(appeals)
        .getAllByText(/^funds requested:$/i)
        .some((node) => /unknown/i.test(node.parentElement?.textContent ?? ""))
    ).toBe(true);
  });

  it("withholds donation CTA when the recorded destination is only the organization homepage (ticket 24)", () => {
    renderProfile("/crises/sudan-conflict");
    const appeals = section(/donation appeals/i);
    expect(
      within(appeals).queryByRole("link", { name: /donate through/i })
    ).not.toBeInTheDocument();
    expect(
      within(appeals).getAllByText(/generic homepage/i).length
    ).toBeGreaterThan(0);
    expect(
      within(appeals).getAllByText(
        /not presented as a trusted donation destination/i
      ).length
    ).toBeGreaterThan(0);
  });

  it("badges a synthetic UNVERIFIED responding organization and never as a trusted destination", () => {
    const wfpRel = sampleDataset.organizationCrisisRelationships.find(
      (r) => r.id === "rel-wfp-sudan"
    )!;
    const dataset: DomainDataset = {
      ...sampleDataset,
      organizationCrisisRelationships: [
        ...sampleDataset.organizationCrisisRelationships,
        {
          ...wfpRel,
          id: "rel-example-sudan",
          organizationId: "org-example-collective",
          role: "supporting-organization",
        },
      ],
    };
    renderProfile("/crises/sudan-conflict", dataset);
    const orgs = section(/responding organizations/i);
    expect(within(orgs).getByText(/trust:\s*unverified/i)).toBeInTheDocument();
    expect(
      within(orgs).getByText(/not a trusted donation destination/i)
    ).toBeInTheDocument();
    // Its appeal still gets no donate CTA even though the org is now listed.
    expect(
      screen.queryByRole("link", { name: /donate.*example community/i })
    ).not.toBeInTheDocument();
  });

  it("labels stale crisis as stale and handles sparse sections honestly", () => {
    renderProfile("/crises/myanmar-earthquake-2025");
    expect(screen.getAllByText(/stale/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2 march 2026/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/outdated/i)).toBeInTheDocument();
    const needs = section(/humanitarian needs/i);
    expect(
      within(needs).getByRole("heading", { name: /recovery needs/i })
    ).toBeInTheDocument();
    // Sparse: no documented relationships / updates / appeals — said honestly.
    expect(section(/responding organizations/i)).toBeInTheDocument();
    expect(
      within(section(/responding organizations/i)).getByText(
        /no responding organizations are documented/i
      )
    ).toBeInTheDocument();
    expect(
      within(section(/latest developments/i)).getByText(
        /no developments are documented/i
      )
    ).toBeInTheDocument();
    expect(
      within(section(/donation appeals/i)).getByText(
        /no donation appeals are documented/i
      )
    ).toBeInTheDocument();
  });

  it("shows latest developments and sources with dates", () => {
    renderProfile("/crises/sudan-conflict");
    const updates = section(/latest developments/i);
    expect(
      within(updates).getByText(/displacement reporting continues/i)
    ).toBeInTheDocument();
    expect(within(updates).getAllByText(/20 may 2026/i).length).toBeGreaterThan(
      0
    );
    const sources = section(/^sources$/i);
    expect(within(sources).getByText(/unhcr data portal/i)).toBeInTheDocument();
    expect(
      within(sources).getByText(/world food programme/i)
    ).toBeInTheDocument();
    expect(within(sources).getAllByText(/published/i).length).toBeGreaterThan(
      0
    );
    expect(within(sources).getAllByText(/retrieved/i).length).toBeGreaterThan(
      0
    );
  });

  it("shows documented response/impact and open opportunities without presenting pledges as delivered aid", () => {
    renderProfile("/crises/sudan-conflict");
    const response = section(/documented response/i);
    expect(
      within(response).getAllByText(/world food programme/i).length
    ).toBeGreaterThan(0);
    const opps = section(/opportunities to help/i);
    expect(
      within(opps).getAllByText(/logistics support roles/i).length
    ).toBeGreaterThan(0);
    // Ticket 24: the crisis-profile call goes to the opportunity detail
    // page (internal link), never straight to the external application.
    const detailLink = within(opps).getByRole("link", {
      name: /view opportunity details for/i,
    });
    expect(detailLink).toHaveAttribute(
      "href",
      "/opportunities/wfp-logistics-remote-sample"
    );
    expect(
      within(opps).queryByRole("link", {
        name: /view opportunity through world food programme/i,
      })
    ).not.toBeInTheDocument();
  });

  it("registers the lazy /crises/:slug route in the real app shell", async () => {
    render(
      <MemoryRouter initialEntries={["/crises/ukraine-war"]}>
        <App />
      </MemoryRouter>
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: /ukraine/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("honours a selected crisis arriving via the crisis search parameter", () => {
    renderProfile("/crises/sudan-conflict?crisis=sudan-conflict");
    expect(screen.getByText(/selected crisis/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: /sudan conflict/i })
    ).toBeInTheDocument();
  });

  it("carries selection and filters back to the directory/map and globe (ticket 32)", () => {
    renderProfile(
      "/crises/ukraine-war?q=ukraine&category=conflict&status=ongoing&region=europe&crisis=ukraine-war"
    );
    const carried =
      "q=ukraine&category=conflict&status=ongoing&region=europe&crisis=ukraine-war";
    expect(screen.getByRole("link", { name: /^crises$/i })).toHaveAttribute(
      "href",
      `/crises?${carried}`
    );
    expect(screen.getByRole("link", { name: /globe/i })).toHaveAttribute(
      "href",
      `/explore?${carried}`
    );
  });

  it("defaults to the unified reference instant: Sudan is stale in Dec 2026, capture date is provenance only", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    renderProfile("/crises/sudan-conflict", sampleDataset, undefined, null);
    expect(screen.getAllByText(/sample data/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/captured 15 June 2026/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/provenance only/i)).toBeInTheDocument();
    expect(screen.queryByText(/shown as of that capture date/i)).toBeNull();
    expect(screen.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(
      0
    );
    expect(screen.queryByText(/freshness:\s*current/i)).toBeNull();
    expect(screen.getByText(/this profile is stale/i)).toBeInTheDocument();
  });

  it("shows the dated development as last significant development where one exists (ticket 26)", () => {
    renderProfile("/crises/sudan-conflict");
    const summary = section(/situation summary/i);
    const term = within(summary).getByText("Last significant development");
    // Sudan's crisis record has no lastSignificantDevelopmentAt, but a
    // published dated development exists: 20 May 2026.
    expect(term.parentElement?.textContent).toContain("20 May 2026");
    expect(term.parentElement?.textContent).toMatch(
      /latest dated development/i
    );
  });

  it("shows an explicit unknown last significant development where none is documented (ticket 26)", () => {
    renderProfile("/crises/myanmar-earthquake-2025");
    const summary = section(/situation summary/i);
    const term = within(summary).getByText("Last significant development");
    expect(term.parentElement?.textContent).toMatch(
      /unknown — no dated development is documented/i
    );
    expect(term.parentElement?.textContent).not.toContain("May 2026");
  });

  it("prefers the recorded last significant development date over the latest update (ticket 26)", () => {
    const dataset: DomainDataset = {
      ...sampleDataset,
      crises: sampleDataset.crises.map((crisis) =>
        crisis.slug === "sudan-conflict"
          ? {
              ...crisis,
              lastSignificantDevelopmentAt: "2026-06-01T00:00:00.000Z",
            }
          : crisis
      ),
    };
    renderProfile("/crises/sudan-conflict", dataset);
    const summary = section(/situation summary/i);
    const term = within(summary).getByText("Last significant development");
    expect(term.parentElement?.textContent).toContain("1 June 2026");
    expect(term.parentElement?.textContent).not.toContain("20 May 2026");
  });

  it("reads as one hierarchy in ticket order, ending with limitations (ticket 26)", () => {
    renderProfile("/crises/sudan-conflict");
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)
    ).toEqual([
      "Situation summary",
      "Latest developments",
      "Humanitarian needs",
      "Responding organizations",
      "Donation appeals",
      "Opportunities to help",
      "Documented response and impact",
      "Sources",
      "Limitations and unknowns",
    ]);
  });

  it("collects this crisis's unknowns and absent records in limitations (ticket 26)", () => {
    renderProfile("/crises/myanmar-earthquake-2025");
    const limitations = section(/limitations and unknowns/i);
    expect(
      within(limitations).getByText(
        /absence of a record means none documented in this dataset/i
      )
    ).toBeInTheDocument();
    expect(
      within(limitations).getByText(/last significant development: unknown/i)
    ).toBeInTheDocument();
    expect(
      within(limitations).getByText(
        /responding organizations: none documented/i
      )
    ).toBeInTheDocument();
    // Myanmar documents a shelter need, so needs are not a limitation;
    // its appeals are an absent record and are listed instead.
    expect(
      within(limitations).queryByText(/humanitarian needs: none documented/i)
    ).not.toBeInTheDocument();
    expect(
      within(limitations).getByText(/donation appeals: none documented/i)
    ).toBeInTheDocument();
  });

  it("does not list documented records as limitations (ticket 26)", () => {
    renderProfile("/crises/sudan-conflict");
    const limitations = section(/limitations and unknowns/i);
    // Sudan has a dated development and documented needs: neither is a limitation.
    expect(
      within(limitations).queryByText(/developments: none documented/i)
    ).not.toBeInTheDocument();
    expect(
      within(limitations).queryByText(/humanitarian needs: none documented/i)
    ).not.toBeInTheDocument();
    // Its affected-people figure is unknown, so that limitation is listed.
    expect(
      within(limitations).getByText(/affected people: unknown/i)
    ).toBeInTheDocument();
  });

  it("offers On this page navigation to every section with focusable headings (ticket 26)", () => {
    renderProfile("/crises/sudan-conflict");
    const nav = screen.getByRole("navigation", { name: /on this page/i });
    expect(within(nav).getByText(/^on this page$/i)).toBeInTheDocument();
    const jumps: Array<[RegExp, string]> = [
      [/situation summary/i, "#summary-heading"],
      [/latest developments/i, "#updates-heading"],
      [/humanitarian needs/i, "#needs-heading"],
      [/responding organizations/i, "#organizations-heading"],
      [/donation appeals/i, "#appeals-heading"],
      [/opportunities to help/i, "#opportunities-heading"],
      [/documented response and impact/i, "#response-heading"],
      [/sources/i, "#sources-heading"],
      [/limitations and unknowns/i, "#limitations-heading"],
    ];
    for (const [name, href] of jumps) {
      expect(within(nav).getByRole("link", { name })).toHaveAttribute(
        "href",
        href
      );
      // Keyboard users land on the heading, not just the spot on screen.
      expect(document.getElementById(href.slice(1))).toHaveAttribute(
        "tabindex",
        "-1"
      );
    }
  });

  it("reads absent responding organizations as none documented, never none responding (ticket 26 AC3)", () => {
    renderProfile("/crises/myanmar-earthquake-2025");
    const orgs = section(/responding organizations/i);
    expect(
      within(orgs).getByText(/none documented in this dataset/i)
    ).toBeInTheDocument();
    expect(
      within(orgs).getByText(/does not mean no organization is responding/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/none responding/i)).not.toBeInTheDocument();
  });

  it("labels each need's gap kind with the ticket 27 kind wording (ticket 26)", () => {
    const sudan = sampleDataset.crises.find((c) => c.slug === "sudan-conflict");
    const baseNeed = sampleDataset.needs.find((n) => n.crisisId === sudan?.id);
    if (!sudan || !baseNeed) throw new Error("fixture crisis/need missing");
    const needs = [
      {
        ...baseNeed,
        id: "need-gap-insufficient",
        description: "Gap fixture insufficient evidence",
        reportedUnmetRequirement: {
          value: null,
          unit: null,
          status: "unknown" as const,
          confidence: "low" as const,
        },
      },
      {
        ...baseNeed,
        id: "need-gap-shortage",
        description: "Gap fixture documented shortage",
        reportedUnmetRequirement: {
          value: 500,
          unit: "people",
          status: "estimated" as const,
          confidence: "medium" as const,
        },
        documentedResponse: {
          ...baseNeed.documentedResponse,
          coverageStatus: "none-documented" as const,
          confidence: "medium" as const,
        },
      },
      {
        ...baseNeed,
        id: "need-gap-covered",
        description: "Gap fixture no documented shortage",
        reportedUnmetRequirement: {
          value: 500,
          unit: "people",
          status: "estimated" as const,
          confidence: "medium" as const,
        },
        documentedResponse: {
          ...baseNeed.documentedResponse,
          coverageStatus: "substantial" as const,
          confidence: "high" as const,
        },
      },
    ];
    const dataset: DomainDataset = {
      ...sampleDataset,
      needs: [
        ...sampleDataset.needs.filter((n) => n.crisisId !== sudan.id),
        ...needs,
      ],
    };
    renderProfile("/crises/sudan-conflict", dataset);
    const needsSection = section(/humanitarian needs/i);
    expect(
      within(needsSection).getByText(/information gap — insufficient evidence/i)
    ).toBeInTheDocument();
    expect(
      within(needsSection).getByText(/documented shortage\. opportunity gap/i)
    ).toBeInTheDocument();
    expect(
      within(needsSection).getByText(
        /no documented shortage on the documented evidence/i
      )
    ).toBeInTheDocument();
  });
});
