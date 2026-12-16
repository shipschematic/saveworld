import type { Attribution } from "./schemas";
import type { FreshnessStatus } from "./enums";
import {
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "./reference-instant";

/** Review-age thresholds (days). Freshness is derived, never stored. */
export const FRESHNESS_CURRENT_MAX_AGE_DAYS = 30;
export const FRESHNESS_AGING_MAX_AGE_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Classify freshness from the last-reviewed date.
 * Missing/invalid dates are `unknown` — never silently current (spec §4.7).
 * A future-dated review (clock skew) classifies as `current`.
 */
export function computeFreshness(
  reviewedAt: string | null | undefined,
  now?: ReferenceInstantInput
): FreshnessStatus {
  if (reviewedAt === null || reviewedAt === undefined) return "unknown";
  const reviewedMs = Date.parse(reviewedAt);
  const nowMs = resolveReferenceInstant(now).getTime();
  if (Number.isNaN(reviewedMs) || Number.isNaN(nowMs)) return "unknown";
  const ageDays = Math.floor((nowMs - reviewedMs) / DAY_MS);
  if (ageDays <= FRESHNESS_CURRENT_MAX_AGE_DAYS) return "current";
  if (ageDays <= FRESHNESS_AGING_MAX_AGE_DAYS) return "aging";
  return "stale";
}

export function isStale(
  reviewedAt: string | null | undefined,
  now?: ReferenceInstantInput
): boolean {
  return computeFreshness(reviewedAt, now) === "stale";
}

export function getAttributionFreshness(
  attribution: Attribution | { reviewedAt: string | null },
  now?: ReferenceInstantInput
): FreshnessStatus {
  return computeFreshness(attribution.reviewedAt, now);
}
