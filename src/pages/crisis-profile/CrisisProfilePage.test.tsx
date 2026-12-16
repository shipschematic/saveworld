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
    expect(screen.getByText(/not live/i)).toBeInTheDocument();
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
    // Unknown quantities shown as unknown, not 0 / no need.
    expect(
      within(needs).getAllByText(/quantity:\s*unknown/i).length
    ).toBeGreaterThan(0);
    expect(
      within(needs).getAllByText(/unmet requirement:\s*unknown/i).length
    ).toBeGreaterThan(0);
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
    // Funding states distinguished, unknown shown honestly.
    expect(
      within(appeals).getAllByText(/funds requested:\s*unknown/i).length
    ).toBeGreaterThan(0);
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
      within(section(/latest updates/i)).getByText(/no updates are documented/i)
    ).toBeInTheDocument();
    expect(
      within(section(/donation appeals/i)).getByText(
        /no donation appeals are documented/i
      )
    ).toBeInTheDocument();
  });

  it("shows latest updates and sources with dates", () => {
    renderProfile("/crises/sudan-conflict");
    const updates = section(/latest updates/i);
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
    expect(screen.getByText(/captured 15 June 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/provenance only/i)).toBeInTheDocument();
    expect(screen.queryByText(/shown as of that capture date/i)).toBeNull();
    expect(screen.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(
      0
    );
    expect(screen.queryByText(/freshness:\s*current/i)).toBeNull();
    expect(screen.getByText(/this profile is stale/i)).toBeInTheDocument();
  });
});
