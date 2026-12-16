import {
  computeFreshness,
  getAttributionFreshness,
  isStale,
} from "./freshness";
import {
  isEligibleDonationDestination,
  isTrustAssessmentExpired,
  isTrustedDonationOrganization,
} from "./eligibility";
import type { FreshnessStatus } from "./enums";
import type {
  Attribution,
  DonationAppeal,
  Organization,
  TrustAssessment,
} from "./schemas";

/**
 * Single injectable reference instant (ticket 19, EXPAND).
 *
 * One consistent "now" for every time-sensitive rule, instead of each
 * surface inventing its own. Callers pass an instant explicitly in tests;
 * in production the instant defaults to the real current time.
 *
 * This module sits beside the existing helpers in `freshness.ts` and
 * `eligibility.ts`, which keep their current signatures and defaults
 * unchanged. Migration of call sites happens in later tickets; nothing
 * here changes existing behaviour.
 *
 * Freshness basis: the existing thresholds in `freshness.ts` —
 * `FRESHNESS_CURRENT_MAX_AGE_DAYS` (30 days: current) and
 * `FRESHNESS_AGING_MAX_AGE_DAYS` (90 days: aging, then stale). No new
 * threshold is introduced here. A dataset capture instant remains
 * provenance metadata only; it is not a reference instant.
 */
export type ReferenceInstantInput = Date | string;

/**
 * Resolve the reference instant: the injected instant when one is given,
 * otherwise the real current instant.
 */
export function resolveReferenceInstant(instant?: ReferenceInstantInput): Date {
  if (instant === undefined) return new Date();
  return instant instanceof Date ? instant : new Date(instant);
}

export function computeFreshnessAtReferenceInstant(
  reviewedAt: string | null | undefined,
  instant?: ReferenceInstantInput
): FreshnessStatus {
  return computeFreshness(reviewedAt, resolveReferenceInstant(instant));
}

export function isStaleAtReferenceInstant(
  reviewedAt: string | null | undefined,
  instant?: ReferenceInstantInput
): boolean {
  return isStale(reviewedAt, resolveReferenceInstant(instant));
}

export function getAttributionFreshnessAtReferenceInstant(
  attribution: Attribution | { reviewedAt: string | null },
  instant?: ReferenceInstantInput
): FreshnessStatus {
  return getAttributionFreshness(attribution, resolveReferenceInstant(instant));
}

export function isTrustAssessmentExpiredAtReferenceInstant(
  assessment: TrustAssessment,
  instant?: ReferenceInstantInput
): boolean {
  return isTrustAssessmentExpired(assessment, resolveReferenceInstant(instant));
}

export function isTrustedDonationOrganizationAtReferenceInstant(
  organization: Pick<Organization, "id">,
  assessments: readonly TrustAssessment[],
  instant?: ReferenceInstantInput
): boolean {
  return isTrustedDonationOrganization(
    organization,
    assessments,
    resolveReferenceInstant(instant)
  );
}

export function isEligibleDonationDestinationAtReferenceInstant(
  organization: Pick<Organization, "id">,
  assessments: readonly TrustAssessment[],
  appeal: DonationAppeal,
  instant?: ReferenceInstantInput
): boolean {
  return isEligibleDonationDestination(
    organization,
    assessments,
    appeal,
    resolveReferenceInstant(instant)
  );
}
