import {
  computeFreshness,
  getCurrentTrustAssessment,
  getTrustClassification,
  isTrustAssessmentExpired,
  isTrustedDonationOrganization,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "../../domain";
import type {
  FreshnessStatus,
  Opportunity,
  Organization,
  ParticipationMode,
  OpportunityStatus,
  OpportunityType,
  TrustAssessment,
  TrustClassification,
} from "../../domain";
import { hasSpecificDestination } from "../external-destination";

/**
 * Actionability gate for Contribution Exchange opportunities.
 *
 * An application CTA may be shown only when every check passes:
 * opportunity is open (not closed/withdrawn, closing date not passed
 * and recorded — a listing with no closing date is never shown as
 * currently open, ticket 24),
 * its verification is not unverified, the responsible organization is
 * published and currently trusted (VERIFIED/REVIEWED, expiry-aware),
 * and a specific official application destination with a last-checked
 * date is recorded. A destination that is only the organization's
 * generic homepage is not a specific application destination.
 * Anything else is displayed flagged, without a CTA — never
 * as a trusted application route. Applications always stay with the
 * organization; this platform collects none.
 */
export interface OpportunityAccess {
  actionable: boolean;
  /** Human-readable reasons the opportunity is not actionable. */
  reasons: string[];
  trustClassification: TrustClassification | null;
  trustExpired: boolean;
  freshness: FreshnessStatus;
  closingPassed: boolean;
}

export function assessOpportunityAccess({
  opportunity,
  organization,
  assessments,
  now,
}: {
  opportunity: Pick<
    Opportunity,
    | "status"
    | "verificationStatus"
    | "applicationUrl"
    | "lastCheckedAt"
    | "closingAt"
  >;
  organization: Organization | undefined;
  assessments: readonly TrustAssessment[];
  now?: ReferenceInstantInput;
}): OpportunityAccess {
  const referenceInstant = resolveReferenceInstant(now);
  const reasons: string[] = [];
  const freshness = computeFreshness(
    opportunity.lastCheckedAt,
    referenceInstant
  );
  const closingPassed =
    opportunity.closingAt !== null &&
    Date.parse(opportunity.closingAt) < referenceInstant.getTime();

  let trustClassification: TrustClassification | null = null;
  let trustExpired = false;

  if (organization === undefined) {
    reasons.push("Responsible organization not found in this dataset.");
  } else {
    trustClassification = getTrustClassification(organization, assessments);
    const current = getCurrentTrustAssessment(organization, assessments);
    trustExpired =
      current !== null && isTrustAssessmentExpired(current, referenceInstant);
    if (organization.publicationStatus !== "published") {
      reasons.push(
        "Responsible organization is not published in this dataset."
      );
    }
    if (
      !isTrustedDonationOrganization(
        organization,
        assessments,
        referenceInstant
      )
    ) {
      if (trustExpired) {
        reasons.push(
          `Organization trust assessment expired${
            current?.reviewExpiresAt
              ? ` on ${current.reviewExpiresAt.slice(0, 10)}`
              : ""
          } — not currently a trusted organization.`
        );
      } else if (trustClassification === null) {
        reasons.push(
          "Organization has no trust assessment on record — not presented as a trusted organization."
        );
      } else {
        reasons.push(
          `Organization trust classification is ${trustClassification} — not a trusted organization.`
        );
      }
    }
  }

  if (opportunity.status !== "open") {
    reasons.push(
      opportunity.status === "closed"
        ? "This opportunity is closed."
        : "This opportunity has been withdrawn."
    );
  }
  if (closingPassed) {
    reasons.push("The closing date for this opportunity has passed.");
  }
  if (opportunity.status === "open" && opportunity.closingAt === null) {
    reasons.push(
      "No closing date is recorded, so this listing cannot be shown as currently open."
    );
  }
  if (opportunity.verificationStatus === "unverified") {
    reasons.push("This opportunity is unverified.");
  }
  if (!opportunity.applicationUrl) {
    reasons.push("No official application destination is recorded.");
  } else if (
    organization !== undefined &&
    !hasSpecificDestination(
      opportunity.applicationUrl,
      organization.officialWebsiteUrl
    )
  ) {
    reasons.push(
      "The recorded application destination is the organization's generic homepage, not a specific application destination."
    );
  }
  if (!opportunity.lastCheckedAt) {
    reasons.push(
      "The application destination has no last-checked date recorded."
    );
  }

  return {
    actionable: reasons.length === 0,
    reasons,
    trustClassification,
    trustExpired,
    freshness,
    closingPassed,
  };
}

/**
 * Directory filters. An empty `statuses` list means no status
 * restriction; the directory page defaults to `["open"]`. (The domain
 * `applyOpportunityFilters` helper always excludes non-open records,
 * so it cannot drive a status filter that surfaces closed/withdrawn
 * opportunities flagged without a CTA.)
 */
export interface OpportunityDirectoryFilters {
  opportunityTypes: OpportunityType[];
  participationModes: ParticipationMode[];
  statuses: OpportunityStatus[];
  crisisId: string | null;
  organizationId: string | null;
  skills: string[];
  searchQuery: string;
  locationQuery: string;
}

export function createDefaultOpportunityDirectoryFilters(): OpportunityDirectoryFilters {
  return {
    opportunityTypes: [],
    participationModes: [],
    statuses: ["open"],
    crisisId: null,
    organizationId: null,
    skills: [],
    searchQuery: "",
    locationQuery: "",
  };
}

function includesText(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

export function filterOpportunities(
  opportunities: readonly Opportunity[],
  filters: OpportunityDirectoryFilters,
  context: {
    organizationNameById: ReadonlyMap<string, string>;
    crisisById: ReadonlyMap<
      string,
      {
        name: string;
        countries: readonly { name: string }[];
        locationLabel?: string | null;
      }
    >;
  }
): Opportunity[] {
  const search = filters.searchQuery.trim();
  const location = filters.locationQuery.trim();
  const skills = filters.skills.map((s) => s.trim()).filter(Boolean);
  return opportunities.filter((opp) => {
    if (filters.statuses.length > 0 && !filters.statuses.includes(opp.status)) {
      return false;
    }
    if (
      filters.opportunityTypes.length > 0 &&
      !filters.opportunityTypes.includes(opp.opportunityType)
    ) {
      return false;
    }
    if (
      filters.participationModes.length > 0 &&
      !filters.participationModes.includes(opp.participationMode)
    ) {
      return false;
    }
    if (filters.crisisId !== null && opp.crisisId !== filters.crisisId) {
      return false;
    }
    if (
      filters.organizationId !== null &&
      opp.organizationId !== filters.organizationId
    ) {
      return false;
    }
    if (
      skills.length > 0 &&
      !skills.every((skill) => opp.skills.some((s) => includesText(s, skill)))
    ) {
      return false;
    }
    const crisis = opp.crisisId
      ? context.crisisById.get(opp.crisisId)
      : undefined;
    const orgName = context.organizationNameById.get(opp.organizationId) ?? "";
    if (location) {
      const locationHaystack = [
        opp.locationLabel ?? "",
        opp.participationMode,
        crisis?.name ?? "",
        crisis?.locationLabel ?? "",
        ...(crisis?.countries.map((c) => c.name) ?? []),
      ].join(" ");
      if (!includesText(locationHaystack, location)) return false;
    }
    if (search) {
      const searchHaystack = [
        opp.title,
        opp.description,
        opp.skills.join(" "),
        opp.locationLabel ?? "",
        opp.opportunityType,
        opp.participationMode,
        orgName,
        crisis?.name ?? "",
      ].join(" ");
      if (!includesText(searchHaystack, search)) return false;
    }
    return true;
  });
}

/**
 * Safety/supervision and supplies-handling notes stated on the
 * opportunity itself — never encouragement to self-deploy.
 */
export function opportunitySafetyNotes(
  opportunity: Pick<
    Opportunity,
    "opportunityType" | "participationMode" | "safetyAndTrainingRequirements"
  >,
  organizationName: string | undefined
): string[] {
  const notes: string[] = [];
  if (opportunity.opportunityType === "supplies-and-resources") {
    notes.push(
      `Supplies: provide only the items requested through ${organizationName ?? "the coordinating organization"}'s official route. Do not send unsolicited shipments.`
    );
  }
  if (opportunity.participationMode !== "remote") {
    notes.push(
      "In-person participation requires screening, training and supervision arranged by the responsible organization. Do not travel unsolicited or present yourself as a responder without that arrangement."
    );
  }
  return notes;
}
