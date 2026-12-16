import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset, type DomainDataset } from "../domain";
import { getEligibleDonationAppealEntries } from "../components/donations/donation-discovery";
import { assessOpportunityAccess } from "../components/opportunities/opportunity-access";
import { buildNeedGapViews } from "../components/opportunity-gap/gap-view";
import TrustBadge from "../components/organizations/TrustBadge";
import DonatePage from "./donate/DonatePage";
import ImpactPage from "./impact/ImpactPage";
import NeedsPage from "./needs/NeedsPage";
import OpportunityDetailPage from "./opportunities/OpportunityDetailPage";
import OrganizationProfilePage from "./organizations/OrganizationProfilePage";
import SourcesPage from "./transparency/SourcesPage";
import StoriesPage from "./stories/StoriesPage";
import StoryDetailPage from "./stories/StoryDetailPage";

/**
 * Ticket 21 (spec #17): needs, stories, impact, sources, donation and
 * organization surfaces evaluate freshness/trust against ONE injected
 * instant, so no surface contradicts another about the same record.
 *
 * Seed literals these expectations rest on (src/domain/seed-data.ts):
 * - captures at 2026-06-15; the Ukraine shelter story was last reviewed
 *   12 June 2026, so it is current at 2026-07-10 (28 days) and stale at
 *   2026-09-15 (95 days) under the existing 30/90-day thresholds.
 * - WFP (org-wfp) is VERIFIED with review expiring 2026-12-01: trusted at
 *   2026-06-15, expired at 2027-01-15. Its appeal and its logistics
 *   opportunity have no closing date, so trust expiry is the only gate
 *   that changes between those instants.
 */
const CURRENT_AT = "2026-07-10T12:00:00.000Z";
const STALE_AT = "2026-09-15T12:00:00.000Z";
const BEFORE_EXPIRY = "2026-06-15T12:00:00.000Z";
const AFTER_EXPIRY = "2027-01-15T12:00:00.000Z";

const UKRAINE_STORY_SLUG = "ukraine-shelter-support-sample";

function withReviewedAt(reviewedAt: string): DomainDataset {
  const source = sampleDataset.sources[0];
  return {
    ...sampleDataset,
    sources: [
      {
        ...source,
        attribution: { ...source.attribution, reviewedAt },
      },
      ...sampleDataset.sources.slice(1),
    ],
    needs: sampleDataset.needs.map((need, index) =>
      index === 0
        ? { ...need, attribution: { ...need.attribution, reviewedAt } }
        : need
    ),
    impactRecords: sampleDataset.impactRecords.map((record, index) =>
      index === 0
        ? {
            ...record,
            attribution: { ...record.attribution, reviewedAt },
          }
        : record
    ),
  };
}

