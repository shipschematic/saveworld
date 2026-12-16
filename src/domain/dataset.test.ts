import { afterEach, describe, expect, it, vi } from "vitest";
import { sampleDataset } from "./seed-data";
import { validateDataset } from "./validate-dataset";
import { domainDatasetSchema } from "./schemas";
import { computeFreshness } from "./freshness";
import {
  isEligibleDonationDestination,
  isTrustedDonationOrganization,
} from "./eligibility";
import { assessOpportunityGap } from "./opportunity-gap";

// Explicit fixed reference instant injected by tests (#22 contract):
// never derived from the dataset capture instant, which is provenance only.
const FIXED_REFERENCE_INSTANT = new Date("2026-06-15T12:00:00.000Z");

describe("seed dataset contract", () => {
  it("parses against the domain schema and is labelled as sample data", () => {
    expect(domainDatasetSchema.safeParse(sampleDataset).success).toBe(true);
    expect(sampleDataset.kind).toBe("sample");
    expect(sampleDataset.label).toMatch(/sample/i);
  });

  it("records no unreachable stale editorial-source URL (ticket 40)", () => {
    const editorial = sampleDataset.sources.find(
      (s) => s.id === "src-saveworld-editorial"
    );
    expect(editorial).toBeDefined();
    expect(editorial!.url).toBe("https://saveworld.surge.sh/sources");
    expect(sampleDataset.sources.some((s) => s.url.includes("pages.dev"))).toBe(
      false
    );
  });

  it("has no cross-reference or integrity issues", () => {
    expect(validateDataset(sampleDataset, FIXED_REFERENCE_INSTANT)).toEqual([]);
  });

  it("covers crises, organizations, needs, appeals, opportunities, sources, evidence, impact and stories", () => {
    expect(sampleDataset.crises.length).toBeGreaterThanOrEqual(4);
    expect(sampleDataset.organizations.length).toBeGreaterThanOrEqual(5);
    expect(sampleDataset.needs.length).toBeGreaterThanOrEqual(5);
    expect(sampleDataset.donationAppeals.length).toBeGreaterThanOrEqual(2);
    expect(sampleDataset.opportunities.length).toBeGreaterThanOrEqual(2);
    expect(sampleDataset.sources.length).toBeGreaterThanOrEqual(8);
    expect(sampleDataset.evidenceRecords.length).toBeGreaterThanOrEqual(5);
    expect(sampleDataset.impactRecords.length).toBeGreaterThanOrEqual(1);
    expect(sampleDataset.stories.length).toBeGreaterThanOrEqual(1);
    expect(sampleDataset.crisisUpdates.length).toBeGreaterThanOrEqual(1);
  });

  it("covers all three trust classifications", () => {
    const classifications = new Set(
      sampleDataset.trustAssessments.map((t) => t.classification)
    );
    expect(classifications).toEqual(
      new Set(["VERIFIED", "REVIEWED", "UNVERIFIED"])
    );
  });

  it("every record carries attribution to a registered source", () => {
    const sourceIds = new Set(sampleDataset.sources.map((s) => s.id));
    const attributed = [
      ...sampleDataset.crises,
      ...sampleDataset.needs,
      ...sampleDataset.organizations,
      ...sampleDataset.donationAppeals,
      ...sampleDataset.opportunities,
      ...sampleDataset.impactRecords,
      ...sampleDataset.stories,
    ];
    for (const record of attributed) {
      expect(record.attribution.sourceIds.length).toBeGreaterThan(0);
      for (const sourceId of record.attribution.sourceIds) {
        expect(sourceIds.has(sourceId)).toBe(true);
      }
    }
  });

  it("freshness is derivable at a fixed reference instant and includes a stale record", () => {
    const statuses = sampleDataset.crises.map((crisis) =>
      computeFreshness(crisis.attribution.reviewedAt, FIXED_REFERENCE_INSTANT)
    );
    expect(statuses).toContain("current");
    expect(statuses).toContain("stale");
  });

  it("unknown quantities stay unknown — missing data is never zero", () => {
    for (const crisis of sampleDataset.crises) {
      if (crisis.affectedPeople.status === "unknown") {
        expect(crisis.affectedPeople.value).toBeNull();
      }
    }
    // The sample dataset deliberately asserts no unmet-requirement numbers.
    for (const need of sampleDataset.needs) {
      expect(need.reportedUnmetRequirement.status).toBe("unknown");
      expect(need.reportedUnmetRequirement.value).toBeNull();
      expect(assessOpportunityGap(need).status).toBe("insufficient-evidence");
    }
  });

  it("no active appeal belongs to an UNVERIFIED organization", () => {
    for (const appeal of sampleDataset.donationAppeals) {
      if (appeal.status !== "active") continue;
      const org = sampleDataset.organizations.find(
        (o) => o.id === appeal.organizationId
      );
      expect(org).toBeDefined();
      if (org) {
        expect(
          isTrustedDonationOrganization(
            org,
            sampleDataset.trustAssessments,
            FIXED_REFERENCE_INSTANT
          )
        ).toBe(true);
        expect(
          isEligibleDonationDestination(
            org,
            sampleDataset.trustAssessments,
            appeal,
            FIXED_REFERENCE_INSTANT
          )
        ).toBe(true);
      }
    }
  });

  it("the UNVERIFIED sample organization is never eligible", () => {
    const unverified = sampleDataset.trustAssessments.filter(
      (t) => t.classification === "UNVERIFIED"
    );
    expect(unverified.length).toBeGreaterThan(0);
    for (const trust of unverified) {
      const org = sampleDataset.organizations.find(
        (o) => o.id === trust.organizationId
      );
      expect(org).toBeDefined();
      if (org) {
        expect(
          isTrustedDonationOrganization(
            org,
            sampleDataset.trustAssessments,
            FIXED_REFERENCE_INSTANT
          )
        ).toBe(false);
      }
    }
  });

  it("funding requested/pledged/received/delivered stay distinct fields", () => {
    for (const appeal of sampleDataset.donationAppeals) {
      expect(Object.keys(appeal.funding).sort()).toEqual(
        ["assistanceDelivered", "pledged", "received", "requested"].sort()
      );
    }
  });

  it("serialized dataset contains no composite score or ranking fields", () => {
    const serialized = JSON.stringify(sampleDataset);
    expect(serialized).not.toMatch(
      /compositeScore|overallScore|gapScore|ranking/i
    );
    expect(serialized).not.toMatch(/"score"\s*:/);
  });
});

