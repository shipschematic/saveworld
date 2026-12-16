import { describe, expect, it } from "vitest";
import { sampleDataset } from "./seed-data";
import { validateDataset } from "./validate-dataset";
import { domainDatasetSchema } from "./schemas";
import { computeFreshness } from "./freshness";
import {
  isEligibleDonationDestination,
  isTrustedDonationOrganization,
} from "./eligibility";
import { assessOpportunityGap } from "./opportunity-gap";

const capturedAt = new Date(sampleDataset.capturedAt);

describe("seed dataset contract", () => {
  it("parses against the domain schema and is labelled as sample data", () => {
    expect(domainDatasetSchema.safeParse(sampleDataset).success).toBe(true);
    expect(sampleDataset.kind).toBe("sample");
    expect(sampleDataset.label).toMatch(/sample/i);
  });

  it("has no cross-reference or integrity issues", () => {
    expect(validateDataset(sampleDataset)).toEqual([]);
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

  it("freshness is derivable at capture time and includes a stale record", () => {
    const statuses = sampleDataset.crises.map((crisis) =>
      computeFreshness(crisis.attribution.reviewedAt, capturedAt)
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
            capturedAt
          )
        ).toBe(true);
        expect(
          isEligibleDonationDestination(
            org,
            sampleDataset.trustAssessments,
            appeal,
            capturedAt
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
            capturedAt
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
    const issues = validateDataset(broken);
    expect(issues.length).toBeGreaterThan(0);
    expect(
      issues.some((i) => i.message.includes("crisis-does-not-exist"))
    ).toBe(true);
  });

  it("reports duplicate ids", () => {
    const broken = structuredClone(sampleDataset) as typeof sampleDataset;
    broken.crises.push({ ...broken.crises[0] });
    const issues = validateDataset(broken);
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
