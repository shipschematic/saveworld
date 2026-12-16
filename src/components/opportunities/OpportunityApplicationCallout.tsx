import type { Opportunity, Organization } from "../../domain";
import { formatDate } from "../organizations/organization-labels";
import type { OpportunityAccess } from "./opportunity-access";
import { freshnessLabel } from "./opportunity-labels";
import { primaryButtonClass, staleTextClass } from "../primitives/typography";

interface Props {
  opportunity: Opportunity;
  organization: Organization | undefined;
  access: OpportunityAccess;
}

/**
 * The only application route on an opportunity page: the official
 * organization destination, shown only when the opportunity is open and
 * the organization is currently trusted (see opportunity-access).
 */
export default function OpportunityApplicationCallout({
  opportunity,
  organization,
  access,
}: Props) {
  const lastCheckedLine = (
    <>
      Last checked: {formatDate(opportunity.lastCheckedAt)} · Freshness:{" "}
      {freshnessLabel(access.freshness)}
    </>
  );

  if (access.actionable && opportunity.applicationUrl && organization) {
    return (
      <div className="mt-6 rounded-card border border-verified-border bg-verified-bg p-5">
        <a
          href={opportunity.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={primaryButtonClass}
        >
          Apply through {organization.name} (external)
        </a>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-body-strong">
          Applications are handled by the organization, never here.{" "}
          {organization.name} screens applications and provides any training and
          supervision. {lastCheckedLine}
        </p>
        {access.freshness === "stale" || access.freshness === "unknown" ? (
          <p className={staleTextClass}>
            This listing may be out of date. Check current availability with{" "}
            {organization.name} before travelling or applying.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-card border border-line bg-surface-sunken p-5">
      <p className="text-sm font-medium tracking-wide text-ink-soft">
        Applications are not currently open through this listing:
      </p>
      <ul className="mt-3 space-y-2 border-l-2 border-attention-border pl-4 text-sm leading-relaxed text-body-strong">
        {access.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <p className="mt-4 max-w-prose text-sm leading-relaxed text-muted">
        {lastCheckedLine}. Availability can change; check again later or contact
        the organization through its official profile.
      </p>
    </div>
  );
}
