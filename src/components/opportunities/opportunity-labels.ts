import { humanLabel } from "../organizations/organization-labels";
import type {
  FreshnessStatus,
  OpportunityStatus,
  OpportunityType,
  ParticipationMode,
  VerificationStatus,
} from "../../domain";

const TYPE_LABELS: Record<OpportunityType, string> = {
  "remote-volunteering": "Remote volunteering",
  "local-volunteering": "Local volunteering",
  "in-person-volunteering": "In-person volunteering",
  "professional-expertise": "Professional expertise",
  "supplies-and-resources": "Supplies and resources",
  logistics: "Logistics",
  fundraising: "Fundraising",
  "organizational-support": "Organizational support",
};

const MODE_LABELS: Record<ParticipationMode, string> = {
  remote: "Remote",
  "in-person": "In person",
  hybrid: "Hybrid",
};

const STATUS_LABELS: Record<OpportunityStatus, string> = {
  open: "Open",
  closed: "Closed",
  withdrawn: "Withdrawn",
};

const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  verified: "Verified",
  reviewed: "Reviewed",
  unverified: "Unverified",
};

const FRESHNESS_LABELS: Record<FreshnessStatus, string> = {
  current: "Current",
  aging: "Aging — last checked over 30 days ago",
  stale: "Stale — last checked over 90 days ago",
  unknown: "Freshness unknown",
};

export const opportunityTypeLabel = (v: OpportunityType): string =>
  TYPE_LABELS[v] ?? humanLabel(v);
export const participationModeLabel = (v: ParticipationMode): string =>
  MODE_LABELS[v] ?? humanLabel(v);
export const opportunityStatusLabel = (v: OpportunityStatus): string =>
  STATUS_LABELS[v] ?? humanLabel(v);
export const opportunityVerificationLabel = (v: VerificationStatus): string =>
  VERIFICATION_LABELS[v] ?? humanLabel(v);
export const freshnessLabel = (v: FreshnessStatus): string =>
  FRESHNESS_LABELS[v] ?? humanLabel(v);
