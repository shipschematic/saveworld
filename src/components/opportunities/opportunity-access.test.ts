import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { Opportunity } from "../../domain";
import {
  assessOpportunityAccess,
  createDefaultOpportunityDirectoryFilters,
  filterOpportunities,
  opportunitySafetyNotes,
} from "./opportunity-access";

const now = new Date("2026-06-15T12:00:00.000Z");
const wfp = sampleDataset.organizations.find((o) => o.id === "org-wfp")!;
const exampleOrg = sampleDataset.organizations.find(
  (o) => o.id === "org-example-collective"
)!;
const seedOpp = sampleDataset.opportunities[0];
/**
 * Test-only listing with a specific (non-homepage) application
 * destination and a recorded closing date, so the actionable branch
 * can be exercised without inventing seed destinations (ticket 24).
 */
const eligibleOpp: Opportunity = {
  ...seedOpp,
  applicationUrl: "https://www.wfp.org/careers",
  closingAt: "2026-09-30T00:00:00.000Z",
};

function assess(
  opp: Opportunity,
  org: (typeof sampleDataset.organizations)[number] | undefined,
  assessments = sampleDataset.trustAssessments
) {
  return assessOpportunityAccess({
    opportunity: opp,
    organization: org,
    assessments,
    now,
  });
}

describe("opportunity access gating", () => {
  it("open opportunity from a trusted organization is actionable", () => {
    const access = assess(eligibleOpp, wfp);
    expect(access.actionable).toBe(true);
    expect(access.reasons).toEqual([]);
    expect(access.trustClassification).toBe("VERIFIED");
    expect(access.trustExpired).toBe(false);
  });

  it("seed opportunity with homepage destination and no closing date is not actionable", () => {
    const access = assess(seedOpp, wfp);
    expect(access.actionable).toBe(false);
    expect(access.reasons.join(" ")).toMatch(/generic homepage/i);
    expect(access.reasons.join(" ")).toMatch(/closing date/i);
  });

  it("homepage-only application destination is withheld even with a closing date", () => {
    const access = assess(
      { ...eligibleOpp, applicationUrl: "https://www.wfp.org/" },
      wfp
    );
    expect(access.actionable).toBe(false);
    expect(access.reasons.join(" ")).toMatch(/generic homepage/i);
  });

  it("absent closing date cannot support a currently-open listing", () => {
    const access = assess({ ...eligibleOpp, closingAt: null }, wfp);
    expect(access.actionable).toBe(false);
    expect(access.reasons.join(" ")).toMatch(
      /cannot be shown as currently open/i
    );
  });

  it("closed and withdrawn opportunities are not actionable", () => {
    expect(assess({ ...seedOpp, status: "closed" }, wfp).actionable).toBe(
      false
    );
    expect(assess({ ...seedOpp, status: "withdrawn" }, wfp).actionable).toBe(
      false
    );
    expect(
      assess({ ...seedOpp, status: "closed" }, wfp).reasons.join(" ")
    ).toMatch(/closed/i);
  });

  it("unverified organization is not actionable", () => {
    const access = assess(
      { ...seedOpp, organizationId: exampleOrg.id },
      exampleOrg
    );
    expect(access.actionable).toBe(false);
    expect(access.trustClassification).toBe("UNVERIFIED");
    expect(access.reasons.join(" ")).toMatch(/not.*trusted|UNVERIFIED/i);
  });

  it("expired trust assessment is not actionable (expiry-aware)", () => {
    const expired = sampleDataset.trustAssessments.map((a) =>
      a.organizationId === "org-wfp"
        ? { ...a, reviewExpiresAt: "2026-06-10T00:00:00.000Z" }
        : a
    );
    const access = assess(seedOpp, wfp, expired);
    expect(access.actionable).toBe(false);
    expect(access.trustExpired).toBe(true);
    expect(access.reasons.join(" ")).toMatch(/expired/i);
  });

  it("missing application URL or last-checked date is not actionable", () => {
    expect(assess({ ...seedOpp, applicationUrl: null }, wfp).actionable).toBe(
      false
    );
    expect(assess({ ...seedOpp, lastCheckedAt: null }, wfp).actionable).toBe(
      false
    );
  });

  it("passed closing date and unverified status are not actionable", () => {
    expect(
      assess({ ...seedOpp, closingAt: "2026-06-01T00:00:00.000Z" }, wfp)
        .actionable
    ).toBe(false);
    expect(
      assess({ ...seedOpp, verificationStatus: "unverified" }, wfp).actionable
    ).toBe(false);
  });

  it("missing or unpublished organization is not actionable", () => {
    expect(assess(seedOpp, undefined).actionable).toBe(false);
    expect(
      assess(seedOpp, { ...wfp, publicationStatus: "draft" }).actionable
    ).toBe(false);
  });

  it("supplies and in-person notes name coordination and supervision", () => {
    const supplies = opportunitySafetyNotes(
      {
        ...seedOpp,
        opportunityType: "supplies-and-resources",
        participationMode: "in-person",
        safetyAndTrainingRequirements: "x",
      },
      "World Food Programme"
    );
    expect(supplies.join(" ")).toMatch(/World Food Programme/);
    expect(supplies.join(" ")).toMatch(/unsolicited/i);
    expect(supplies.join(" ")).toMatch(/screening, training and supervision/i);
    expect(opportunitySafetyNotes(seedOpp, "World Food Programme")).toEqual([]);
  });

  it("flags stale last-checked freshness without inventing a date", () => {
    const stale = assess(
      { ...seedOpp, lastCheckedAt: "2026-01-01T00:00:00.000Z" },
      wfp
    );
    expect(stale.freshness).toBe("stale");
    const unknown = assess({ ...seedOpp, lastCheckedAt: null }, wfp);
    expect(unknown.freshness).toBe("unknown");
  });
});

