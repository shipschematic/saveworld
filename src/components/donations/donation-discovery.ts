import {
  APPEAL_TYPES,
  getCurrentTrustAssessment,
  getTrustClassification,
  isEligibleDonationDestination,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "../../domain";
import type {
  AppealType,
  Crisis,
  DomainDataset,
  DonationAppeal,
  Organization,
  TrustAssessment,
  TrustClassification,
} from "../../domain";
import { hasSpecificDestination } from "../external-destination";

/**
 * Donation discovery resolution (ticket 08, spec §§4.4F/4.10).
 *
 * Eligibility is gated first, with the expiry-aware domain helpers —
 * never the expiry-blind organization trust filter. An appeal whose
 * destination cannot be verified (or whose operating organization's
 * trust assessment is UNVERIFIED or expired) is withdrawn from this
 * listing entirely rather than presented as a donation destination.
 * A destination that is only the organization's generic homepage is
 * likewise never presented as a specific donation destination
 * (ticket 24): the call appears only for a specific, official,
 * currently-checked destination.
 * Trust classification stays its own axis, separate from crisis
 * relevance; no ranking is derived from either.
 */
export interface DonationAppealEntry {
  appeal: DonationAppeal;
  organization: Organization;
  crisis: Crisis | null;
  trustAssessment: TrustAssessment | null;
  trustClassification: TrustClassification | null;
}

export interface DonationDiscoveryFilters {
  searchQuery: string;
  /** Crisis id, or "" for all crises. */
  crisisId: string;
  /** Organization id, or "" for all organizations. */
  organizationId: string;
  appealTypes: AppealType[];
  trustClassifications: TrustClassification[];
}

export function createDefaultDonationFilters(): DonationDiscoveryFilters {
  return {
    searchQuery: "",
    crisisId: "",
    organizationId: "",
    appealTypes: [...APPEAL_TYPES],
    trustClassifications: ["VERIFIED", "REVIEWED"],
  };
}

export function getEligibleDonationAppealEntries(
  dataset: DomainDataset,
  now?: ReferenceInstantInput
): DonationAppealEntry[] {
  const referenceInstant = resolveReferenceInstant(now);
  const organizationsById = new Map(
    dataset.organizations.map((organization) => [organization.id, organization])
  );
  const crisesById = new Map(
    dataset.crises.map((crisis) => [crisis.id, crisis])
  );

  const entries: DonationAppealEntry[] = [];
  for (const appeal of dataset.donationAppeals) {
    const organization = organizationsById.get(appeal.organizationId);
    if (organization === undefined) continue;
    if (
      !isEligibleDonationDestination(
        organization,
        dataset.trustAssessments,
        appeal,
        referenceInstant
      )
    ) {
      continue;
    }
    if (
      !hasSpecificDestination(
        appeal.officialDestinationUrl,
        organization.officialWebsiteUrl
      )
    ) {
      continue;
    }
    entries.push({
      appeal,
      organization,
      crisis:
        appeal.crisisId === null
          ? null
          : (crisesById.get(appeal.crisisId) ?? null),
      trustAssessment: getCurrentTrustAssessment(
        organization,
        dataset.trustAssessments
      ),
      trustClassification: getTrustClassification(
        organization,
        dataset.trustAssessments
      ),
    });
  }

  // Neutral alphabetical order by operating organization, then appeal
  // title. Explicitly not a trust, relevance, or recommendation ranking.
  entries.sort((a, b) => {
    const byOrganization = a.organization.name.localeCompare(
      b.organization.name,
      "en-GB"
    );
    if (byOrganization !== 0) return byOrganization;
    return a.appeal.title.localeCompare(b.appeal.title, "en-GB");
  });
  return entries;
}

function matchesSearch(entry: DonationAppealEntry, query: string): boolean {
  const haystack = [
    entry.appeal.title,
    entry.appeal.description,
    entry.appeal.purpose,
    entry.organization.name,
    entry.crisis?.name ?? "",
    entry.crisis?.slug ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

export function applyDonationDiscoveryFilters(
  entries: readonly DonationAppealEntry[],
  filters: DonationDiscoveryFilters
): DonationAppealEntry[] {
  return entries.filter((entry) => {
    if (filters.crisisId !== "" && entry.crisis?.id !== filters.crisisId)
      return false;
    if (
      filters.organizationId !== "" &&
      entry.organization.id !== filters.organizationId
    )
      return false;
    if (!filters.appealTypes.includes(entry.appeal.appealType)) return false;
    if (
      entry.trustClassification === null ||
      !filters.trustClassifications.includes(entry.trustClassification)
    )
      return false;
    if (
      filters.searchQuery.trim() !== "" &&
      !matchesSearch(entry, filters.searchQuery)
    )
      return false;
    return true;
  });
}
