import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import TrustBadge from "../../components/organizations/TrustBadge";
import { CautionNote } from "../../components/primitives/Primitives";
import {
  eyebrowClass,
  inlineLinkClass,
  pageTitleClass,
  sectionTitleClass,
  subsectionTitleClass,
} from "../../components/primitives/typography";
import {
  needCategoryLabel,
  organizationMonogram,
  organizationTypeLabel,
  regionLabel,
} from "../../components/organizations/organization-labels";
import {
  applyOrganizationFilters,
  getCurrentTrustAssessment,
  resolveReferenceInstant,
  sampleDataset,
  type ReferenceInstantInput,
} from "../../domain";
import { useOrganizationDiscoveryState } from "./useOrganizationDiscoveryState";
import type {
  DomainDataset,
  NeedCategory,
  Organization,
  OrganizationType,
  RegionId,
  TrustClassification,
} from "../../domain";
import {
  NEED_CATEGORIES,
  ORGANIZATION_TYPES,
  REGION_IDS,
  TRUST_CLASSIFICATIONS,
} from "../../domain";

/** Full-enum facets (ticket 33, one rule as ticket 31): values absent from
 * the dataset stay listed and selectable, marked as having no records. */
function facetSuffix(present: boolean): string {
  return present ? "" : " (no records in dataset)";
}

