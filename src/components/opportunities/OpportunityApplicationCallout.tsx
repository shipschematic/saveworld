import type { Opportunity, Organization } from "../../domain";
import { formatDate } from "../organizations/organization-labels";
import type { OpportunityAccess } from "./opportunity-access";
import { freshnessLabel } from "./opportunity-labels";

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
      <div className="mt-4 rounded-md border border-emerald-300 bg-emerald-50 p-4">
        <p>
          <a
            href={opportunity.applicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-md bg-emerald-800 px-4 font-medium text-on-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            Apply through {organization.name} (external)
          </a>
        </p>
        <p className="mt-2 text-sm text-emerald-950">
          Applications are handled by the organization, never here.{" "}
          {organization.name} screens applications and provides any training and
          supervision. {lastCheckedLine}
        </p>
        {access.freshness === "stale" || access.freshness === "unknown" ? (
          <p className="mt-2 text-sm font-medium text-red-800">
            This listing may be out of date. Check current availability with{" "}
            {organization.name} before travelling or applying.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-md border border-line-strong bg-neutral-bg p-4">
      <p className="font-medium text-ink-soft">
        Applications are not currently open through this listing:
      </p>
      <ul className="mt-1 list-disc pl-5 text-sm text-body-strong">
        {access.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-body">
        {lastCheckedLine}. Availability can change; check again later or contact
        the organization through its official profile.
      </p>
    </div>
  );
}
