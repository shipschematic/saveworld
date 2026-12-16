import type { ImpactVerificationStatus } from "../../domain";
import { IMPACT_VERIFICATION_LABELS } from "./story-labels";

/**
 * Verification badge for an impact record (spec §4.13).
 *
 * The three statuses are visually and textually distinct:
 * `independently-verified` is never used for organization-reported or
 * unverified results — the badge simply renders the record's own
 * status, and organization-reported records add an explicit
 * "not verified by an independent source" note at the call site.
 */
const BADGE_STYLES: Record<ImpactVerificationStatus, string> = {
  "independently-verified": "border-teal-800 bg-teal-50 text-teal-900",
  "organization-reported": "border-amber-700 bg-amber-50 text-amber-900",
  unverified: "border-slate-500 bg-slate-100 text-slate-800",
};

export default function VerificationBadge({
  status,
}: {
  status: ImpactVerificationStatus;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${BADGE_STYLES[status]}`}
    >
      {IMPACT_VERIFICATION_LABELS[status]}
    </span>
  );
}