function matchesSearch(org: Organization, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return true;
  const haystack = `${org.name} ${org.description} ${org.slug}`.toLowerCase();
  return haystack.includes(q);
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

export default function OrganizationsDirectoryPage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  // URL-backed discovery state (ticket 33): refresh/share/Back-Forward restore this view.
  const {
    state,
    setSearchQuery,
    toggleTrust,
    toggleType,
    toggleFocus,
    toggleRegion,
    clearFilters,
  } = useOrganizationDiscoveryState();
  const filters = state.filters;
  const searchQuery = state.searchQuery;
  const [filtersOpen, setFiltersOpen] = useState(true);

  const published = useMemo(
    () =>
      dataset.organizations.filter((o) => o.publicationStatus === "published"),
    [dataset]
  );

  const presentFocusAreas = useMemo(() => {
    const present = new Set<NeedCategory>();
    for (const org of published) for (const f of org.focusAreas) present.add(f);
    return present;
  }, [published]);

  const presentRegions = useMemo(() => {
    const present = new Set<RegionId>();
    for (const org of published)
      for (const r of org.geographicOperations) present.add(r);
    return present;
  }, [published]);

  const presentTypes = useMemo(() => {
    const present = new Set<OrganizationType>();
    for (const org of published) present.add(org.organizationType);
    return present;
  }, [published]);

  const presentTrust = useMemo(() => {
    const present = new Set<TrustClassification>();
    for (const org of published) {
      const current = getCurrentTrustAssessment(org, dataset.trustAssessments);
      if (current !== null) present.add(current.classification);
    }
    return present;
  }, [published, dataset.trustAssessments]);

  const visible = useMemo(() => {
    const filtered = applyOrganizationFilters(
      published,
      filters,
      dataset.trustAssessments,
      referenceInstant
    ).filter((org) => matchesSearch(org, searchQuery));
    // Neutral alphabetical order only. Alphabetical order is not a trust
    // or recommendation ranking, and no organization can purchase a
    // favourable position.
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }, [
    published,
    filters,
    dataset.trustAssessments,
    searchQuery,
    referenceInstant,
  ]);

  const relationshipCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const rel of dataset.organizationCrisisRelationships) {
      counts.set(rel.organizationId, (counts.get(rel.organizationId) ?? 0) + 1);
    }
    return counts;
  }, [dataset.organizationCrisisRelationships]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    filters.trustClassifications.length > 0 ||
    filters.organizationTypes.length > 0 ||
    filters.focusAreas.length > 0 ||
    filters.regionIds.length > 0;

  const activeFilterChips: ActiveFilterChip[] = [
    ...(searchQuery.trim().length > 0
      ? [
          {
            key: "search",
            label: `Search: ${searchQuery.trim()}`,
            onRemove: () => setSearchQuery(""),
          },
        ]
      : []),
    ...filters.trustClassifications.map((c) => ({
      key: `trust-${c}`,
      label: c,
      onRemove: () => toggleTrust(c),
    })),
    ...filters.organizationTypes.map((t) => ({
      key: `type-${t}`,
      label: organizationTypeLabel(t),
      onRemove: () => toggleType(t),
    })),
    ...filters.focusAreas.map((f) => ({
      key: `focus-${f}`,
      label: needCategoryLabel(f),
      onRemove: () => toggleFocus(f),
    })),
    ...filters.regionIds.map((r) => ({
      key: `region-${r}`,
      label: regionLabel(r),
      onRemove: () => toggleRegion(r),
    })),
  ];

  return (
    <div>
      <header className="border-b border-line pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <p className={eyebrowClass}>Organizations</p>
            <h1 className={`${pageTitleClass} mt-3`}>Organizations</h1>
          </div>
          <p aria-live="polite" className="data-num text-sm text-body-strong">
            {visible.length}{" "}
            {visible.length === 1 ? "organization" : "organizations"} shown,
            listed alphabetically
          </p>
        </div>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-body">
          Search and filter humanitarian organizations. Local and international
          organizations are eligible for the same discovery process —
          organization type is descriptive information, not a ranking.
        </p>
        <p className="mt-3 max-w-[72ch] text-sm leading-relaxed text-body">
          Trust classification (is this organization legitimate and
          accountable?) is a separate concept from crisis relevance (is it
          positioned for this crisis or need?). Organizations are listed in
          alphabetical order. Alphabetical order is not a trust or
          recommendation ranking, and no organization can purchase a trust
          classification or favourable ranking.
        </p>
        {dataset.kind === "sample" ? (
          <CautionNote className="mt-4 max-w-prose">
            {dataset.label}
          </CautionNote>
        ) : null}
      </header>

      <form
        className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Organization search and filters"
      >
        <div className="lg:sticky lg:top-24">
          <div className="rounded-card border border-line bg-surface-raised">
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="organization-filter-controls"
              onClick={() => setFiltersOpen((open) => !open)}
              className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-4 text-left lg:hidden"
            >
              <span className={eyebrowClass}>Filters</span>
              <span className="text-sm text-body-strong">
                {filtersOpen ? "Hide" : "Show"}
              </span>
            </button>
            <div
              id="organization-filter-controls"
              className={filtersOpen ? "block" : "hidden lg:block"}
            >
              <div className="space-y-6 p-4 sm:p-5">
                <div>
                  <label htmlFor="org-search" className={legendClass}>
                    Search organizations by name
                  </label>
                  <input
                    id="org-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Organization name"
                    className={inputClass}
                  />
                </div>

                <fieldset>
                  <legend className={legendClass}>Trust classification</legend>
                  <div className="mt-2 space-y-0.5">
                    {TRUST_CLASSIFICATIONS.map((c: TrustClassification) => (
                      <label key={c} className={labelClass}>
                        <input
                          type="checkbox"
                          checked={filters.trustClassifications.includes(c)}
                          onChange={() => toggleTrust(c)}
                          className={checkboxClass}
                        />
                        {c + facetSuffix(presentTrust.has(c))}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className={legendClass}>Organization type</legend>
                  <div className="mt-2 space-y-0.5">
                    {ORGANIZATION_TYPES.map((t) => (
                      <label key={t} className={labelClass}>
                        <input
                          type="checkbox"
                          checked={filters.organizationTypes.includes(t)}
                          onChange={() => toggleType(t)}
                          className={checkboxClass}
                        />
                        {organizationTypeLabel(t) +
                          facetSuffix(presentTypes.has(t))}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className={legendClass}>Focus area</legend>
                  <div className="mt-2 space-y-0.5">
                    {NEED_CATEGORIES.map((f) => (
                      <label key={f} className={labelClass}>
                        <input
                          type="checkbox"
                          checked={filters.focusAreas.includes(f)}
                          onChange={() => toggleFocus(f)}
                          className={checkboxClass}
                        />
                        {needCategoryLabel(f) +
                          facetSuffix(presentFocusAreas.has(f))}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className={legendClass}>Geography</legend>
                  <div className="mt-2 space-y-0.5">
                    {REGION_IDS.map((r) => (
                      <label key={r} className={labelClass}>
                        <input
                          type="checkbox"
                          checked={filters.regionIds.includes(r)}
                          onChange={() => toggleRegion(r)}
                          className={checkboxClass}
                        />
                        {regionLabel(r) + facetSuffix(presentRegions.has(r))}
                      </label>
                    ))}
                  </div>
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
          </div>
        </div>

        <div>
          <ActiveFilterChips filters={activeFilterChips} />
          {visible.length === 0 ? (
            <section
              aria-labelledby="no-organizations-title"
              className="mt-6 border-t border-line py-8"
            >
              <p className={eyebrowClass}>Nothing to show</p>
              <h2
                id="no-organizations-title"
                className={`${sectionTitleClass} mt-2`}
              >
                {published.length === 0
                  ? "No organizations in this dataset"
                  : "No organizations match your search and filters"}
              </h2>
              <p className="mt-3 max-w-prose text-base text-body">
                {published.length === 0
                  ? "This dataset contains no published organizations. That is a limitation of this dataset — it does not mean no organization is active."
                  : "No organizations match the current search and filters. This does not mean no organization is active — try different terms or use “Clear search and filters” in the filter controls above."}
              </p>
            </section>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((org) => {
                const assessment = getCurrentTrustAssessment(
                  org,
                  dataset.trustAssessments
                );
                const relCount = relationshipCounts.get(org.id) ?? 0;
                return (
                  <li
                    key={org.id}
                    className="rounded-card border border-line bg-surface-raised p-5 transition-colors hover:border-line-strong"
                  >
                    <div className="flex items-start gap-4">
                      <span
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-surface-sunken text-base font-semibold text-ink-soft"
                      >
                        {organizationMonogram(org.name)}
                      </span>
                      <div className="min-w-0">
                        <h2 className={subsectionTitleClass}>
                          <Link
                            to={`/organizations/${org.slug}`}
                            className={`${inlineLinkClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
                          >
                            {org.name}
                          </Link>
                        </h2>
                        <p className="data-num mt-1 text-meta uppercase tracking-wide text-muted">
                          {organizationTypeLabel(org.organizationType)}
                          {" · "}
                          {org.geographicOperations.map(regionLabel).join(", ")}
                        </p>
                        <div className="mt-2">
                          <TrustBadge
                            assessment={assessment}
                            now={referenceInstant}
                          />
                        </div>
                        <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                          {org.description}
                        </p>
                        <p className="mt-2 text-sm text-body">
                          <span className="font-medium text-muted">
                            Focus:{" "}
                          </span>
                          {org.focusAreas.map(needCategoryLabel).join(", ")}
                        </p>
                        {relCount > 0 ? (
                          <p className="mt-1 text-meta text-body">
                            {relCount} documented crisis{" "}
                            {relCount === 1 ? "relationship" : "relationships"}{" "}
                            (crisis relevance, separate from trust)
                          </p>
                        ) : (
                          <p className="mt-1 text-meta text-body">
                            No documented crisis relationship in this dataset
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </form>
    </div>
  );
}
