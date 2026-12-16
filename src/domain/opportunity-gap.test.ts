import { describe, expect, it } from "vitest";
import { assessOpportunityGap } from "./opportunity-gap";
import type { Need } from "./schemas";

function need(overrides: Partial<Need> = {}): Need {
  return {
    id: "need-1",
    crisisId: "crisis-1",
    category: "food-and-nutrition",
    description: "Food assistance needed",
    geographicScope: "Northern region",
    urgencyLevel: "high",
    responsePhase: "immediate",
    reportedQuantity: {
      value: 1000,
      unit: "people",
      status: "estimated",
      confidence: "medium",
    },
    reportedUnmetRequirement: {
      value: 500,
      unit: "people",
      status: "estimated",
      confidence: "medium",
    },
    documentedResponse: {
      coverageStatus: "none-documented",
      description: "No documented response",
      organizationIds: [],
      confidence: "medium",
    },
    attribution: {
      sourceIds: ["src-1"],
      publishedAt: "2026-01-01T00:00:00.000Z",
      retrievedAt: "2026-01-02T00:00:00.000Z",
      reviewedAt: "2026-01-03T00:00:00.000Z",
      confidence: "medium",
    },
    ...overrides,
  };
}

describe("opportunity gap evidence (spec §4.8)", () => {
  it("documented unmet need with no response is described as under-addressed", () => {
    const result = assessOpportunityGap(need());
    expect(result.status).toBe("under-addressed");
    // Evidence dimensions stay exposed independently — no score field.
    expect(result.evidence.hasDocumentedUnmetRequirement).toBe(true);
    expect(result.evidence.coverageStatus).toBe("none-documented");
    expect(result.evidence.unmetConfidence).toBe("medium");
    expect("score" in result).toBe(false);
    expect("composite" in result.evidence).toBe(false);
  });

  it("low confidence is insufficient evidence, not a gap claim", () => {
    const result = assessOpportunityGap(
      need({
        reportedUnmetRequirement: {
          value: 500,
          unit: "people",
          status: "estimated",
          confidence: "low",
        },
      })
    );
    expect(result.status).toBe("insufficient-evidence");
  });

  it("unknown unmet requirement is insufficient evidence, never zero", () => {
    const result = assessOpportunityGap(
      need({
        reportedUnmetRequirement: {
          value: null,
          unit: null,
          status: "unknown",
          confidence: "low",
        },
      })
    );
    expect(result.status).toBe("insufficient-evidence");
  });

  it("unknown coverage is insufficient evidence, never treated as none", () => {
    const result = assessOpportunityGap(
      need({
        documentedResponse: {
          coverageStatus: "unknown",
          description: "Coverage not documented",
          organizationIds: [],
          confidence: "low",
        },
      })
    );
    expect(result.status).toBe("insufficient-evidence");
  });

  it("zero documented unmet requirement is not under-addressed", () => {
    const result = assessOpportunityGap(
      need({
        reportedUnmetRequirement: {
          value: 0,
          unit: "people",
          status: "confirmed",
          confidence: "high",
        },
      })
    );
    expect(result.status).toBe("sufficient-evidence");
  });

  it("absent unmet record is insufficient evidence even when coverage is none-documented (ticket 27)", () => {
    // No gap may be inferred from an absent record: unknown unmet stays
    // null (never coerced to zero) and never becomes under-addressed,
    // however the coverage dimension reads.
    const result = assessOpportunityGap(
      need({
        reportedUnmetRequirement: {
          value: null,
          unit: null,
          status: "unknown",
          confidence: "medium",
        },
        documentedResponse: {
          coverageStatus: "none-documented",
          description: "No documented response",
          organizationIds: [],
          confidence: "medium",
        },
      })
    );
    expect(result.status).toBe("insufficient-evidence");
    expect(result.status).not.toBe("under-addressed");
    expect(result.evidence.unmetValue).toBeNull();
    expect(result.evidence.hasDocumentedUnmetRequirement).toBe(false);
    expect(result.reasonCodes).toContain("unmet-requirement-unknown");
  });

  it("reported scale alone never becomes a gap when unmet is unknown (ticket 27)", () => {
    const result = assessOpportunityGap(
      need({
        reportedQuantity: {
          value: 1000,
          unit: "people",
          status: "estimated",
          confidence: "medium",
        },
        reportedUnmetRequirement: {
          value: null,
          unit: null,
          status: "unknown",
          confidence: "medium",
        },
      })
    );
    expect(result.status).toBe("insufficient-evidence");
    expect(result.evidence.unmetValue).toBeNull();
  });

  it("exposes no composite or ranking field of any name (ticket 27)", () => {
    const result = assessOpportunityGap(need());
    const keys = [...Object.keys(result), ...Object.keys(result.evidence)].map(
      (k) => k.toLowerCase()
    );
    for (const forbidden of [
      "score",
      "composite",
      "rank",
      "ranking",
      "severityscore",
    ]) {
      expect(keys.some((k) => k.includes(forbidden))).toBe(false);
    }
  });

  it("substantial documented response is not under-addressed", () => {
    const result = assessOpportunityGap(
      need({
        documentedResponse: {
          coverageStatus: "substantial",
          description: "Response under way",
          organizationIds: ["org-1"],
          confidence: "high",
        },
      })
    );
    expect(result.status).toBe("sufficient-evidence");
  });
});
