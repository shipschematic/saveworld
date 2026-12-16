import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import OpportunityDetailPage from "./OpportunityDetailPage";

const now = new Date("2026-06-15T12:00:00.000Z");

function renderDetail(slug: string, dataset: DomainDataset = sampleDataset) {
  return render(
    <MemoryRouter initialEntries={[`/opportunities/${slug}`]}>
      <Routes>
        <Route
          path="/opportunities/:slug"
          element={<OpportunityDetailPage dataset={dataset} now={now} />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("opportunity detail page", () => {
  it("renders no nested <main> in found or not-found states (shell owns it)", async () => {
    const found = renderDetail("wfp-logistics-remote-sample");
    await screen.findByRole("heading", { level: 1 });
    expect(found.container.querySelectorAll("main")).toHaveLength(0);
    found.unmount();

    const missing = renderDetail("no-such-opportunity");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /opportunity not found/i,
      })
    ).toBeInTheDocument();
    expect(missing.container.querySelectorAll("main")).toHaveLength(0);
  });

  it("states completeness fields for a seed opportunity with gated external CTA", () => {
    const opp = sampleDataset.opportunities.find(
      (o) => o.slug === "wfp-logistics-remote-sample"
    )!;
    const org = sampleDataset.organizations.find(
      (o) => o.id === opp.organizationId
    )!;
    renderDetail(opp.slug);
    expect(
      screen.getByRole("heading", { level: 1, name: opp.title })
    ).toBeInTheDocument();
    expect(screen.getByText(/sample data/i)).toBeInTheDocument();
    expect(screen.getByText(opp.description)).toBeInTheDocument();
    // Organization link + trust.
    const orgLink = screen.getByRole("link", { name: org.name });
    expect(orgLink.getAttribute("href")).toBe(`/organizations/${org.slug}`);
    expect(screen.getByText(/^Trust: VERIFIED/)).toBeInTheDocument();
    // Crisis link (seed crisis Sudan).
    const crisisLink = screen.getByRole("link", {
      name: /Sudan/,
    });
    expect(crisisLink.getAttribute("href")).toMatch(/^\/crises\//);
    // Classification + location.
    expect(screen.getAllByText(/Logistics/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Remote/).length).toBeGreaterThan(0);
    if (opp.locationLabel) {
      expect(
        screen.getByText(
          new RegExp(opp.locationLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        )
      ).toBeInTheDocument();
    }
    // Completeness fields, rendered honestly from data.
    for (const skill of opp.skills) {
      expect(
        screen.getByText(
          new RegExp(skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        )
      ).toBeInTheDocument();
    }
    expect(
      screen.getAllByText(
        new RegExp(opp.eligibility.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      ).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        new RegExp(
          opp.requiredQualifications.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        )
      ).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        new RegExp(opp.timeCommitment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      ).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        new RegExp(
          opp.safetyAndTrainingRequirements.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          )
        )
      ).length
    ).toBeGreaterThan(0);
    // Closing date: seed has none — stated honestly as unknown, not invented.
    expect(opp.closingAt).toBeNull();
    expect(
      screen.getAllByText(/no closing date|closing date.*not recorded/i).length
    ).toBeGreaterThan(0);
    // Last-checked + freshness.
    expect(screen.getAllByText(/12 June 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/last checked/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/current/i).length).toBeGreaterThan(0);
    // CTA withheld (ticket 24): the seed application destination is the
    // organization's generic homepage and no closing date is recorded, so
    // the listing is gated closed with explicit reasons — zero misleading
    // CTAs.
    expect(
      screen.queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/generic homepage/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/cannot be shown as currently open/i).length
    ).toBeGreaterThan(0);
    // Back link, no in-platform application form.
    expect(
      screen
        .getByRole("link", { name: /back to opportunities|all opportunities/i })
        .getAttribute("href")
    ).toBe("/opportunities");
    expect(
      screen.queryByRole("button", { name: /submit/i })
    ).not.toBeInTheDocument();
  });

  it("closed opportunity detail is flagged without CTA", () => {
    const seed = sampleDataset.opportunities[0];
    const dataset: DomainDataset = {
      ...sampleDataset,
      opportunities: [
        { ...seed, status: "closed" as const },
        ...sampleDataset.opportunities.slice(1),
      ],
    };
    renderDetail(seed.slug, dataset);
    expect(screen.getAllByText(/Closed/).length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/12 June 2026/).length).toBeGreaterThan(0);
  });

  it("supplies/in-person unverified detail states coordination, supervision, unknowns and closing date, without CTA", () => {
    const seed = sampleDataset.opportunities[0];
    const org = sampleDataset.organizations.find(
      (o) => o.id === "org-example-collective"
    )!;
    const synthetic = {
      ...seed,
      slug: "supplies-synthetic",
      title: "Supplies coordinator role (synthetic)",
      organizationId: org.id,
      opportunityType: "supplies-and-resources" as const,
      participationMode: "in-person" as const,
      skills: [],
      locationLabel: null,
      closingAt: "2026-07-01T00:00:00.000Z",
      eligibility: "Adults able to lift loads",
      requiredQualifications: "Driving licence",
      timeCommitment: "One weekend",
      safetyAndTrainingRequirements: "Manual handling training provided",
    };
    const dataset: DomainDataset = {
      ...sampleDataset,
      opportunities: [synthetic, ...sampleDataset.opportunities.slice(1)],
    };
    renderDetail("supplies-synthetic", dataset);
    expect(screen.getByText(/Supplies and resources/)).toBeInTheDocument();
    expect(screen.getByText(/In person/)).toBeInTheDocument();
    expect(screen.getByText(/1 July 2026/)).toBeInTheDocument();
    // Unknowns honest.
    expect(screen.getByText(/not specified/i)).toBeInTheDocument();
    expect(screen.getAllByText(/not recorded|unknown/i).length).toBeGreaterThan(
      0
    );
    // Supplies coordination + supervision, not encouragement.
    expect(screen.getAllByText(/unsolicited/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/screening, training and supervision/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(/Manual handling training provided/)
    ).toBeInTheDocument();
    // Unverified org: no CTA.
    expect(screen.getAllByText(/UNVERIFIED/).length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
  });

  it("eligible specific destination with closing date shows external CTA with last-checked date (ticket 24)", () => {
    const seed = sampleDataset.opportunities[0];
    const dataset: DomainDataset = {
      ...sampleDataset,
      opportunities: sampleDataset.opportunities.map((o) =>
        o.id === seed.id
          ? {
              ...o,
              applicationUrl: "https://www.wfp.org/careers",
              closingAt: "2026-09-30T00:00:00.000Z",
            }
          : o
      ),
    };
    renderDetail(seed.slug, dataset);
    const cta = screen.getByRole("link", { name: /apply through/i });
    expect(cta.getAttribute("href")).toBe("https://www.wfp.org/careers");
    expect(cta.getAttribute("target")).toBe("_blank");
    expect(cta.getAttribute("rel")).toContain("noopener");
    expect(cta.getAttribute("rel")).toContain("noreferrer");
    expect(screen.getAllByText(/12 June 2026/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Applications are handled by the organization/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No application is collected by this platform/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/30 September 2026/)).toBeInTheDocument();
  });

  it("absent eligibility, time, safety and closing fields read as unknown, with no open claim (ticket 24)", () => {
    const seed = sampleDataset.opportunities[0];
    const dataset: DomainDataset = {
      ...sampleDataset,
      opportunities: sampleDataset.opportunities.map((o) =>
        o.id === seed.id
          ? {
              ...o,
              applicationUrl: "https://www.wfp.org/careers",
              closingAt: null,
              eligibility: "",
              requiredQualifications: "   ",
              timeCommitment: "",
              safetyAndTrainingRequirements: "",
            }
          : o
      ),
    };
    renderDetail(seed.slug, dataset);
    expect(
      screen.getAllByText(/Unknown — not specified for this listing/i).length
    ).toBeGreaterThanOrEqual(4);
    expect(
      screen.getByText(/Unknown — no closing date recorded/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/cannot be shown as currently open/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
  });

  it("unknown slug shows not-found with a way back, no crash", () => {
    renderDetail("no-such-opportunity");
    expect(screen.getByText(/not found/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /No published opportunity matches “no-such-opportunity”/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /opportunities/i }).getAttribute("href")
    ).toBe("/opportunities");
  });
});
