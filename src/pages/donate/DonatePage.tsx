import { useMemo } from "react";
import DonationAppealCard from "../../components/donations/DonationAppealCard";
import {
  applyDonationDiscoveryFilters,
  getEligibleDonationAppealEntries,
} from "../../components/donations/donation-discovery";
import { useDonationDiscoveryState } from "./useDonationDiscoveryState";
import { appealTypeLabel } from "../../components/organizations/organization-labels";
import {
  APPEAL_TYPES,
  TRUST_CLASSIFICATIONS,
  createDefaultDonationDiscoveryState,
  resolveReferenceInstant,
  sampleDataset,
  type ReferenceInstantInput,
} from "../../domain";
import type {
  AppealType,
  DomainDataset,
  TrustClassification,
} from "../../domain";

/**
 * Donation discovery (ticket 08, spec §§4.4F/4.10).
 *
 * Browsing surface for donation appeals only. Eligibility is gated
 * first with the expiry-aware domain helpers (`isEligibleDonationDestination`
 * via `getEligibleDonationAppealEntries`): active appeals whose external
 * destination is verified with a last-checked date, operated by a
 * VERIFIED/REVIEWED organization with a current trust assessment.
 * Appeals from UNVERIFIED organizations, paused appeals, and appeals
 * with unverifiable or unavailable destinations are withdrawn from this
 * listing rather than promoted. SAVE THE WORLD never collects donations
 * or payment information and requires no account here — each CTA opens
 * the operating organization's own official destination.
 *
 * Freshness/trust reference instant defaults to the current instant
 * (injectable via `now` for tests), so expired trust assessments
 * withdraw appeals in production instead of staying eligible.
 * Trust classification and crisis relevance stay separate axes; listing
 * order is neutral alphabetical by operating organization.
 */

// Full-enum facets (ticket 33, one rule as ticket 31): values absent from
// the eligible listing stay listed and selectable, marked as having none.
function facetSuffix(present: boolean): string {
  return present ? "" : " (no eligible appeals)";
}

function sameValues(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value) => b.includes(value));
}

