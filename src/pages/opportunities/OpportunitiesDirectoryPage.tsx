import { DatasetGate } from "../../data/useDataset";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  PARTICIPATION_MODES,
} from "../../domain";
import type { DomainDataset } from "../../domain";
import { getCurrentTrustAssessment } from "../../domain";
import TrustBadge from "../../components/organizations/TrustBadge";
import OpportunityApplicationCallout from "../../components/opportunities/OpportunityApplicationCallout";
import {
  assessOpportunityAccess,
  createDefaultOpportunityDirectoryFilters,
  filterOpportunities,
  opportunitySafetyNotes,
} from "../../components/opportunities/opportunity-access";
import type { OpportunityDirectoryFilters } from "../../components/opportunities/opportunity-access";
import {
  opportunityStatusLabel,
  opportunityTypeLabel,
  participationModeLabel,
} from "../../components/opportunities/opportunity-labels";

interface Props {
  dataset?: DomainDataset;
  now?: Date;
}

function sameValues(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

export default function OpportunitiesDirectoryPage({ dataset, now }: Props) {
  if (dataset) {
    return <OpportunitiesDirectoryContent dataset={dataset} now={now} />;
  }
  return (
    <DatasetGate>
      {(data) => <OpportunitiesDirectoryContent dataset={data} now={now} />}
    </DatasetGate>
  );
}

function OpportunitiesDirectoryContent({
  dataset,
  now = new Date(),
}: {
  dataset: DomainDataset;
  now?: Date;
}) {
  const [filters, setFilters] = useState<OpportunityDirectoryFilters>(() =>
    createDefaultOpportunityDirectoryFilters()
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [skillQuery, setSkillQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");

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
      ...filters,
      searchQuery: searchQuery.trim(),
      locationQuery: locationQuery.trim(),
      skills: skillQuery.trim()
        ? skillQuery
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean)
        : [],
    }),
    [filters, searchQuery, skillQuery, locationQuery]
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

  const defaults = createDefaultOpportunityDirectoryFilters();
  const hasActiveFilters =
    !sameValues(filters.statuses, defaults.statuses) ||
    filters.opportunityTypes.length > 0 ||
    filters.participationModes.length > 0 ||
    filters.crisisId !== null ||
    filters.organizationId !== null ||
    searchQuery.trim() !== "" ||
    skillQuery.trim() !== "" ||
    locationQuery.trim() !== "";

  function clearAll() {
    setFilters(createDefaultOpportunityDirectoryFilters());
    setSearchQuery("");
    setSkillQuery("");
    setLocationQuery("");
  }

  function toggle<T extends string>(values: T[], value: T): T[] {
    return values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value];
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold text-slate-950">
        Contribution Exchange opportunities
      </h1>
      <p className="mt-3 max-w-3xl text-slate-700">
        Curated ways to contribute time, skills, goods and services through
        responsible organizations. This is curated discovery, not an open
        marketplace: every listing names the organization responsible, and
        applications, screening, training and supervision stay with that
        organization.
      </p>
      <p className="mt-2 max-w-3xl text-slate-700">
        Listings are shown in alphabetical order. That order carries no ranking,
        and no organization can purchase trust or a favourable ranking here.
        Trust classification is separate from crisis relevance: a trusted
        organization is not more relevant to a crisis, and a relevant crisis
        does not make an organization trusted.
      </p>
      <p className="mt-2 max-w-3xl text-slate-700">
        No application is collected by this platform, and there is no sign-up,
        account or payment here. Untrained people are not suitable responders:
        never travel to an emergency or ship supplies without the coordinating
        organization&apos;s screening, training and supervision.
      </p>
      {dataset.kind === "sample" ? (
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {dataset.label}
        </p>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[16rem_1fr]">
        <form
          className="space-y-6"
          onSubmit={(event) => event.preventDefault()}
        >
          <div>
            <label
              htmlFor="opportunity-search"
              className="block font-medium text-slate-900"
            >
              Search opportunities by title, skill or organization
            </label>
            <input
              id="opportunity-search"
              type="search"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-400 px-3"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          <fieldset>
            <legend className="font-medium text-slate-900">
              Opportunity type
            </legend>
            <div className="mt-2 space-y-1">
              {OPPORTUNITY_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex min-h-11 items-center gap-2 text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.opportunityTypes.includes(type)}
                    onChange={() =>
                      setFilters((current) => ({
                        ...current,
                        opportunityTypes: toggle(
                          current.opportunityTypes,
                          type
                        ),
                      }))
                    }
                  />
                  {opportunityTypeLabel(type)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-medium text-slate-900">
              Participation mode
            </legend>
            <div className="mt-2 space-y-1">
              {PARTICIPATION_MODES.map((mode) => (
                <label
                  key={mode}
                  className="flex min-h-11 items-center gap-2 text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.participationModes.includes(mode)}
                    onChange={() =>
                      setFilters((current) => ({
                        ...current,
                        participationModes: toggle(
                          current.participationModes,
                          mode
                        ),
                      }))
                    }
                  />
                  {participationModeLabel(mode)}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="opportunity-skill"
              className="block font-medium text-slate-900"
            >
              Skill
            </label>
            <input
              id="opportunity-skill"
              type="text"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-400 px-3"
              value={skillQuery}
              onChange={(event) => setSkillQuery(event.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="opportunity-location"
              className="block font-medium text-slate-900"
            >
              Location
            </label>
            <input
              id="opportunity-location"
              type="text"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-400 px-3"
              value={locationQuery}
              onChange={(event) => setLocationQuery(event.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="opportunity-crisis"
              className="block font-medium text-slate-900"
            >
              Crisis
            </label>
            <select
              id="opportunity-crisis"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-400 px-3"
              value={filters.crisisId ?? ""}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  crisisId: event.target.value || null,
                }))
              }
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
              className="block font-medium text-slate-900"
            >
              Organization
            </label>
            <select
              id="opportunity-organization"
              className="mt-1 min-h-11 w-full rounded-md border border-slate-400 px-3"
              value={filters.organizationId ?? ""}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  organizationId: event.target.value || null,
                }))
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
            <legend className="font-medium text-slate-900">Status</legend>
            <div className="mt-2 space-y-1">
              {OPPORTUNITY_STATUSES.map((status) => (
                <label
                  key={status}
                  className="flex min-h-11 items-center gap-2 text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.statuses.includes(status)}
                    onChange={() =>
                      setFilters((current) => ({
                        ...current,
                        statuses: toggle(current.statuses, status),
                      }))
                    }
                  />
                  {opportunityStatusLabel(status)}
                </label>
              ))}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Closed and withdrawn listings stay visible when selected, clearly
              marked, without an application link.
            </p>
          </fieldset>

          {hasActiveFilters && visible.length > 0 ? (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex min-h-11 items-center rounded-md border border-slate-400 px-4 font-medium text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Clear search and filters
            </button>
          ) : null}
        </form>

        <section aria-label="Opportunities">
          <p aria-live="polite" className="text-slate-700">
            {visible.length}{" "}
            {visible.length === 1 ? "opportunity" : "opportunities"} shown
          </p>

          {visible.length === 0 ? (
            <div className="mt-6 rounded-lg border border-slate-300 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-950">
                No opportunities match your filters
              </h2>
              <p className="mt-2 text-slate-700">
                Try a different search or filter. Opportunities are added only
                when a responsible organization provides the details and an
                official application route.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 inline-flex min-h-11 items-center rounded-md border border-slate-400 px-4 font-medium text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                Clear search and filters
              </button>
            </div>
          ) : (
            <ul className="mt-6 space-y-5">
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
                  now,
                });
                const safetyNotes = opportunitySafetyNotes(
                  opportunity,
                  organization?.name
                );
                return (
                  <li
                    key={opportunity.id}
                    className="rounded-lg border border-slate-300 bg-white p-5"
                  >
                    {opportunity.status !== "open" ? (
                      <p>
                        <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-900">
                          Status: {opportunityStatusLabel(opportunity.status)}
                        </span>
                      </p>
                    ) : null}
                    <h2 className="mt-2 text-xl font-semibold text-slate-950">
                      <Link
                        to={`/opportunities/${opportunity.slug}`}
                        className="underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                      >
                        {opportunity.title}
                      </Link>
                    </h2>
                    <p className="mt-2 text-slate-700">
                      {opportunity.description}
                    </p>
                    <p className="mt-3 text-sm text-slate-800">
                      Type: {opportunityTypeLabel(opportunity.opportunityType)}{" "}
                      · Mode:{" "}
                      {participationModeLabel(opportunity.participationMode)}
                      {opportunity.locationLabel
                        ? ` · ${opportunity.locationLabel}`
                        : ""}
                    </p>
                    <p className="mt-1 text-sm text-slate-800">
                      Organization:{" "}
                      {organization ? (
                        <Link
                          to={`/organizations/${organization.slug}`}
                          className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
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
                          className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                        >
                          {crisis.name}
                        </Link>
                      ) : (
                        "Not linked in this dataset"
                      )}
                    </p>
                    <p className="mt-1 text-sm text-slate-800">
                      Skills:{" "}
                      {opportunity.skills.length > 0
                        ? opportunity.skills.join(", ")
                        : "Not specified"}
                    </p>
                    <div className="mt-3">
                      <TrustBadge assessment={assessment} now={now} />
                    </div>
                    {safetyNotes.length > 0 ? (
                      <ul className="mt-3 list-disc pl-5 text-sm text-slate-800">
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
    </main>
  );
}
