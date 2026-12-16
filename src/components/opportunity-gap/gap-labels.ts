import type {
  ConfidenceLevel,
  DonationAppeal,
  MoneyAmount,
  OpportunityGapAssessment,
  ReportedQuantity,
} from "../../domain/index";
import { OPPORTUNITY_GAP_STATUSES } from "../../domain/index";
import { humanLabel, formatDate } from "../organizations/organization-labels";

export { formatDate };
export { humanLabel };

// Single source in domain (ticket 33): the same order drives URL parsing.
export const GAP_STATUS_ORDER = OPPORTUNITY_GAP_STATUSES;

export type GapStatusFilter = (typeof GAP_STATUS_ORDER)[number];

export const GAP_STATUS_LABELS: Record<GapStatusFilter, string> = {
  "under-addressed": "Under-addressed",
  "sufficient-evidence": "Sufficient evidence",
  "insufficient-evidence": "Insufficient evidence",
};

export function gapStatusLabel(status: GapStatusFilter): string {
  return GAP_STATUS_LABELS[status];
}

/**
 * Evidence kind for the derived Opportunity Gap status (ticket 27).
 * Presentation labels over the domain status: they separate a shortage
 * documented by reported evidence from an information gap where evidence
 * is insufficient. No kind is itself directly reported evidence.
 */
export type GapEvidenceKind =
  "documented-shortage" | "no-documented-shortage" | "information-gap";

export function gapEvidenceKind(
  assessment: OpportunityGapAssessment
): GapEvidenceKind {
  switch (assessment.status) {
    case "under-addressed":
      return "documented-shortage";
    case "sufficient-evidence":
      return "no-documented-shortage";
    case "insufficient-evidence":
      return "information-gap";
  }
}

export const GAP_EVIDENCE_KIND_LABELS: Record<GapEvidenceKind, string> = {
  "documented-shortage": "Documented shortage",
  "no-documented-shortage": "No documented shortage on the documented evidence",
  "information-gap": "Information gap — insufficient evidence",
};

export function gapEvidenceKindExplanation(kind: GapEvidenceKind): string {
  switch (kind) {
    case "documented-shortage":
      return "Derived assessment: a shortage is documented because a reported unmet requirement above zero and partial or none-documented response coverage are both reported with at least medium confidence. This status is calculated from the reported evidence above — it is not itself directly reported.";
    case "no-documented-shortage":
      return "Derived assessment: the documented evidence does not show a documented shortage. This status is calculated from the reported evidence above — unknown or missing evidence is never treated as zero need or as no response.";
    case "information-gap":
      return "Derived assessment: there is insufficient evidence to assess a gap. This is an information gap, not a documented shortage and not evidence of no need: unknown is never zero, and unknown coverage does not mean no response.";
  }
}

export function gapStatusExplanation(status: GapStatusFilter): string {
  switch (status) {
    case "under-addressed":
      return "Under-addressed on the documented evidence: unmet need is documented above zero while documented response coverage is partial or none-documented, with at least medium confidence in both dimensions.";
    case "sufficient-evidence":
      return "Sufficient evidence — the documented evidence does not show an under-addressed gap for this need.";
    case "insufficient-evidence":
      return "Insufficient evidence — this gap cannot be confidently assessed from the evidence documented here. Missing evidence is listed below.";
  }
}

/**
 * Plain-language explanation for each machine-readable reason code.
 * Codes are still shown verbatim in the UI; this text only explains them.
 */
export function reasonCodeLabel(code: string): string {
  switch (code) {
    case "unmet-requirement-unknown":
      return "Reported unmet requirement is unknown";
    case "unmet-requirement-documented":
      return "A documented unmet requirement above zero is reported";
    case "unmet-requirement-documented-zero":
      return "Reported unmet requirement is documented as zero";
    case "unmet-confidence-low":
      return "Confidence in the reported unmet requirement is low";
    case "coverage-unknown":
      return "Documented response coverage is unknown";
    case "coverage-none-documented":
      return "Documented response coverage is none-documented (no response is documented)";
    case "coverage-partial":
      return "Documented response coverage is partial";
    case "coverage-substantial":
      return "Documented response coverage is substantial";
    case "coverage-confidence-low":
      return "Confidence in documented response coverage is low";
    default:
      return humanLabel(code);
  }
}

/** What evidence is missing, derived only from insufficient-evidence codes. */
export function missingEvidenceItems(
  assessment: OpportunityGapAssessment
): string[] {
  if (assessment.status !== "insufficient-evidence") return [];
  const items: string[] = [];
  for (const code of assessment.reasonCodes) {
    switch (code) {
      case "unmet-requirement-unknown":
        items.push(
          "the reported unmet requirement — unknown does not mean zero and is not evidence of no need"
        );
        break;
      case "unmet-confidence-low":
        items.push(
          "at least medium confidence in the reported unmet requirement"
        );
        break;
      case "coverage-unknown":
        items.push(
          "documented response coverage — unknown is not the same as no response"
        );
        break;
      case "coverage-confidence-low":
        items.push(
          "at least medium confidence in documented response coverage"
        );
        break;
      default:
        break;
    }
  }
  return items;
}

export function coverageLabel(status: string): string {
  switch (status) {
    case "none-documented":
      return "None documented";
    case "partial":
      return "Partial";
    case "substantial":
      return "Substantial";
    case "unknown":
      return "Unknown";
    default:
      return humanLabel(status);
  }
}

export function confidenceText(confidence: ConfidenceLevel): string {
  return humanLabel(confidence).toLowerCase();
}

export function formatQuantity(quantity: ReportedQuantity): string {
  if (quantity.status === "unknown" || quantity.value === null) {
    return "Unknown — not reliably reported.";
  }
  const amount = quantity.value.toLocaleString("en-GB");
  const unit = quantity.unit ? ` ${quantity.unit}` : "";
  return `${amount}${unit} (${quantity.status}, confidence ${quantity.confidence})`;
}

/**
 * A money figure counts as reliable only when a numeric amount is documented
 * with a known status and at least medium confidence. Low-confidence or
 * unknown figures are never treated as reliable, and pledges are never
 * counted as received or delivered assistance.
 */
export function isReliableMoney(
  money: MoneyAmount | null
): money is MoneyAmount & { amount: number } {
  return (
    money !== null &&
    money.amount !== null &&
    money.status !== "unknown" &&
    money.confidence !== "low"
  );
}

export function appealHasReliableFigures(appeal: DonationAppeal): boolean {
  return (
    isReliableMoney(appeal.funding.requested) ||
    isReliableMoney(appeal.funding.pledged) ||
    isReliableMoney(appeal.funding.received) ||
    appeal.funding.assistanceDelivered !== null
  );
}

export function formatMoney(money: MoneyAmount | null): string {
  if (money === null || money.status === "unknown" || money.amount === null) {
    return "Unknown — no reliable figure documented";
  }
  return `${money.amount.toLocaleString("en-GB")} ${money.currency} (${money.status}, confidence ${money.confidence})`;
}

export function freshnessLabel(status: string): string {
  return humanLabel(status);
}
