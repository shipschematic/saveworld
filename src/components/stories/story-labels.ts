import type {
  ImpactCategory,
  ImpactVerificationStatus,
  ReportedQuantity,
  StoryCategory,
} from "../../domain";

/**
 * Labels and quantity formatting for stories / Humanity in Action
 * (ticket 10, spec §§4.4H, 4.6, 4.13). Unknown quantities stay unknown:
 * rendered as unknown, never zero and never as an outcome.
 */

export const STORY_CATEGORY_LABELS: Record<StoryCategory, string> = {
  response: "Response",
  recovery: "Recovery",
  resilience: "Resilience",
  volunteer: "Volunteer",
  "professional-contribution": "Professional contribution",
  "organizational-progress": "Organizational progress",
  "community-led": "Community-led",
};

export const IMPACT_CATEGORY_LABELS: Record<ImpactCategory, string> = {
  "assistance-delivered": "Assistance delivered",
  "project-completed": "Project completed",
  "volunteer-engagement": "Volunteer engagement",
  "professional-contribution": "Professional contribution",
  "recovery-milestone": "Recovery milestone",
  "reported-funding": "Reported funding",
  other: "Other",
};

export const IMPACT_VERIFICATION_LABELS: Record<
  ImpactVerificationStatus,
  string
> = {
  "independently-verified": "Independently verified",
  "organization-reported": "Organization-reported",
  unverified: "Unverified",
};

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Result quantity for an impact record. Unknown renders as unknown —
 * never `0`, never charted, never an outcome claim.
 */
export function formatImpactResult(quantity: ReportedQuantity): string {
  if (quantity.status === "unknown" || quantity.value === null) {
    return "Unknown — quantity not recorded. Unknown is not zero and is not presented as an outcome.";
  }
  const amount = quantity.value.toLocaleString("en-GB");
  const value = quantity.unit ? `${amount} ${quantity.unit}` : amount;
  return `${value} (${quantity.status}, confidence: ${quantity.confidence})`;
}

export function freshnessLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
