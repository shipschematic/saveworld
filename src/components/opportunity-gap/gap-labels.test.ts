import { describe, expect, it } from "vitest";
import type { OpportunityGapAssessment } from "../../domain/index";
import {
  GAP_EVIDENCE_KIND_LABELS,
  gapEvidenceKind,
  gapEvidenceKindExplanation,
} from "./gap-labels";

function assessment(
  status: OpportunityGapAssessment["status"]
): OpportunityGapAssessment {
  return {
    status,
    reasonCodes: [],
    evidence: {
      hasDocumentedUnmetRequirement: status === "under-addressed",
      unmetValue: status === "under-addressed" ? 500 : null,
      unmetUnit: "people",
      unmetConfidence: "medium",
      coverageStatus: "partial",
      coverageConfidence: "medium",
      urgencyLevel: "high",
    },
  };
}

describe("gap evidence kind separation (ticket 27)", () => {
  it("maps each derived status to a distinct evidence kind", () => {
    expect(gapEvidenceKind(assessment("under-addressed"))).toBe(
      "documented-shortage"
    );
    expect(gapEvidenceKind(assessment("sufficient-evidence"))).toBe(
      "no-documented-shortage"
    );
    expect(gapEvidenceKind(assessment("insufficient-evidence"))).toBe(
      "information-gap"
    );
  });

  it("labels a documented shortage differently from an information gap", () => {
    expect(GAP_EVIDENCE_KIND_LABELS["documented-shortage"]).toMatch(
      /documented shortage/i
    );
    expect(GAP_EVIDENCE_KIND_LABELS["information-gap"]).toMatch(
      /information gap/i
    );
    expect(GAP_EVIDENCE_KIND_LABELS["information-gap"]).toMatch(
      /insufficient evidence/i
    );
    expect(GAP_EVIDENCE_KIND_LABELS["no-documented-shortage"]).toMatch(
      /no documented shortage/i
    );
    const labels = Object.values(GAP_EVIDENCE_KIND_LABELS);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("states the status is derived, not directly reported", () => {
    for (const kind of [
      "documented-shortage",
      "no-documented-shortage",
      "information-gap",
    ] as const) {
      expect(gapEvidenceKindExplanation(kind)).toMatch(/derived/i);
      expect(gapEvidenceKindExplanation(kind)).toMatch(
        /not itself directly reported|never treated as zero|not a documented shortage/i
      );
    }
  });

  it("information-gap explanation keeps unknown distinct from zero and no response", () => {
    const text = gapEvidenceKindExplanation("information-gap");
    expect(text).toMatch(/unknown is never zero/i);
    expect(text).toMatch(/does not mean no response|not evidence of no need/i);
  });
});
