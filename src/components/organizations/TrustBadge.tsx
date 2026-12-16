import {
  isTrustAssessmentExpired,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "../../domain";
import type { TrustAssessment } from "../../domain";
import { StatusBadge } from "../primitives/Primitives";
import { trustTone } from "../primitives/status-styles";

/**
 * Trust badge. Classification answers only: is this organization
 * legitimate and accountable? It says nothing about crisis relevance.
 * An expired assessment keeps its historical classification visible but
 * is flagged expired — and domain eligibility excludes it from trusted
 * donation destinations. Colours come from the unified status-tone map.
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
        <StatusBadge tone="neutral" size="xs">
          Trust: UNVERIFIED
        </StatusBadge>
        <span className="text-xs text-body">No trust assessment on record</span>
      </span>
    );
  }

  const expired = isTrustAssessmentExpired(assessment, referenceInstant);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <StatusBadge tone={trustTone(assessment.classification)} size="xs">
        Trust: {assessment.classification}
      </StatusBadge>
      {expired ? (
        <StatusBadge tone="expired" size="xs">
          Assessment expired
        </StatusBadge>
      ) : null}
    </span>
  );
}
