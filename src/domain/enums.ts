/**
 * Domain enumerations (spec.md §4.6–§4.9).
 *
 * Trust classification (§4.9) is a separate axis from crisis relevance:
 * nothing here combines them, and no enum carries a numeric score.
 */
export const CRISIS_STATUSES = [
  "emerging",
  "ongoing",
  "deteriorating",
  "recovery",
] as const;
export type CrisisStatus = (typeof CRISIS_STATUSES)[number];

export const CRISIS_CATEGORIES = [
  "conflict",
  "natural-disaster",
  "health-emergency",
  "food-security",
  "displacement",
  "climate-related",
  "other",
] as const;
export type CrisisCategory = (typeof CRISIS_CATEGORIES)[number];

export const REGION_IDS = [
  "africa",
  "asia-pacific",
  "europe",
  "middle-east",
  "americas",
  "global",
] as const;
export type RegionId = (typeof REGION_IDS)[number];

export const NEED_CATEGORIES = [
  "food-and-nutrition",
  "water-and-sanitation",
  "shelter-and-housing",
  "healthcare",
  "public-health",
  "protection",
  "education",
  "logistics",
  "infrastructure",
  "displacement-support",
  "recovery-and-reconstruction",
  "other",
] as const;
export type NeedCategory = (typeof NEED_CATEGORIES)[number];

export const URGENCY_LEVELS = [
  "critical",
  "high",
  "moderate",
  "low",
  "unknown",
] as const;
export type UrgencyLevel = (typeof URGENCY_LEVELS)[number];

export const RESPONSE_PHASES = ["immediate", "ongoing", "recovery"] as const;
export type ResponsePhase = (typeof RESPONSE_PHASES)[number];

export const CONFIDENCE_LEVELS = ["high", "medium", "low"] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

/** How a reported quantity is known. `unknown` means value is null — never zero. */
export const DATA_STATUSES = ["confirmed", "estimated", "unknown"] as const;
export type DataStatus = (typeof DATA_STATUSES)[number];

/** Derived from review age; see freshness.ts. */
export const FRESHNESS_STATUSES = [
  "current",
  "aging",
  "stale",
  "unknown",
] as const;
export type FreshnessStatus = (typeof FRESHNESS_STATUSES)[number];

/** Spec §4.6 trust classifications. Separate axis from crisis relevance (§4.9). */
export const TRUST_CLASSIFICATIONS = [
  "VERIFIED",
  "REVIEWED",
  "UNVERIFIED",
] as const;
export type TrustClassification = (typeof TRUST_CLASSIFICATIONS)[number];

export const PUBLICATION_STATUSES = [
  "draft",
  "published",
  "withdrawn",
] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const ORGANIZATION_TYPES = [
  "international-organization",
  "national-organization",
  "local-organization",
  "community-group",
  "other",
] as const;
export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

export const ORGANIZATION_CRISIS_ROLES = [
  "operational-lead",
  "implementing-partner",
  "supporting-organization",
  "funder",
  "coordinator",
  "other",
] as const;
export type OrganizationCrisisRole = (typeof ORGANIZATION_CRISIS_ROLES)[number];

export const RELATIONSHIP_STATUSES = ["active", "inactive", "ended"] as const;
export type RelationshipStatus = (typeof RELATIONSHIP_STATUSES)[number];

/**
 * Documented response coverage for a need.
 * `unknown` is distinct from `none-documented`: missing data is never
 * presented as absence of response or absence of need (spec §4.7, §4.8).
 */
export const RESPONSE_COVERAGE_STATUSES = [
  "none-documented",
  "partial",
  "substantial",
  "unknown",
] as const;
export type ResponseCoverageStatus =
  (typeof RESPONSE_COVERAGE_STATUSES)[number];

export const APPEAL_TYPES = [
  "emergency-response",
  "ongoing-programme",
  "recovery",
] as const;
export type AppealType = (typeof APPEAL_TYPES)[number];

export const APPEAL_STATUSES = [
  "active",
  "paused",
  "closed",
  "withdrawn",
] as const;
export type AppealStatus = (typeof APPEAL_STATUSES)[number];

export const DESTINATION_VERIFICATION_STATUSES = [
  "verified",
  "unverified",
  "failed",
  "not-checked",
] as const;
export type DestinationVerificationStatus =
  (typeof DESTINATION_VERIFICATION_STATUSES)[number];

export const OPPORTUNITY_TYPES = [
  "remote-volunteering",
  "local-volunteering",
  "in-person-volunteering",
  "professional-expertise",
  "supplies-and-resources",
  "logistics",
  "fundraising",
  "organizational-support",
] as const;
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

export const PARTICIPATION_MODES = ["remote", "in-person", "hybrid"] as const;
export type ParticipationMode = (typeof PARTICIPATION_MODES)[number];

export const OPPORTUNITY_STATUSES = ["open", "closed", "withdrawn"] as const;
export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];

/** Verification recorded for an opportunity or evidence claim. */
export const VERIFICATION_STATUSES = [
  "verified",
  "reviewed",
  "unverified",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const EVIDENCE_VERIFICATION_STATUSES = [
  "confirmed",
  "reported",
  "unverified",
] as const;
export type EvidenceVerificationStatus =
  (typeof EVIDENCE_VERIFICATION_STATUSES)[number];

export const IMPACT_VERIFICATION_STATUSES = [
  "independently-verified",
  "organization-reported",
  "unverified",
] as const;
export type ImpactVerificationStatus =
  (typeof IMPACT_VERIFICATION_STATUSES)[number];

export const IMPACT_CATEGORIES = [
  "assistance-delivered",
  "project-completed",
  "volunteer-engagement",
  "professional-contribution",
  "recovery-milestone",
  "reported-funding",
  "other",
] as const;
export type ImpactCategory = (typeof IMPACT_CATEGORIES)[number];

export const STORY_CATEGORIES = [
  "response",
  "recovery",
  "resilience",
  "volunteer",
  "professional-contribution",
  "organizational-progress",
  "community-led",
] as const;
export type StoryCategory = (typeof STORY_CATEGORIES)[number];

export const SOURCE_TYPES = [
  "official-report",
  "intergovernmental",
  "humanitarian-organization",
  "government",
  "independent-reporting",
  "academic",
  "platform-editorial",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const SEVERITY_LEVELS = [
  "critical",
  "high",
  "moderate",
  "low",
  "unknown",
] as const;
export type SeverityLevel = (typeof SEVERITY_LEVELS)[number];

export const RELATED_ENTITY_TYPES = [
  "crisis",
  "crisis-update",
  "need",
  "organization",
  "trust-assessment",
  "donation-appeal",
  "opportunity",
  "impact-record",
  "story",
] as const;
export type RelatedEntityType = (typeof RELATED_ENTITY_TYPES)[number];

/**
 * `sample` data is development/example data and must be visibly labelled
 * as such; it can never be presented as live production information
 * (spec §5 Phase 1).
 */
export const DATASET_KINDS = ["sample", "live"] as const;
export type DatasetKind = (typeof DATASET_KINDS)[number];