export default function DonatePage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceNow = useMemo(() => resolveReferenceInstant(now), [now]);
  // URL-backed discovery state (ticket 33): refresh/share/Back-Forward restore this view.
  const {
    state: filters,
    setSearchQuery,
    setCrisisId,
    setOrganizationId,
    toggleAppealType,
    toggleTrust,
    clearFilters,
  } = useDonationDiscoveryState();
  const defaults = useMemo(createDefaultDonationDiscoveryState, []);

  const entries = useMemo(
    () => getEligibleDonationAppealEntries(dataset, referenceNow),
    [dataset, referenceNow]
  );

  const sourcesById = useMemo(
    () => new Map(dataset.sources.map((source) => [source.id, source])),
    [dataset]
  );

  const presentCrises = useMemo(() => {
    const byId = new Map<string, { id: string; name: string }>();
    for (const entry of entries) {
      if (entry.crisis !== null)
        byId.set(entry.crisis.id, {
          id: entry.crisis.id,
          name: entry.crisis.name,
        });
    }
    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "en-GB")
    );
  }, [entries]);

  const presentOrganizations = useMemo(() => {
    const byId = new Map<string, { id: string; name: string }>();
    for (const entry of entries) {
      byId.set(entry.organization.id, {
        id: entry.organization.id,
        name: entry.organization.name,
      });
    }
    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "en-GB")
    );
  }, [entries]);

  const presentAppealTypes = useMemo(() => {
    const present = new Set<AppealType>();
    for (const entry of entries) present.add(entry.appeal.appealType);
    return present;
  }, [entries]);

  const presentTrustClassifications = useMemo(() => {
    const present = new Set<TrustClassification>();
    for (const entry of entries) {
      if (entry.trustClassification !== null) {
        present.add(entry.trustClassification);
      }
    }
    return present;
  }, [entries]);

  const visible = useMemo(
    () => applyDonationDiscoveryFilters(entries, filters),
    [entries, filters]
  );

  const hasActiveFilters =
    filters.searchQuery.trim().length > 0 ||
    filters.crisisId !== "" ||
    filters.organizationId !== "" ||
    !sameValues(filters.appealTypes, defaults.appealTypes) ||
    !sameValues(filters.trustClassifications, defaults.trustClassifications);

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Donate
      </h1>
      <p className="mt-3 max-w-prose text-lg text-slate-700">
        Browse donation appeals connected to crises and organizations,
        understand what each appeal intends to fund and who operates it, then
        follow the official donation destination on the operating
        organization&apos;s own site.
      </p>

      {dataset.kind === "sample" ? (
        <p
          role="note"
          className="mt-4 max-w-prose rounded-md border border-amber-600 bg-amber-50 px-4 py-3 text-base text-amber-950"
        >
          {dataset.label}
        </p>
      ) : null}

      <div className="mt-4 max-w-prose rounded-md border border-teal-800 bg-teal-50 px-4 py-3 text-base text-teal-950">
        <p className="font-semibold">
          SAVE THE WORLD does not collect or process donations, never stores
          payment information, and takes no commission.
        </p>
        <p className="mt-1">
          Donations are processed by the organization, never by SAVE THE WORLD —
          on the organization&apos;s own site. No account is needed to follow a
          destination link, and clicking a link never counts as a donation here.
        </p>
      </div>

      <p className="mt-4 max-w-prose text-base text-slate-700">
        Only appeals whose destination has been verified, with a visible
        last-checked date, are listed. Appeals whose destination cannot be
        verified, whose operating organization is UNVERIFIED, or whose trust
        assessment has expired are withdrawn from this listing rather than
        promoted as donation destinations. A destination that is only the
        organization&apos;s generic homepage is never presented as a specific
        donation destination.
      </p>
      <p className="mt-2 max-w-prose text-base text-slate-700">
        Appeals are listed alphabetically by operating organization — not a
        trust or recommendation ranking, and no organization can purchase a
        favourable position. Trust classification describes the organization
        only and is kept separate from crisis relevance.
      </p>

      <form
        className="mt-6 max-w-prose space-y-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <div>
          <label
            htmlFor="donation-search"
            className="block text-base font-semibold text-slate-900"
          >
            Search donation appeals
          </label>
          <input
            id="donation-search"
            type="search"
            value={filters.searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by appeal, purpose, organization, or crisis"
            className="mt-1 min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          />
        </div>

        <div>
          <label
            htmlFor="donation-crisis-filter"
            className="block text-base font-semibold text-slate-900"
          >
            Crisis
          </label>
          <select
            id="donation-crisis-filter"
            value={filters.crisisId}
            onChange={(event) => setCrisisId(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <option value="">All crises</option>
            {presentCrises.map((crisis) => (
              <option key={crisis.id} value={crisis.id}>
                {crisis.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="donation-organization-filter"
            className="block text-base font-semibold text-slate-900"
          >
            Organization
          </label>
          <select
            id="donation-organization-filter"
            value={filters.organizationId}
            onChange={(event) => setOrganizationId(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <option value="">All organizations</option>
            {presentOrganizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="text-base font-semibold text-slate-900">
            Appeal type
          </legend>
          <div className="mt-1 space-y-1">
            {APPEAL_TYPES.map((type: AppealType) => (
              <label
                key={type}
                className="flex min-h-11 items-center gap-2 text-base text-slate-800"
              >
                <input
                  type="checkbox"
                  checked={filters.appealTypes.includes(type)}
                  onChange={() => toggleAppealType(type)}
                  className="h-5 w-5 accent-teal-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                />
                {appealTypeLabel(type) +
                  facetSuffix(presentAppealTypes.has(type))}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-base font-semibold text-slate-900">
            Trust classification
          </legend>
          <div className="mt-1 space-y-1">
            {TRUST_CLASSIFICATIONS.map(
              (classification: TrustClassification) => (
                <label
                  key={classification}
                  className="flex min-h-11 items-center gap-2 text-base text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.trustClassifications.includes(
                      classification
                    )}
                    onChange={() => toggleTrust(classification)}
                    className="h-5 w-5 accent-teal-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                  />
                  {classification +
                    facetSuffix(
                      presentTrustClassifications.has(classification)
                    )}
                </label>
              )
            )}
          </div>
          <p className="mt-1 text-sm text-slate-700">
            Only VERIFIED or REVIEWED organizations with a current assessment
            can appear as donation destinations.
          </p>
        </fieldset>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-4 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Clear search and filters
          </button>
        ) : null}
      </form>

      <p aria-live="polite" className="mt-6 text-base text-slate-700">
        {entries.length === 0
          ? "No eligible donation appeals are listed right now."
          : `${visible.length} of ${entries.length} eligible donation appeals shown.`}
      </p>

      {entries.length === 0 ? (
        <div className="mt-4 max-w-prose rounded-md border border-slate-300 bg-white px-4 py-3">
          <h2 className="text-lg font-bold text-slate-900">
            No eligible donation appeals are listed right now
          </h2>
          <p className="mt-1 text-base text-slate-700">
            Appeals are shown only while their destination is verified, their
            last-checked date is recorded, and their operating
            organization&apos;s trust assessment is current. Appeals that no
            longer meet those conditions are withdrawn rather than promoted, as
            are appeals whose recorded destination is only the
            organization&apos;s generic homepage rather than a specific verified
            donation destination. Missing listings never mean there is no need —
            check again later or browse a crisis or organization profile.
            {hasActiveFilters
              ? " Use “Clear search and filters” above to reset the current search and filters."
              : ""}
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 max-w-prose rounded-md border border-slate-300 bg-white px-4 py-3">
          <h2 className="text-lg font-bold text-slate-900">
            No donation appeals match your filters
          </h2>
          <p className="mt-1 text-base text-slate-700">
            Try a different search, crisis, organization, appeal type, or trust
            classification — or use “Clear search and filters” above to see
            every eligible appeal again.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {visible.map((entry) => (
            <li key={entry.appeal.id}>
              <DonationAppealCard
                entry={entry}
                sourcesById={sourcesById}
                now={referenceNow}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