function renderWithRoutes(
  element: React.ReactNode,
  path: string,
  routePath = "*"
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={routePath} element={element} />
      </Routes>
    </MemoryRouter>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("one injected instant across content surfaces (ticket 21)", () => {
  it("shows the same freshness outcome on stories list and story detail", () => {
    const list = renderWithRoutes(
      <StoriesPage dataset={sampleDataset} now={STALE_AT} />,
      "/stories"
    );
    const ukraine = screen
      .getByRole("link", { name: /shelter support in ukraine/i })
      .closest("li");
    expect(ukraine).not.toBeNull();
    expect(
      within(ukraine as HTMLElement).getAllByText(/freshness:\s*stale/i).length
    ).toBeGreaterThan(0);
    list.unmount();

    renderWithRoutes(
      <StoryDetailPage dataset={sampleDataset} now={STALE_AT} />,
      `/stories/${UKRAINE_STORY_SLUG}`,
      "/stories/:slug"
    );
    expect(screen.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/this story is stale/i).length).toBeGreaterThan(
      0
    );
  });

  it("shows identical current outcomes on impact, needs and sources at one instant", () => {
    const dataset = withReviewedAt("2026-06-12T00:00:00.000Z");

    const impact = renderWithRoutes(
      <ImpactPage dataset={dataset} now={CURRENT_AT} />,
      "/impact"
    );
    expect(screen.getAllByText(/freshness:\s*current/i).length).toBeGreaterThan(
      0
    );
    expect(screen.queryByText(/this record is stale/i)).not.toBeInTheDocument();
    impact.unmount();

    const needs = renderWithRoutes(
      <NeedsPage dataset={dataset} now={CURRENT_AT} />,
      "/needs"
    );
    expect(screen.getAllByText("Current").length).toBeGreaterThan(0);
    needs.unmount();

    renderWithRoutes(
      <SourcesPage dataset={dataset} now={CURRENT_AT} />,
      "/sources"
    );
    expect(screen.getAllByText(/freshness:\s*current/i).length).toBeGreaterThan(
      0
    );
    expect(
      screen.queryByText(/freshness at dataset capture/i)
    ).not.toBeInTheDocument();
  });

  it("marks the same reviewed-at records stale on impact, needs and sources at one later instant", () => {
    const dataset = withReviewedAt("2026-06-12T00:00:00.000Z");

    const impact = renderWithRoutes(
      <ImpactPage dataset={dataset} now={STALE_AT} />,
      "/impact"
    );
    expect(screen.getAllByText(/this record is stale/i).length).toBeGreaterThan(
      0
    );
    impact.unmount();

    const needs = renderWithRoutes(
      <NeedsPage dataset={dataset} now={STALE_AT} />,
      "/needs"
    );
    expect(screen.getAllByText("Stale").length).toBeGreaterThan(0);
    needs.unmount();

    renderWithRoutes(
      <SourcesPage dataset={dataset} now={STALE_AT} />,
      "/sources"
    );
    expect(screen.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(
      0
    );
  });

  it("does not fall back to the capture instant when no instant is injected", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(STALE_AT));

    const stories = renderWithRoutes(
      <StoriesPage dataset={sampleDataset} />,
      "/stories"
    );
    const ukraine = screen
      .getByRole("link", { name: /shelter support in ukraine/i })
      .closest("li");
    expect(ukraine).not.toBeNull();
    expect(
      within(ukraine as HTMLElement).getAllByText(/freshness:\s*stale/i).length
    ).toBeGreaterThan(0);
    stories.unmount();

    renderWithRoutes(
      <SourcesPage dataset={withReviewedAt("2026-06-12T00:00:00.000Z")} />,
      "/sources"
    );
    expect(screen.getAllByText(/freshness:\s*stale/i).length).toBeGreaterThan(
      0
    );
  });
});

