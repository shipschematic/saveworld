import {
  isTrustAssessmentExpiredAtReferenceInstant,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "../../domain";
import type { TrustAssessment } from "../../domain";

const BADGE_STYLES: Record<string, string> = {
  VERIFIED: "border-teal-800 bg-teal-50 text-teal-900",
  REVIEWED: "border-amber-700 bg-amber-50 text-amber-900",
  UNVERIFIED: "border-slate-500 bg-slate-100 text-slate-800",
};

/**
 * Trust badge. Classification answers only: is this organization
 * legitimate and accountable? It says nothing about crisis relevance.
 * An expired assessment keeps its historical classification visible but
 * is flagged expired — and domain eligibility excludes it from trusted
 * donation destinations.
 */
export default function TrustBadge({
  assessment,
  now,
}: {
  assessment: TrustAssessment | null;
  now?: ReferenceInstantInput;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  if (assessment === null) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide ${BADGE_STYLES.UNVERIFIED}`}
        >
          Trust: UNVERIFIED
        </span>
        <span className="text-xs text-slate-700">
          No trust assessment on record
        </span>
      </span>
    );
  }

  const expired = isTrustAssessmentExpiredAtReferenceInstant(
    assessment,
    referenceInstant
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide ${BADGE_STYLES[assessment.classification] ?? BADGE_STYLES.UNVERIFIED}`}
      >
        Trust: {assessment.classification}
      </span>
      {expired ? (
        <span className="inline-flex items-center rounded-full border border-red-700 bg-red-50 px-2.5 py-0.5 text-xs font-bold tracking-wide text-red-900">
          Assessment expired
        </span>
      ) : null}
    </span>
  );
}
