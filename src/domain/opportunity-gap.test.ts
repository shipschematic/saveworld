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
