import type { Need } from "./schemas";
import type {
  ConfidenceLevel,
  ResponseCoverageStatus,
  UrgencyLevel,
} from "./enums";

/**
 * Opportunity Gap evidence (spec §4.8).
 *
 * Dimensions are exposed independently, in their original units, with
 * their own confidence. There is deliberately no composite score,
 * weighted sum, or ranking anywhere in this contract — a reader (or a
 * later UI) must see severity, scale, unmet need, response coverage,
 * and confidence as separate evidence. When evidence is insufficient
 * the honest output is "insufficient-evidence" (cannot be confidently
 * assessed), never an invented gap.
 */

export const OPPORTUNITY_GAP_STATUSES = [
  "under-addressed",
  "sufficient-evidence",
  "insufficient-evidence",
] as const;

export type OpportunityGapStatus = (typeof OPPORTUNITY_GAP_STATUSES)[number];

export interface OpportunityGapEvidence {
  hasDocumentedUnmetRequirement: boolean;
  unmetValue: number | null;
  unmetUnit: string | null;
  unmetConfidence: ConfidenceLevel;
  coverageStatus: ResponseCoverageStatus;
  coverageConfidence: ConfidenceLevel;
  urgencyLevel: UrgencyLevel;
}

export interface OpportunityGapAssessment {
  status: OpportunityGapStatus;
  evidence: OpportunityGapEvidence;
  /** Machine-readable reasons, each tied to one evidence dimension. */
  reasonCodes: string[];
}

export function assessOpportunityGap(need: Need): OpportunityGapAssessment {
  const unmet = need.reportedUnmetRequirement;
  const coverage = need.documentedResponse;

  const evidence: OpportunityGapEvidence = {
    hasDocumentedUnmetRequirement:
      unmet.status !== "unknown" && unmet.value !== null && unmet.value > 0,
    unmetValue: unmet.value,
    unmetUnit: unmet.unit,
    unmetConfidence: unmet.confidence,
    coverageStatus: coverage.coverageStatus,
    coverageConfidence: coverage.confidence,
    urgencyLevel: need.urgencyLevel,
  };

  const reasons: string[] = [];
  let insufficient = false;

  if (unmet.status === "unknown" || unmet.value === null) {
    insufficient = true;
    reasons.push("unmet-requirement-unknown");
  } else if (unmet.value > 0) {
    reasons.push("unmet-requirement-documented");
  } else {
    reasons.push("unmet-requirement-documented-zero");
  }

  if (unmet.confidence === "low") {
    insufficient = true;
    reasons.push("unmet-confidence-low");
  }

  if (coverage.coverageStatus === "unknown") {
    insufficient = true;
    reasons.push("coverage-unknown");
  } else {
    reasons.push(`coverage-${coverage.coverageStatus}`);
  }

  if (coverage.confidence === "low") {
    insufficient = true;
    reasons.push("coverage-confidence-low");
  }

  if (insufficient) {
    return { status: "insufficient-evidence", evidence, reasonCodes: reasons };
  }

  if (
    evidence.hasDocumentedUnmetRequirement &&
    (coverage.coverageStatus === "none-documented" ||
      coverage.coverageStatus === "partial")
  ) {
    return { status: "under-addressed", evidence, reasonCodes: reasons };
  }

  return { status: "sufficient-evidence", evidence, reasonCodes: reasons };
}