describe("opportunity directory filtering", () => {
  const context = {
    organizationNameById: new Map(
      sampleDataset.organizations.map((o) => [o.id, o.name])
    ),
    crisisById: new Map(
      sampleDataset.crises.map((c) => [
        c.id,
        { name: c.name, countries: c.countries },
      ])
    ),
  };

  function titles(
    filters: ReturnType<typeof createDefaultOpportunityDirectoryFilters>
  ) {
    return filterOpportunities(
      sampleDataset.opportunities,
      filters,
      context
    ).map((o) => o.title);
  }

  it("defaults to open opportunities from the seed", () => {
    const all = titles(createDefaultOpportunityDirectoryFilters());
    expect(all).toHaveLength(3);
    expect(all.join(" ")).toMatch(/WFP|Logistics/);
  });

  it("filters by type, mode, crisis, organization, skill, location and search", () => {
    const base = createDefaultOpportunityDirectoryFilters();
    expect(
      titles({ ...base, opportunityTypes: ["logistics"] }).join(" ")
    ).toMatch(/Logistics/);
    expect(titles({ ...base, opportunityTypes: ["logistics"] })).toHaveLength(
      1
    );
    expect(titles({ ...base, participationModes: ["in-person"] })).toHaveLength(
      0
    );
    expect(
      titles({ ...base, crisisId: "crisis-gaza-emergency" }).join(" ")
    ).toMatch(/Healthcare/);
    expect(titles({ ...base, organizationId: "org-unhcr" }).join(" ")).toMatch(
      /Shelter/
    );
    expect(titles({ ...base, skills: ["clinical"] }).join(" ")).toMatch(
      /Healthcare/
    );
    expect(titles({ ...base, skills: ["clinical"] })).toHaveLength(1);
    expect(titles({ ...base, locationQuery: "remote" })).toHaveLength(3);
    expect(titles({ ...base, searchQuery: "shelter" }).join(" ")).toMatch(
      /Shelter/
    );
  });

  it("status filter defaults to open but can surface closed flagged records", () => {
    const withClosed: Opportunity[] = [
      ...sampleDataset.opportunities,
      { ...seedOpp, id: "opp-closed", slug: "closed-one", status: "closed" },
    ];
    const base = createDefaultOpportunityDirectoryFilters();
    expect(filterOpportunities(withClosed, base, context)).toHaveLength(3);
    expect(
      filterOpportunities(
        withClosed,
        { ...base, statuses: ["closed"] },
        context
      )
    ).toHaveLength(1);
    expect(
      filterOpportunities(withClosed, { ...base, statuses: [] }, context)
    ).toHaveLength(4);
  });
});
