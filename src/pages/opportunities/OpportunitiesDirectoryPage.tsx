import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  PARTICIPATION_MODES,
  sampleDataset,
} from "../../domain";
import { useOpportunityDiscoveryState } from "./useOpportunityDiscoveryState";
import type { DomainDataset, ReferenceInstantInput } from "../../domain";
import {
  getCurrentTrustAssessment,
  resolveReferenceInstant,
} from "../../domain";
import TrustBadge from "../../components/organizations/TrustBadge";
import OpportunityApplicationCallout from "../../components/opportunities/OpportunityApplicationCallout";
import {
  assessOpportunityAccess,
  filterOpportunities,
  opportunitySafetyNotes,
} from "../../components/opportunities/opportunity-access";
import type { OpportunityDirectoryFilters } from "../../components/opportunities/opportunity-access";
import {
  opportunityStatusLabel,
  opportunityTypeLabel,
  participationModeLabel,
} from "../../components/opportunities/opportunity-labels";
import {
  CautionNote,
  StatusBadge,
} from "../../components/primitives/Primitives";
import type { StatusTone } from "../../components/primitives/status-styles";
import {
  eyebrowClass,
  inlineLinkClass,
  pageTitleClass,
  sectionTitleClass,
  subsectionTitleClass,
} from "../../components/primitives/typography";

interface Props {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}