describe("one injected instant across eligibility surfaces (ticket 21)", () => {
  it("keeps WFP trusted on donation, opportunity and organization surfaces before expiry", () => {
    // Ticket 24: specific destination fixture (seed homepage is withheld
    // at every instant; instant semantics remain the variable under test).
    const specificDataset = {
      ...sampleDataset,
      donationAppeals: sampleDataset.donationAppeals.map((appeal) =>
        appeal.organizationId === "org-wfp"
          ? { ...appeal, officialDestinationUrl: "https://www.wfp.org/donate" }
          : appeal
      ),
    };
    renderWithRoutes(
      <DonatePage dataset={specificDataset} now={BEFORE_EXPIRY} />,
      "/donate"
    );
    expect(screen.getByText(/WFP emergency appeal/)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /Donate through/i }).length
    ).toBeGreaterThan(0);
  });

  it("withdraws WFP everywhere after expiry at the same instant", () => {
    const donate = renderWithRoutes(
      <DonatePage dataset={sampleDataset} now={AFTER_EXPIRY} />,
      "/donate"
    );
    expect(
      screen.getAllByText(/No eligible donation appeals are listed right now/i)
        .length
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/WFP emergency appeal/)).not.toBeInTheDocument();
    donate.unmount();

    const detail = renderWithRoutes(
      <OpportunityDetailPage dataset={sampleDataset} now={AFTER_EXPIRY} />,
      "/opportunities/wfp-logistics-remote-sample",
      "/opportunities/:slug"
    );
    expect(
      screen.queryByRole("link", { name: /apply through/i })
    ).not.toBeInTheDocument();
    expect(screen.getAllByText(/assessment expired/i).length).toBeGreaterThan(
      0
    );
    detail.unmount();

    renderWithRoutes(
      <OrganizationProfilePage dataset={sampleDataset} now={AFTER_EXPIRY} />,
      "/organizations/world-food-programme",
      "/organizations/:slug"
    );
    expect(
      screen.getByText(/This trust assessment expired on/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Donate through/i })
    ).not.toBeInTheDocument();
  });

  it("component helpers resolve one instant from a string or omitted input", () => {
    const wfp = sampleDataset.organizations.find((o) => o.id === "org-wfp")!;
    const wfpAppeal = sampleDataset.donationAppeals.find(
      (a) => a.organizationId === "org-wfp"
    )!;

    // Ticket 24 fixtures: specific (non-homepage) destinations with a
    // recorded closing date, so instant semantics stay the variable under
    // test. Seed homepages are withheld regardless of instant.
    const specificDataset = {
      ...sampleDataset,
      donationAppeals: sampleDataset.donationAppeals.map((appeal) =>
        appeal.id === wfpAppeal.id
          ? { ...appeal, officialDestinationUrl: "https://www.wfp.org/donate" }
          : appeal
      ),
    };
    const before = getEligibleDonationAppealEntries(
      specificDataset,
      BEFORE_EXPIRY
    );
    expect(before.map((e) => e.appeal.id)).toContain(wfpAppeal.id);

    const after = getEligibleDonationAppealEntries(
      specificDataset,
      AFTER_EXPIRY
    );
    expect(after.map((e) => e.appeal.id)).not.toContain(wfpAppeal.id);

    const seedOpportunity = sampleDataset.opportunities.find(
      (o) => o.slug === "wfp-logistics-remote-sample"
    )!;
    const opportunity = {
      ...seedOpportunity,
      applicationUrl: "https://www.wfp.org/careers",
      closingAt: "2027-06-30T00:00:00.000Z",
    };
    const accessBefore = assessOpportunityAccess({
      opportunity,
      organization: wfp,
      assessments: sampleDataset.trustAssessments,
      now: BEFORE_EXPIRY,
    });
    expect(accessBefore.actionable).toBe(true);
    expect(accessBefore.freshness).toBe("current");

    const accessAfter = assessOpportunityAccess({
      opportunity,
      organization: wfp,
      assessments: sampleDataset.trustAssessments,
      now: AFTER_EXPIRY,
    });
    expect(accessAfter.actionable).toBe(false);
    expect(accessAfter.trustExpired).toBe(true);

    const viewsBefore = buildNeedGapViews(sampleDataset, BEFORE_EXPIRY);
    expect(viewsBefore.some((v) => v.fundingAppeals.length > 0)).toBe(true);
    const viewsAfter = buildNeedGapViews(sampleDataset, AFTER_EXPIRY);
    expect(viewsAfter.every((v) => v.fundingAppeals.length === 0)).toBe(true);

    const assessment = sampleDataset.trustAssessments.find(
      (a) => a.organizationId === "org-wfp"
    )!;
    const badge = render(
      <TrustBadge assessment={assessment} now={AFTER_EXPIRY} />
    );
    expect(screen.getByText(/expired/i)).toBeInTheDocument();
    badge.unmount();

    vi.useFakeTimers();
    vi.setSystemTime(new Date(BEFORE_EXPIRY));
    const accessDefault = assessOpportunityAccess({
      opportunity,
      organization: wfp,
      assessments: sampleDataset.trustAssessments,
    });
    expect(accessDefault.actionable).toBe(true);
  });
});
