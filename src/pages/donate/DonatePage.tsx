import { useMemo, useState } from "react";
import DonationAppealCard from "../../components/donations/DonationAppealCard";
import {
  applyDonationDiscoveryFilters,
  getEligibleDonationAppealEntries,
} from "../../components/donations/donation-discovery";
import { useDonationDiscoveryState } from "./useDonationDiscoveryState";
import { CautionNote } from "../../components/primitives/Primitives";
import {
  eyebrowClass,
  pageTitleClass,
  sectionTitleClass,
} from "../../components/primitives/typography";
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

const inputClass =
  "mt-2 min-h-11 w-full rounded-md border border-line-strong bg-surface-raised px-3 py-2 text-base text-ink placeholder:text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const checkboxClass =
  "size-5 shrink-0 rounded border-line-strong accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const labelClass =
  "flex min-h-11 items-center gap-2.5 text-sm text-body-strong";
const legendClass = "eyebrow";

interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

function ActiveFilterChips({ filters }: { filters: ActiveFilterChip[] }) {
  if (filters.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Active filters"
      className="mt-4 flex flex-wrap items-center gap-2"
    >
      <span className={eyebrowClass}>Active</span>
      {filters.map((filter) => (
        <button
          key={filter.key}
          type="button"
          onClick={filter.onRemove}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface-raised px-3 py-1.5 text-sm text-body-strong transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span className="sr-only">Remove filter: </span>
          {filter.label}
          <span aria-hidden="true" className="text-muted">
            ×
          </span>
        </button>
      ))}
    </div>
  );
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
  const [filtersOpen, setFiltersOpen] = useState(true);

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

  const appealTypesChanged = !sameValues(
    filters.appealTypes,
    defaults.appealTypes
  );
  const trustChanged = !sameValues(
    filters.trustClassifications,
    defaults.trustClassifications
  );

  const activeFilterChips: ActiveFilterChip[] = [
    ...(filters.searchQuery.trim().length > 0
      ? [
          {
            key: "search",
            label: `Search: ${filters.searchQuery.trim()}`,
            onRemove: () => setSearchQuery(""),
          },
        ]
      : []),
    ...(filters.crisisId !== ""
      ? [
          {
            key: "crisis",
            label: `Crisis: ${
              presentCrises.find((crisis) => crisis.id === filters.crisisId)
                ?.name ?? filters.crisisId
            }`,
            onRemove: () => setCrisisId(""),
          },
        ]
      : []),
    ...(filters.organizationId !== ""
      ? [
          {
            key: "organization",
            label: `Organization: ${
              presentOrganizations.find(
                (organization) => organization.id === filters.organizationId
              )?.name ?? filters.organizationId
            }`,
            onRemove: () => setOrganizationId(""),
          },
        ]
      : []),
    ...(appealTypesChanged
      ? [
          {
            key: "appeal-types",
            label: `Appeal types: ${filters.appealTypes
              .map(appealTypeLabel)
              .join(", ")}`,
            onRemove: () => {
              for (const type of APPEAL_TYPES) {
                if (
                  filters.appealTypes.includes(type) !==
                  defaults.appealTypes.includes(type)
                ) {
                  toggleAppealType(type);
                }
              }
            },
          },
        ]
      : []),
    ...(trustChanged
      ? [
          {
            key: "trust",
            label: `Trust: ${filters.trustClassifications.join(", ")}`,
            onRemove: () => {
              for (const classification of TRUST_CLASSIFICATIONS) {
                if (
                  filters.trustClassifications.includes(classification) !==
                  defaults.trustClassifications.includes(classification)
                ) {
                  toggleTrust(classification);
                }
              }
            },
          },
        ]
      : []),
  ];

  return (
    <div>
      <header className="border-b border-line pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <p className={eyebrowClass}>Donation appeals</p>
            <h1 className={`${pageTitleClass} mt-3`}>Donate</h1>
          </div>
          <p aria-live="polite" className="data-num text-sm text-body-strong">
            {entries.length === 0
              ? "No eligible donation appeals are listed right now."
              : `${visible.length} of ${entries.length} eligible donation appeals shown.`}
          </p>
        </div>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-body">
          Browse donation appeals connected to crises and organizations,
          understand what each appeal intends to fund and who operates it, then
          follow the official donation destination on the operating
          organization&apos;s own site.
        </p>

        {dataset.kind === "sample" ? (
          <CautionNote className="mt-4 max-w-prose">
            {dataset.label}
          </CautionNote>
        ) : null}

        <div className="mt-4 max-w-prose rounded-card border border-line bg-surface-sunken px-4 py-3 text-sm text-body">
          <p className="font-semibold text-ink">
            SAVE THE WORLD does not collect or process donations, never stores
            payment information, and takes no commission.
          </p>
          <p className="mt-1">
            Donations are processed by the organization, never by SAVE THE WORLD
            — on the organization&apos;s own site. No account is needed to
            follow a destination link, and clicking a link never counts as a
            donation here.
          </p>
        </div>

        <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
          Only appeals whose destination has been verified, with a visible
          last-checked date, are listed. Appeals whose destination cannot be
          verified, whose operating organization is UNVERIFIED, or whose trust
          assessment has expired are withdrawn from this listing rather than
          promoted as donation destinations. A destination that is only the
          organization&apos;s generic homepage is never presented as a specific
          donation destination.
        </p>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
          Appeals are listed alphabetically by operating organization — not a
          trust or recommendation ranking, and no organization can purchase a
          favourable position. Trust classification describes the organization
          only and is kept separate from crisis relevance.
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <form
          className="rounded-card border border-line bg-surface-raised lg:sticky lg:top-24"
          onSubmit={(event) => event.preventDefault()}
        >
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="donation-filter-controls"
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-4 text-left lg:hidden"
          >
            <span className={eyebrowClass}>Filters</span>
            <span className="text-sm text-body-strong">
              {filtersOpen ? "Hide" : "Show"}
            </span>
          </button>
          <div
            id="donation-filter-controls"
            className={filtersOpen ? "block" : "hidden lg:block"}
          >
            <div className="space-y-6 p-4 sm:p-5">
              <div>
                <label htmlFor="donation-search" className={legendClass}>
                  Search donation appeals
                </label>
                <input
                  id="donation-search"
                  type="search"
                  value={filters.searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by appeal, purpose, organization, or crisis"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="donation-crisis-filter" className={legendClass}>
                  Crisis
                </label>
                <select
                  id="donation-crisis-filter"
                  value={filters.crisisId}
                  onChange={(event) => setCrisisId(event.target.value)}
                  className={inputClass}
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
                  className={legendClass}
                >
                  Organization
                </label>
                <select
                  id="donation-organization-filter"
                  value={filters.organizationId}
                  onChange={(event) => setOrganizationId(event.target.value)}
                  className={inputClass}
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
                <legend className={legendClass}>Appeal type</legend>
                <div className="mt-2 space-y-0.5">
                  {APPEAL_TYPES.map((type: AppealType) => (
                    <label key={type} className={labelClass}>
                      <input
                        type="checkbox"
                        checked={filters.appealTypes.includes(type)}
                        onChange={() => toggleAppealType(type)}
                        className={checkboxClass}
                      />
                      {appealTypeLabel(type) +
                        facetSuffix(presentAppealTypes.has(type))}
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legendClass}>Trust classification</legend>
                <div className="mt-2 space-y-0.5">
                  {TRUST_CLASSIFICATIONS.map(
                    (classification: TrustClassification) => (
                      <label key={classification} className={labelClass}>
                        <input
                          type="checkbox"
                          checked={filters.trustClassifications.includes(
                            classification
                          )}
                          onChange={() => toggleTrust(classification)}
                          className={checkboxClass}
                        />
                        {classification +
                          facetSuffix(
                            presentTrustClassifications.has(classification)
                          )}
                      </label>
                    )
                  )}
                </div>
                <p className="mt-2 text-meta leading-relaxed text-body">
                  Only VERIFIED or REVIEWED organizations with a current
                  assessment can appear as donation destinations.
                </p>
              </fieldset>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Clear search and filters
                </button>
              ) : null}
            </div>
          </div>
        </form>

        <div>
          <ActiveFilterChips filters={activeFilterChips} />

          {entries.length === 0 ? (
            <div className="mt-6 border-t border-line py-8">
              <p className={eyebrowClass}>Nothing to show</p>
              <h2 className={`${sectionTitleClass} mt-2`}>
                No eligible donation appeals are listed right now
              </h2>
              <p className="mt-3 max-w-prose text-base leading-relaxed text-body">
                Appeals are shown only while their destination is verified,
                their last-checked date is recorded, and their operating
                organization&apos;s trust assessment is current. Appeals that no
                longer meet those conditions are withdrawn rather than promoted,
                as are appeals whose recorded destination is only the
                organization&apos;s generic homepage rather than a specific
                verified donation destination. Missing listings never mean there
                is no need — check again later or browse a crisis or
                organization profile.
                {hasActiveFilters
                  ? " Use “Clear search and filters” above to reset the current search and filters."
                  : ""}
              </p>
            </div>
          ) : visible.length === 0 ? (
            <div className="mt-6 border-t border-line py-8">
              <p className={eyebrowClass}>Nothing to show</p>
              <h2 className={`${sectionTitleClass} mt-2`}>
                No donation appeals match your filters
              </h2>
              <p className="mt-3 max-w-prose text-base leading-relaxed text-body">
                Try a different search, crisis, organization, appeal type, or
                trust classification — or use “Clear search and filters” above
                to see every eligible appeal again.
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
      </div>
    </div>
  );
}