function sameValues(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

// Full-enum facets (ticket 33, one rule as ticket 31): values absent from
// the dataset stay listed and selectable, marked as having no records.
function facetSuffix(present: boolean): string {
  return present ? "" : " (no records in dataset)";
}

function opportunityStatusTone(status: string): StatusTone {
  switch (status) {
    case "open":
      return "verified";
    case "closed":
      return "neutral";
    default:
      return "expired";
  }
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

export default function OpportunitiesDirectoryPage({
  dataset = sampleDataset,
  now,
}: Props) {
  const referenceInstant = resolveReferenceInstant(now);
  // URL-backed discovery state (ticket 33): refresh/share/Back-Forward restore this view.
  const {
    state: discovery,
    setSearchQuery,
    setSkillQuery,
    setLocationQuery,
    toggleType,
    toggleMode,
    toggleStatus,
    setCrisisId,
    setOrganizationId,
    clearFilters,
  } = useOpportunityDiscoveryState();
  const filters = discovery;
  const searchQuery = discovery.searchQuery;
  const skillQuery = discovery.skillQuery;
  const locationQuery = discovery.locationQuery;
  const [filtersOpen, setFiltersOpen] = useState(true);

  const organizationsById = useMemo(
    () => new Map(dataset.organizations.map((org) => [org.id, org])),
    [dataset]
  );
  const crisesById = useMemo(
    () => new Map(dataset.crises.map((crisis) => [crisis.id, crisis])),
    [dataset]
  );

  const filterContext = useMemo(
    () => ({
      organizationNameById: new Map(
        dataset.organizations.map((org) => [org.id, org.name])
      ),
      crisisById: new Map(
        dataset.crises.map((crisis) => [
          crisis.id,
          {
            name: crisis.name,
            countries: crisis.countries,
            locationLabel: crisis.location?.label ?? null,
          },
        ])
      ),
    }),
    [dataset]
  );

  const effectiveFilters = useMemo<OpportunityDirectoryFilters>(
    () => ({
      opportunityTypes: discovery.opportunityTypes,
      participationModes: discovery.participationModes,
      statuses: discovery.statuses,
      crisisId: discovery.crisisId,
      organizationId: discovery.organizationId,
      searchQuery: discovery.searchQuery.trim(),
      locationQuery: discovery.locationQuery.trim(),
      skills: discovery.skillQuery.trim()
        ? discovery.skillQuery
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean)
        : [],
    }),
    [discovery]
  );

  const presentTypes = useMemo(
    () => new Set(dataset.opportunities.map((opp) => opp.opportunityType)),
    [dataset]
  );
  const presentModes = useMemo(
    () => new Set(dataset.opportunities.map((opp) => opp.participationMode)),
    [dataset]
  );
  const presentStatuses = useMemo(
    () => new Set(dataset.opportunities.map((opp) => opp.status)),
    [dataset]
  );

  const visible = useMemo(() => {
    const filtered = filterOpportunities(
      dataset.opportunities,
      effectiveFilters,
      filterContext
    );
    // Alphabetical by title: a stable order that never implies ranking.
    return [...filtered].sort((a, b) =>
      a.title.localeCompare(b.title, "en-GB")
    );
  }, [dataset, effectiveFilters, filterContext]);

  // Type and mode facets list every domain value, so a facet with no
  // current matches is still discoverable and selectable.
  const crisisOptions = useMemo(() => {
    const ids = new Set(
      dataset.opportunities
        .map((opp) => opp.crisisId)
        .filter((id): id is string => id !== null)
    );
    return [...ids]
      .map((id) => crisesById.get(id))
      .filter((crisis) => crisis !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }, [dataset, crisesById]);
  const organizationOptions = useMemo(() => {
    const ids = new Set(dataset.opportunities.map((opp) => opp.organizationId));
    return [...ids]
      .map((id) => organizationsById.get(id))
      .filter((org) => org !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }, [dataset, organizationsById]);

  const hasActiveFilters =
    !sameValues(filters.statuses, DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES) ||
    filters.opportunityTypes.length > 0 ||
    filters.participationModes.length > 0 ||
    filters.crisisId !== null ||
    filters.organizationId !== null ||
    searchQuery.trim() !== "" ||
    skillQuery.trim() !== "" ||
    locationQuery.trim() !== "";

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
    ...(skillQuery.trim().length > 0
      ? [
          {
            key: "skill",
            label: `Skill: ${skillQuery.trim()}`,
            onRemove: () => setSkillQuery(""),
          },
        ]
      : []),
    ...(locationQuery.trim().length > 0
      ? [
          {
            key: "location",
            label: `Location: ${locationQuery.trim()}`,
            onRemove: () => setLocationQuery(""),
          },
        ]
      : []),
    ...filters.opportunityTypes.map((type) => ({
      key: `type-${type}`,
      label: opportunityTypeLabel(type),
      onRemove: () => toggleType(type),
    })),
    ...filters.participationModes.map((mode) => ({
      key: `mode-${mode}`,
      label: participationModeLabel(mode),
      onRemove: () => toggleMode(mode),
    })),
    ...filters.statuses
      .filter(
        (status) => !DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES.includes(status)
      )
      .map((status) => ({
        key: `status-${status}`,
        label: opportunityStatusLabel(status),
        onRemove: () => toggleStatus(status),
      })),
    ...(filters.crisisId !== null
      ? [
          {
            key: "crisis",
            label: `Crisis: ${
              crisesById.get(filters.crisisId)?.name ?? filters.crisisId
            }`,
            onRemove: () => setCrisisId(null),
          },
        ]
      : []),
    ...(filters.organizationId !== null
      ? [
          {
            key: "organization",
            label: `Organization: ${
              organizationsById.get(filters.organizationId)?.name ??
              filters.organizationId
            }`,
            onRemove: () => setOrganizationId(null),
          },
        ]
      : []),
  ];

  return (
    <div>
      <header className="border-b border-line pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <p className={eyebrowClass}>Opportunities</p>
            <h1 className={`${pageTitleClass} mt-3`}>
              Contribution Exchange opportunities
            </h1>
          </div>
          <p aria-live="polite" className="data-num text-sm text-body-strong">
            {visible.length}{" "}
            {visible.length === 1 ? "opportunity" : "opportunities"} shown
          </p>
        </div>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-body">
          Curated ways to contribute time, skills, goods and services through
          responsible organizations. This is curated discovery, not an open
          marketplace: every listing names the organization responsible, and
          applications, screening, training and supervision stay with that
          organization.
        </p>
        <p className="mt-3 max-w-[72ch] text-sm leading-relaxed text-body">
          Listings are shown in alphabetical order. That order carries no
          ranking, and no organization can purchase trust or a favourable
          ranking here. Trust classification is separate from crisis relevance:
          a trusted organization is not more relevant to a crisis, and a
          relevant crisis does not make an organization trusted.
        </p>
        <p className="mt-3 max-w-[72ch] text-sm leading-relaxed text-body">
          No application is collected by this platform, and there is no sign-up,
          account or payment here. Untrained people are not suitable responders:
          never travel to an emergency or ship supplies without the coordinating
          organization&apos;s screening, training and supervision.
        </p>
        {dataset.kind === "sample" ? (
          <CautionNote className="mt-4 max-w-prose">
            {dataset.label}
          </CautionNote>
        ) : null}
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <form
          className="rounded-card border border-line bg-surface-raised lg:sticky lg:top-24"
          onSubmit={(event) => event.preventDefault()}
        >
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="opportunity-filter-controls"
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-4 text-left lg:hidden"
          >
            <span className={eyebrowClass}>Filters</span>
            <span className="text-sm text-body-strong">
              {filtersOpen ? "Hide" : "Show"}
            </span>
          </button>
          <div
            id="opportunity-filter-controls"
            className={filtersOpen ? "block" : "hidden lg:block"}
          >
            <div className="space-y-6 p-4 sm:p-5">
              <div>
                <label htmlFor="opportunity-search" className={legendClass}>
                  Search opportunities by title, skill or organization
                </label>
                <input
                  id="opportunity-search"
                  type="search"
                  className={inputClass}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              <fieldset>
                <legend className={legendClass}>Opportunity type</legend>
                <div className="mt-2 space-y-0.5">
                  {OPPORTUNITY_TYPES.map((type) => (
                    <label key={type} className={labelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={filters.opportunityTypes.includes(type)}
                        onChange={() => toggleType(type)}
                      />
                      {opportunityTypeLabel(type) +
                        facetSuffix(presentTypes.has(type))}
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legendClass}>Participation mode</legend>
                <div className="mt-2 space-y-0.5">
                  {PARTICIPATION_MODES.map((mode) => (
                    <label key={mode} className={labelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={filters.participationModes.includes(mode)}
                        onChange={() => toggleMode(mode)}
                      />
                      {participationModeLabel(mode) +
                        facetSuffix(presentModes.has(mode))}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="opportunity-skill" className={legendClass}>
                  Skill
                </label>
                <input
                  id="opportunity-skill"
                  type="text"
                  className={inputClass}
                  value={skillQuery}
                  onChange={(event) => setSkillQuery(event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="opportunity-location" className={legendClass}>
                  Location
                </label>
                <input
                  id="opportunity-location"
                  type="text"
                  className={inputClass}
                  value={locationQuery}
                  onChange={(event) => setLocationQuery(event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="opportunity-crisis" className={legendClass}>
                  Crisis
                </label>
                <select
                  id="opportunity-crisis"
                  className={inputClass}
                  value={filters.crisisId ?? ""}
                  onChange={(event) => setCrisisId(event.target.value || null)}
                >
                  <option value="">All crises</option>
                  {crisisOptions.map((crisis) => (
                    <option key={crisis.id} value={crisis.id}>
                      {crisis.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="opportunity-organization"
                  className={legendClass}
                >
                  Organization
                </label>
                <select
                  id="opportunity-organization"
                  className={inputClass}
                  value={filters.organizationId ?? ""}
                  onChange={(event) =>
                    setOrganizationId(event.target.value || null)
                  }
                >
                  <option value="">All organizations</option>
                  {organizationOptions.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset>
                <legend className={legendClass}>Status</legend>
                <div className="mt-2 space-y-0.5">
                  {OPPORTUNITY_STATUSES.map((status) => (
                    <label key={status} className={labelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={filters.statuses.includes(status)}
                        onChange={() => toggleStatus(status)}
                      />
                      {opportunityStatusLabel(status) +
                        facetSuffix(presentStatuses.has(status))}
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-meta leading-relaxed text-body">
                  Closed and withdrawn listings stay visible when selected,
                  clearly marked, without an application link.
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

        <section aria-label="Opportunities">
          <ActiveFilterChips filters={activeFilterChips} />

          {visible.length === 0 ? (
            <div className="mt-6 border-t border-line py-8">
              <p className={eyebrowClass}>Nothing to show</p>
              <h2 className={`${sectionTitleClass} mt-2`}>
                {dataset.opportunities.length === 0
                  ? "No opportunities in this dataset"
                  : "No opportunities match your filters"}
              </h2>
              <p className="mt-3 max-w-prose text-base text-body">
                {dataset.opportunities.length === 0
                  ? "This dataset contains no opportunities. That is a limitation of this dataset — it does not mean there are no ways to contribute."
                  : "Try a different search or filter, or use “Clear search and filters” in the filter controls above. Opportunities are added only when a responsible organization provides the details and an official application route."}
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {visible.map((opportunity) => {
                const organization = organizationsById.get(
                  opportunity.organizationId
                );
                const crisis =
                  opportunity.crisisId !== null
                    ? crisesById.get(opportunity.crisisId)
                    : undefined;
                const assessment = organization
                  ? getCurrentTrustAssessment(
                      organization,
                      dataset.trustAssessments
                    )
                  : null;
                const access = assessOpportunityAccess({
                  opportunity,
                  organization,
                  assessments: dataset.trustAssessments,
                  now: referenceInstant,
                });
                const safetyNotes = opportunitySafetyNotes(
                  opportunity,
                  organization?.name
                );
                return (
                  <li
                    key={opportunity.id}
                    className="rounded-card border border-line bg-surface-raised p-5 transition-colors hover:border-line-strong"
                  >
                    {opportunity.status !== "open" ? (
                      <p>
                        <StatusBadge
                          tone={opportunityStatusTone(opportunity.status)}
                          size="xs"
                        >
                          Status: {opportunityStatusLabel(opportunity.status)}
                        </StatusBadge>
                      </p>
                    ) : null}
                    <h2 className={`${subsectionTitleClass} mt-2`}>
                      <Link
                        to={`/opportunities/${opportunity.slug}`}
                        className={`${inlineLinkClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
                      >
                        {opportunity.title}
                      </Link>
                    </h2>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
                      {opportunity.description}
                    </p>
                    <p className="data-num mt-3 text-meta uppercase tracking-wide text-muted">
                      Type: {opportunityTypeLabel(opportunity.opportunityType)}{" "}
                      · Mode:{" "}
                      {participationModeLabel(opportunity.participationMode)}
                      {opportunity.locationLabel
                        ? ` · ${opportunity.locationLabel}`
                        : ""}
                    </p>
                    <p className="mt-1 text-sm text-body">
                      Organization:{" "}
                      {organization ? (
                        <Link
                          to={`/organizations/${organization.slug}`}
                          className={`${inlineLinkClass} inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
                        >
                          {organization.name}
                        </Link>
                      ) : (
                        "Not recorded"
                      )}
                      {" · Crisis: "}
                      {crisis ? (
                        <Link
                          to={`/crises/${crisis.slug}`}
                          className={`${inlineLinkClass} inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
                        >
                          {crisis.name}
                        </Link>
                      ) : (
                        "Not linked in this dataset"
                      )}
                    </p>
                    <p className="mt-1 text-sm text-body">
                      <span className="font-medium text-muted">Skills: </span>
                      {opportunity.skills.length > 0
                        ? opportunity.skills.join(", ")
                        : "Not specified"}
                    </p>
                    <div className="mt-3">
                      <TrustBadge
                        assessment={assessment}
                        now={referenceInstant}
                      />
                    </div>
                    {safetyNotes.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-meta text-body-strong">
                        {safetyNotes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                    ) : null}
                    <OpportunityApplicationCallout
                      opportunity={opportunity}
                      organization={organization}
                      access={access}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
