/**
 * Single injectable reference instant (tickets 19/22).
 *
 * One consistent "now" for every time-sensitive rule, instead of each
 * surface inventing its own. Callers pass an instant explicitly in
 * tests; in production an omitted instant means the real current time.
 *
 * The domain helpers in `freshness.ts`, `eligibility.ts`, and
 * `filters.ts` accept this input directly and resolve it here, so
 * there is one clock seam for the whole domain. A dataset capture
 * instant remains provenance metadata only; it is never a default
 * reference instant.
 *
 * Freshness basis: the existing thresholds in `freshness.ts` —
 * `FRESHNESS_CURRENT_MAX_AGE_DAYS` (30 days: current) and
 * `FRESHNESS_AGING_MAX_AGE_DAYS` (90 days: aging, then stale).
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
