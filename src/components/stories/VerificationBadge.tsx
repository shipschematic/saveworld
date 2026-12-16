import type { ImpactVerificationStatus } from "../../domain";
import { StatusBadge } from "../primitives/Primitives";
import { verificationTone } from "../primitives/status-styles";
import { IMPACT_VERIFICATION_LABELS } from "./story-labels";

/**
 * Verification badge for an impact record (spec §4.13).
 *
 * The three statuses are visually and textually distinct:
 * `independently-verified` is never used for organization-reported or
 * unverified results — the badge simply renders the record's own
 * status, and organization-reported records add an explicit
 * "not verified by an independent source" note at the call site.
 * Colours come from the unified status-tone map.
 */
export default function VerificationBadge({
  status,
}: {
  status: ImpactVerificationStatus;
}) {
  return (
    <StatusBadge tone={verificationTone(status)}>
      {IMPACT_VERIFICATION_LABELS[status]}
    </StatusBadge>
  );
}
