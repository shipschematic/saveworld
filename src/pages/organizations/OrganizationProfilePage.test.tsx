import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../../App";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import OrganizationProfilePage from "./OrganizationProfilePage";

const now = new Date("2026-06-15T12:00:00.000Z");

function renderProfile(
  slug: string,
  dataset: DomainDataset = sampleDataset,
  at: Date = now
) {
  return render(
    <MemoryRouter initialEntries={[`/organizations/${slug}`]}>
      <Routes>
        <Route
          path="/organizations/:slug"
          element={<OrganizationProfilePage dataset={dataset} now={at} />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("organization profile", () => {
  it("WFP: identity, registration, accountability, programmes, reported outcome unknown, trust detail, related crisis, eligible appeal", () => {
    renderProfile("world-food-programme");
    expect(
      screen.getByRole("heading", { level: 1, name: /World Food Programme/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Intergovernmental organization/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /official website/i })
    ).toHaveAttribute("href", "https://www.wfp.org/");
    expect(
      screen.getByRole("link", { name: /WFP official site/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Emergency food assistance \(sample summary\)/)
    ).toBeInTheDocument();
    // Reported outcome quantity stays unknown — never invented / zero.
    expect(
      screen.getByText(/Emergency food assistance in Sudan \(sample summary\)/)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/not asserted|Unknown/i).length).toBeGreaterThan(
      0
    );

    // Trust detail in its own section.
    expect(
      screen.getByRole("heading", { name: /trust classification/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/VERIFIED/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/SAVE THE WORLD editorial team \(sample assessment\)/)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/8 June 2026/).length).toBeGreaterThan(0); // assessedAt
    expect(screen.getAllByText(/10 June 2026/).length).toBeGreaterThan(0); // last reviewed (attribution)
    expect(
      screen.getByText(/not an endorsement of every programme/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /official organizational presence and accountability reporting reviewed/i
      )
    ).toBeInTheDocument();

    // Crisis relevance separate from trust.
    expect(
      screen.getByRole("heading", { name: /related crises/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/separate from trust classification/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Sudan conflict \(sample record\)/).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Operational lead/i)).toBeInTheDocument();
    expect(
      screen.getByText(/acute food insecurity in Sudan/i)
    ).toBeInTheDocument();

    // Eligible appeal: external official CTA only, framing + last checked.
    const cta = screen.getByRole("link", {
      name: /donate via.*official|official.*donation/i,
    });
    expect(cta).toHaveAttribute("href", "https://www.wfp.org/");
    expect(cta).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/processed by/i)).toBeInTheDocument();
    expect(screen.getByText(/never by SAVE THE WORLD/i)).toBeInTheDocument();
    expect(screen.getAllByText(/12 June 2026/).length).toBeGreaterThan(0); // destination last checked
    // Funding stages distinct, each unknown-not-asserted.
    expect(screen.getByText(/requested/i)).toBeInTheDocument();
    expect(screen.getByText(/pledged/i)).toBeInTheDocument();
    expect(screen.getByText(/received/i)).toBeInTheDocument();
  });

  it("UNHCR: two documented crisis relationships with roles shown separately", () => {
    renderProfile("unhcr");
    expect(
      screen.getByText(/Sudan conflict \(sample record\)/)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Ukraine war \(sample record\)/).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Coordinator/i)).toBeInTheDocument();
    expect(screen.getByText(/Implementing partner/i)).toBeInTheDocument();
  });

  it("WHO: no documented crisis relationship stated without claiming absence of response", () => {
    renderProfile("world-health-organization");
    expect(
      screen.getByText(/no crisis relationship is documented/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/VERIFIED/).length).toBeGreaterThan(0);
  });

  it("MSF: REVIEWED badge, no claim of being best for every crisis", () => {
    renderProfile("medecins-sans-frontieres");
    expect(screen.getAllByText(/REVIEWED/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /does not mean this organization is best for every crisis/i
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/Gaza humanitarian emergency/)).toBeInTheDocument();
  });

  it("UNVERIFIED example collective: no trusted donation CTA, no destination link presented as donation route", () => {
    renderProfile("example-community-relief-collective");
    expect(screen.getAllByText(/UNVERIFIED/).length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: /donate/i })
    ).not.toBeInTheDocument();
    const allLinks = screen.getAllByRole("link");
    expect(
      allLinks.some(
        (el) => el.getAttribute("href") === "https://example.org/donate"
      )
    ).toBe(false);
    expect(
      screen.getByText(/not presented as a trusted donation/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/not recorded/i).length).toBeGreaterThan(0); // registration jurisdiction null
  });

  it("expired VERIFIED trust: downgraded display and no donation CTA even though appeal active+verified destination", () => {
    const expired: DomainDataset = {
      ...sampleDataset,
      trustAssessments: sampleDataset.trustAssessments.map((a) =>
        a.organizationId === "org-wfp"
          ? { ...a, reviewExpiresAt: "2026-06-10T00:00:00.000Z" }
          : a
      ),
    };
    renderProfile("world-food-programme", expired, now);
    expect(screen.getAllByText(/expired/i).length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", {
        name: /donate via.*official|official.*donation/i,
      })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /not presented as a trusted donation|no longer presented as trusted/i
      )
    ).toBeInTheDocument();
  });

  it("trust transparency: classification meaning, sample-editorial basis, source kind, current expiry state", () => {
    renderProfile("world-food-programme");
    // Classification meaning (spec §4.9 definitions).
    expect(
      screen.getByText(
        /Established identity and credible independent evidence of registration, accountability/i
      )
    ).toBeInTheDocument();
    // Sample-editorial basis labelled as such, never as independent verification.
    expect(
      screen.getByText(/sample editorial assessment/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/not independent verification/i)
    ).toBeInTheDocument();
    // Evidence source kind shown in context for the current assessment.
    expect(
      screen.getAllByText(/source kind: Platform editorial/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/publisher: SAVE THE WORLD editorial team/i).length
    ).toBeGreaterThan(0);
    // Assessed / review expiry dates and explicit (text) expiry state.
    expect(screen.getAllByText(/1 December 2026/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Current — review expires 1 December 2026/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/SAVE THE WORLD editorial team \(sample assessment\)/)
    ).toBeInTheDocument();
    // Organization-reported outcomes kept distinct from independently verified.
    expect(
      screen.getByText(/organization-reported.*not independently verified/i)
    ).toBeInTheDocument();
  });

  it("trust transparency: non-editorial evidence source kind is shown, not labelled sample-editorial", () => {
    const withOfficialEvidence: DomainDataset = {
      ...sampleDataset,
      trustAssessments: sampleDataset.trustAssessments.map((a) =>
        a.organizationId === "org-wfp"
          ? { ...a, reviewer: "Independent trust reviewer" }
          : a
      ),
      evidenceRecords: sampleDataset.evidenceRecords.map((e) =>
        e.id === "ev-wfp-trust" ? { ...e, sourceId: "src-wfp" } : e
      ),
    };
    renderProfile("world-food-programme", withOfficialEvidence, now);
    expect(
      screen.getAllByText(/source kind: Intergovernmental/i).length
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText(/sample editorial assessment —/i)
    ).not.toBeInTheDocument();
  });

  it("trust transparency: expired assessment renders expired state in text, historical classification only", () => {
    const expired: DomainDataset = {
      ...sampleDataset,
      trustAssessments: sampleDataset.trustAssessments.map((a) =>
        a.organizationId === "org-wfp"
          ? { ...a, reviewExpiresAt: "2026-06-10T00:00:00.000Z" }
          : a
      ),
    };
    renderProfile("world-food-programme", expired, now);
    expect(
      screen.getByText(
        /Expired on 10 June 2026 — historical classification only/i
      )
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Assessment expired/i).length).toBeGreaterThan(
      0
    );
    expect(
      screen.getByText(
        /historical classification above is shown for\s+transparency only/i
      )
    ).toBeInTheDocument();
  });

  it("trust transparency: UNVERIFIED meaning shown, never presented as trusted donation destination", () => {
    renderProfile("example-community-relief-collective");
    expect(
      screen.getByText(
        /Insufficient evidence to establish an acceptable trust level/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(/must not receive trusted donation recommendations/i)
    ).toBeInTheDocument();
  });

  it("trust transparency: WHO states no documented crisis role in this dataset", () => {
    renderProfile("world-health-organization");
    expect(
      screen.getByText(/no documented crisis role in this dataset/i)
    ).toBeInTheDocument();
  });

  it("long profile gains section navigation to each section", () => {
    renderProfile("world-food-programme");
    const nav = screen.getByRole("navigation", {
      name: /on this page|profile sections/i,
    });
    expect(nav).toBeInTheDocument();
    const links = within(nav).getAllByRole("link");
    const hrefs = links.map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("#trust-heading");
    expect(hrefs).toContain("#identity-heading");
    expect(hrefs).toContain("#crises-heading");
    expect(hrefs).toContain("#appeals-heading");
    for (const id of [
      "trust-heading",
      "identity-heading",
      "crises-heading",
      "appeals-heading",
    ]) {
      expect(document.getElementById(id)).not.toBeNull();
    }
  });

  it("unknown slug shows organization not-found with link back to directory", () => {
    renderProfile("no-such-organization");
    expect(
      screen.getByRole("heading", { name: /organization not found/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /back to organizations|organization directory/i,
      })
    ).toHaveAttribute("href", "/organizations");
  });

  it("app route /organizations/:slug renders profile, unknown slug renders not-found", async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/organizations/world-food-programme"]}>
        <App />
      </MemoryRouter>
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /World Food Programme/i,
      })
    ).toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={["/organizations/does-not-exist"]}>
        <App />
      </MemoryRouter>
    );
    expect(
      await screen.findByRole("heading", { name: /organization not found/i })
    ).toBeInTheDocument();
  });
});
