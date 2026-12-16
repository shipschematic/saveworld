import type {
  AppealStatus,
  AppealType,
  CrisisStatus,
  ImpactCategory,
  ImpactVerificationStatus,
  NeedCategory,
  OrganizationCrisisRole,
  OrganizationType,
  RegionId,
  RelationshipStatus,
} from "../../domain";

const LABELS: Record<string, string> = {
  "international-organization": "International organization",
  "national-organization": "National organization",
  "local-organization": "Local organization",
  "community-group": "Community group",
  "food-and-nutrition": "Food and nutrition",
  "water-and-sanitation": "Water and sanitation",
  "shelter-and-housing": "Shelter and housing",
  healthcare: "Healthcare",
  "public-health": "Public health",
  protection: "Protection",
  education: "Education",
  logistics: "Logistics",
  infrastructure: "Infrastructure",
  "displacement-support": "Displacement support",
  "recovery-and-reconstruction": "Recovery and reconstruction",
  other: "Other",
  africa: "Africa",
  "asia-pacific": "Asia-Pacific",
  europe: "Europe",
  "middle-east": "Middle East",
  americas: "Americas",
  global: "Global",
  "operational-lead": "Operational lead",
  "implementing-partner": "Implementing partner",
  "supporting-organization": "Supporting organization",
  funder: "Funder",
  coordinator: "Coordinator",
  "emergency-response": "Emergency response",
  "ongoing-programme": "Ongoing programme",
  recovery: "Recovery",
  active: "Active",
  paused: "Paused",
  closed: "Closed",
  withdrawn: "Withdrawn",
  inactive: "Inactive",
  ended: "Ended",
  ongoing: "Ongoing",
  deteriorating: "Deteriorating",
  emerging: "Emerging",
  "assistance-delivered": "Assistance delivered",
  "project-completed": "Project completed",
  "volunteer-engagement": "Volunteer engagement",
  "professional-contribution": "Professional contribution",
  "recovery-milestone": "Recovery milestone",
  "reported-funding": "Reported funding",
  "independently-verified": "Independently verified",
  "organization-reported": "Organization-reported",
  unverified: "Unverified",
};

export function humanLabel(value: string): string {
  const known = LABELS[value];
  if (known) return known;
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export const organizationTypeLabel = (v: OrganizationType) => humanLabel(v);
export const needCategoryLabel = (v: NeedCategory) => humanLabel(v);
export const regionLabel = (v: RegionId) => humanLabel(v);
export const crisisRoleLabel = (v: OrganizationCrisisRole) => humanLabel(v);
export const appealTypeLabel = (v: AppealType) => humanLabel(v);
export const appealStatusLabel = (v: AppealStatus) => humanLabel(v);
export const relationshipStatusLabel = (v: RelationshipStatus) => humanLabel(v);
export const crisisStatusLabel = (v: CrisisStatus) => humanLabel(v);
export const impactCategoryLabel = (v: ImpactCategory) => humanLabel(v);
export const impactVerificationLabel = (v: ImpactVerificationStatus) =>
  humanLabel(v);

export function formatDate(iso: string | null | undefined): string {
  if (iso === null || iso === undefined) return "Not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Typographic monogram from organization name — no imagery without rights. */
export function organizationMonogram(name: string): string {
  const words = name
    .replace(/^The\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
