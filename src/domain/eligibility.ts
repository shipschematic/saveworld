import type { DonationAppeal, Organization, TrustAssessment } from "./schemas";
import type { TrustClassification } from "./enums";
import {
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "./reference-instant";

/**
 * Trust eligibility (spec §4.9).
 *
 * Trust classification answers one question only: is this organization
 * legitimate and accountable enough to be presented as a trusted
 * destination? It says nothing about relevance to a crisis or need —
 * that evidence lives in Organization–Crisis relationships. The two
 * axes are never combined and no score is derived from either.
 */

export function isTrustAssessmentExpired(
  assessment: TrustAssessment,
  now?: ReferenceInstantInput
): boolean {
  if (assessment.reviewExpiresAt === null) return false;
  return (
    Date.parse(assessment.reviewExpiresAt) <
    resolveReferenceInstant(now).getTime()
  );
}

/** The most recently assessed trust record for an organization, if any. */
export function getCurrentTrustAssessment(
  organization: Pick<Organization, "id">,
  assessments: readonly TrustAssessment[]
): TrustAssessment | null {
  let current: TrustAssessment | null = null;
  for (const assessment of assessments) {
    if (assessment.organizationId !== organization.id) continue;
    if (
      current === null ||
      Date.parse(assessment.assessedAt) >= Date.parse(current.assessedAt)
    ) {
      current = assessment;
    }
  }
  return current;
}

export function getTrustClassification(
  organization: Pick<Organization, "id">,
  assessments: readonly TrustAssessment[]
): TrustClassification | null {
  return (
    getCurrentTrustAssessment(organization, assessments)?.classification ?? null
  );
}

/**
 * Trusted donation destinations must be VERIFIED or REVIEWED with a
 * current (unexpired) assessment. UNVERIFIED organizations — and
 * organizations with no assessment — are structurally excluded.
 */
export function isTrustedDonationOrganization(
  organization: Pick<Organization, "id">,
  assessments: readonly TrustAssessment[],
  now?: ReferenceInstantInput
): boolean {
  const current = getCurrentTrustAssessment(organization, assessments);
  if (current === null) return false;
  if (
    current.classification !== "VERIFIED" &&
    current.classification !== "REVIEWED"
  ) {
    return false;
  }
  return !isTrustAssessmentExpired(current, now);
}

/**
 * An appeal may be presented as an eligible donation destination only
 * when it is active, its external destination is verified and recently
 * checked, and its organization is a trusted destination. Payment is
 * always processed by the organization, never by this platform (§4.10).
 */
export function isEligibleDonationDestination(
  organization: Pick<Organization, "id">,
  assessments: readonly TrustAssessment[],
  appeal: DonationAppeal,
  now?: ReferenceInstantInput
): boolean {
  if (appeal.organizationId !== organization.id) return false;
  if (appeal.status !== "active") return false;
  if (appeal.destinationVerificationStatus !== "verified") return false;
  if (appeal.destinationLastCheckedAt === null) return false;
  if (appeal.processingModel !== "external-organization") return false;
  return isTrustedDonationOrganization(organization, assessments, now);
}
