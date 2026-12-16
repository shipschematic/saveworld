import { DatasetGate } from "../../data/useDataset";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import TrustBadge from "../../components/organizations/TrustBadge";
import {
  needCategoryLabel,
  organizationMonogram,
  organizationTypeLabel,
  regionLabel,
} from "../../components/organizations/organization-labels";
import {
  applyOrganizationFilters,
  createDefaultFilters,
  getCurrentTrustAssessment,
} from "../../domain";
import type {
  DomainDataset,
  NeedCategory,
  Organization,
  OrganizationFilters,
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

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

function matchesSearch(org: Organization, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return true;
  const haystack = `${org.name} ${org.description} ${org.slug}`.toLowerCase();
  return haystack.includes(q);
}

export default function OrganizationsDirectoryPage({
  dataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: Date;
}) {
  if (dataset) {
    return <OrganizationsDirectoryContent dataset={dataset} now={now} />;
  }
  return (
    <DatasetGate>
      {(data) => <OrganizationsDirectoryContent dataset={data} now={now} />}
    </DatasetGate>
  );
}

function OrganizationsDirectoryContent({
  dataset,
  now = new Date(),
}: {
  dataset: DomainDataset;
  now?: Date;
}) {
  const defaults = useMemo(() => createDefaultFilters().organizations, []);
  const [filters, setFilters] = useState<OrganizationFilters>(defaults);
  const [searchQuery, setSearchQuery] = useState("");

  const published = useMemo(
    () =>
      dataset.organizations.filter((o) => o.publicationStatus === "published"),
    [dataset]
  );

  const presentFocusAreas = useMemo(() => {
    const present = new Set<NeedCategory>();
    for (const org of published) for (const f of org.focusAreas) present.add(f);
    return NEED_CATEGORIES.filter((f) => present.has(f));
  }, [published]);

  const presentRegions = useMemo(() => {
    const present = new Set<RegionId>();
    for (const org of published)
      for (const r of org.geographicOperations) present.add(r);
    return REGION_IDS.filter((r) => present.has(r));
  }, [published]);

  const presentTypes = useMemo(() => {
    const present = new Set<OrganizationType>();
    for (const org of published) present.add(org.organizationType);
    return ORGANIZATION_TYPES.filter((t) => present.has(t));
  }, [published]);

  const visible = useMemo(() => {
    const filtered = applyOrganizationFilters(
      published,
      filters,
      dataset.trustAssessments
    ).filter((org) => matchesSearch(org, searchQuery));
    // Neutral alphabetical order only. Alphabetical order is not a trust
    // or recommendation ranking, and no organization can purchase a
    // favourable position.
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  }, [published, filters, dataset.trustAssessments, searchQuery]);

  const relationshipCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const rel of dataset.organizationCrisisRelationships) {
      counts.set(rel.organizationId, (counts.get(rel.organizationId) ?? 0) + 1);
    }
    return counts;
  }, [dataset.organizationCrisisRelationships]);

  function clearAll() {
    setFilters(defaults);
    setSearchQuery("");
  }

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    filters.trustClassifications.length > 0 ||
    filters.organizationTypes.length > 0 ||
    filters.focusAreas.length > 0 ||
    filters.regionIds.length > 0;

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Organizations
      </h1>
      <p className="mt-3 max-w-prose text-lg text-slate-700">
        Search and filter humanitarian organizations. Local and international
        organizations are eligible for the same discovery process — organization
        type is descriptive information, not a ranking.
      </p>
      <p className="mt-2 max-w-prose text-base text-slate-700">
        Trust classification (is this organization legitimate and accountable?)
        is a separate concept from crisis relevance (is it positioned for this
        crisis or need?). Organizations are listed in alphabetical order.
        Alphabetical order is not a trust or recommendation ranking, and no
        organization can purchase a trust classification or favourable ranking.
      </p>
      {dataset.kind === "sample" ? (
        <p className="mt-3 max-w-prose rounded-md border border-amber-700 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {dataset.label}
        </p>
      ) : null}

      <form
        className="mt-8 grid gap-6 lg:grid-cols-[16rem_1fr]"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Organization search and filters"
      >
        <div className="space-y-6">
          <div>
            <label
              htmlFor="org-search"
              className="block text-sm font-semibold text-slate-900"
            >
              Search organizations by name
            </label>
            <input
              id="org-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Organization name"
              className="mt-2 min-h-11 w-full rounded-md border border-slate-400 px-3 py-2 text-base text-slate-900"
            />
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-900">
              Trust classification
            </legend>
            <div className="mt-2 space-y-2">
              {TRUST_CLASSIFICATIONS.map((c: TrustClassification) => (
                <label
                  key={c}
                  className="flex min-h-11 items-center gap-2 text-base text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.trustClassifications.includes(c)}
                    onChange={() =>
                      setFilters((f) => ({
                        ...f,
                        trustClassifications: toggle(f.trustClassifications, c),
                      }))
                    }
                    className="h-5 w-5"
                  />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-900">
              Organization type
            </legend>
            <div className="mt-2 space-y-2">
              {presentTypes.map((t) => (
                <label
                  key={t}
                  className="flex min-h-11 items-center gap-2 text-base text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.organizationTypes.includes(t)}
                    onChange={() =>
                      setFilters((f) => ({
                        ...f,
                        organizationTypes: toggle(f.organizationTypes, t),
                      }))
                    }
                    className="h-5 w-5"
                  />
                  {organizationTypeLabel(t)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-900">
              Focus area
            </legend>
            <div className="mt-2 space-y-2">
              {presentFocusAreas.map((f) => (
                <label
                  key={f}
                  className="flex min-h-11 items-center gap-2 text-base text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.focusAreas.includes(f)}
                    onChange={() =>
                      setFilters((fState) => ({
                        ...fState,
                        focusAreas: toggle(fState.focusAreas, f),
                      }))
                    }
                    className="h-5 w-5"
                  />
                  {needCategoryLabel(f)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-900">
              Geography
            </legend>
            <div className="mt-2 space-y-2">
              {presentRegions.map((r) => (
                <label
                  key={r}
                  className="flex min-h-11 items-center gap-2 text-base text-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={filters.regionIds.includes(r)}
                    onChange={() =>
                      setFilters((f) => ({
                        ...f,
                        regionIds: toggle(f.regionIds, r),
                      }))
                    }
                    className="h-5 w-5"
                  />
                  {regionLabel(r)}
                </label>
              ))}
            </div>
          </fieldset>

          {hasActiveFilters && visible.length > 0 ? (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-4 py-2 font-semibold text-teal-900 hover:bg-teal-50"
            >
              Clear search and filters
            </button>
          ) : null}
        </div>

        <div>
          <p aria-live="polite" className="text-sm text-slate-700">
            {visible.length}{" "}
            {visible.length === 1 ? "organization" : "organizations"} shown,
            listed alphabetically
          </p>
          {visible.length === 0 ? (
            <section aria-labelledby="no-organizations-title" className="py-8">
              <h2
                id="no-organizations-title"
                className="text-2xl font-bold text-slate-900"
              >
                No organizations match your search and filters
              </h2>
              <p className="mt-3 max-w-prose text-base text-slate-700">
                No organizations match the current search and filters. This does
                not mean no organization is active — try different terms or
                clear the filters.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-5 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900"
              >
                Clear search and filters
              </button>
            </section>
          ) : (
            <ul className="mt-4 space-y-4">
              {visible.map((org) => {
                const assessment = getCurrentTrustAssessment(
                  org,
                  dataset.trustAssessments
                );
                const relCount = relationshipCounts.get(org.id) ?? 0;
                return (
                  <li
                    key={org.id}
                    className="rounded-lg border border-slate-300 bg-white p-5"
                  >
                    <div className="flex items-start gap-4">
                      <span
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-800 text-base font-bold text-white"
                      >
                        {organizationMonogram(org.name)}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-xl font-bold text-slate-950">
                          <Link
                            to={`/organizations/${org.slug}`}
                            className="underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-teal-800"
                          >
                            {org.name}
                          </Link>
                        </h2>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {organizationTypeLabel(org.organizationType)}
                          {" · "}
                          {org.geographicOperations.map(regionLabel).join(", ")}
                        </p>
                        <div className="mt-2">
                          <TrustBadge assessment={assessment} now={now} />
                        </div>
                        <p className="mt-3 max-w-prose text-base text-slate-700">
                          {org.description}
                        </p>
                        <p className="mt-2 text-sm text-slate-700">
                          Focus:{" "}
                          {org.focusAreas.map(needCategoryLabel).join(", ")}
                        </p>
                        {relCount > 0 ? (
                          <p className="mt-1 text-sm text-slate-700">
                            {relCount} documented crisis{" "}
                            {relCount === 1 ? "relationship" : "relationships"}{" "}
                            (crisis relevance, separate from trust)
                          </p>
                        ) : (
                          <p className="mt-1 text-sm text-slate-700">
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