describe("validateDataset detects broken references", () => {
  it("reports unresolved crisis references", () => {
    const broken = structuredClone(sampleDataset) as typeof sampleDataset;
    broken.needs.push({
      ...broken.needs[0],
      id: "need-broken",
      crisisId: "crisis-does-not-exist",
    });
    const issues = validateDataset(broken, FIXED_REFERENCE_INSTANT);
    expect(issues.length).toBeGreaterThan(0);
    expect(
      issues.some((i) => i.message.includes("crisis-does-not-exist"))
    ).toBe(true);
  });

  it("reports duplicate ids", () => {
    const broken = structuredClone(sampleDataset) as typeof sampleDataset;
    broken.crises.push({ ...broken.crises[0] });
    const issues = validateDataset(broken, FIXED_REFERENCE_INSTANT);
    expect(issues.some((i) => i.code === "duplicate-id")).toBe(true);
  });

  it("binds trust evidence to the assessed organization", () => {
    const evidenceById = new Map(
      sampleDataset.evidenceRecords.map((record) => [record.id, record])
    );
    for (const assessment of sampleDataset.trustAssessments) {
      if (
        assessment.classification !== "VERIFIED" &&
        assessment.classification !== "REVIEWED"
      ) {
        continue;
      }
      for (const evidenceId of assessment.evidenceIds) {
        const evidence = evidenceById.get(evidenceId);
        expect(evidence?.relatedEntityId).toBe(assessment.organizationId);
      }
    }
  });
});

describe("validateDataset reference instant (contract #22)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function expiringAfterCapture() {
    const dataset = structuredClone(sampleDataset) as typeof sampleDataset;
    // Expires after the dataset capture instant (2026-06-15) but before
    // the fake real clock (2026-12-16): trusted at capture, expired now.
    for (const assessment of dataset.trustAssessments) {
      assessment.reviewExpiresAt = "2026-07-01T00:00:00.000Z";
    }
    return dataset;
  }

  it("omitted instant uses the real clock, not the capture instant", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    const issues = validateDataset(expiringAfterCapture());
    expect(
      issues.some((i) => i.code === "active-appeal-untrusted-organization")
    ).toBe(true);
  });

  it("injected instant before expiry reports no untrusted active appeal", () => {
    const issues = validateDataset(
      expiringAfterCapture(),
      "2026-06-15T12:00:00.000Z"
    );
    expect(
      issues.some((i) => i.code === "active-appeal-untrusted-organization")
    ).toBe(false);
  });
});
