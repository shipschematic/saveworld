import { useMemo, useState } from "react";
import {
  NEED_CATEGORIES,
  RESPONSE_PHASES,
  URGENCY_LEVELS,
  applyNeedFilters,
  resolveReferenceInstant,
  sampleDataset,
  type DomainDataset,
  type ReferenceInstantInput,
  type NeedCategory,
  type ResponsePhase,
  type UrgencyLevel,
} from "../../domain/index";
import {
  GAP_STATUS_ORDER,
  formatDate,
  gapStatusLabel,
  humanLabel,
} from "../../components/opportunity-gap/gap-labels";
import { useNeedDiscoveryState } from "./useNeedDiscoveryState";
import { buildNeedGapViews } from "../../components/opportunity-gap/gap-view";
import NeedGapCard from "../../components/opportunity-gap/NeedGapCard";
import { CautionNote } from "../../components/primitives/Primitives";
import {
  eyebrowClass,
  pageTitleClass,
} from "../../components/primitives/typography";

export interface NeedsPageProps {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}

const legendClass = "eyebrow";
const optionLabelClass =
  "flex min-h-11 items-center gap-2.5 text-sm text-body-strong";
const checkboxClass =
  "size-5 shrink-0 rounded border-line-strong accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

// Full-enum facets (ticket 33, one rule as ticket 31): values absent from
// the dataset stay listed and selectable, marked as having no records.
function facetSuffix(present: boolean): string {
  return present ? "" : " (no records in dataset)";
}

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
      className="flex flex-wrap items-center gap-2"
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

export default function NeedsPage({
  dataset = sampleDataset,
  now: nowProp,
}: NeedsPageProps) {
  const now = resolveReferenceInstant(nowProp);
  const [filtersOpen, setFiltersOpen] = useState(true);

  // URL-backed discovery state (ticket 33): refresh/share/Back-Forward restore this view.
  const {
    state,
    toggleCategory,
    toggleUrgency,
    togglePhase,
    toggleCrisis,
    toggleGap,
    clearFilters,
  } = useNeedDiscoveryState();
  const needFilters = state.filters;
  const crisisIds = state.crisisIds;
  const gapStatuses = state.gapStatuses;

  const allViews = useMemo(
    () => buildNeedGapViews(dataset, now),
    [dataset, now]
  );

  const sourcesById = useMemo(
    () => new Map(dataset.sources.map((source) => [source.id, source])),
    [dataset]
  );

  const crisisOptions = useMemo(() => {
    const seen = new Map<string, (typeof allViews)[number]["crisis"]>();
    for (const view of allViews) {
      if (!seen.has(view.crisis.id)) seen.set(view.crisis.id, view.crisis);
    }
    return [...seen.values()];
  }, [allViews]);

  const presentCategories = useMemo(() => {
    const present = new Set<NeedCategory>();
    for (const view of allViews) present.add(view.need.category);
    return present;
  }, [allViews]);

  const presentUrgency = useMemo(() => {
    const present = new Set<UrgencyLevel>();
    for (const view of allViews) present.add(view.need.urgencyLevel);
    return present;
  }, [allViews]);

  const presentPhases = useMemo(() => {
    const present = new Set<ResponsePhase>();
    for (const view of allViews) present.add(view.need.responsePhase);
    return present;
  }, [allViews]);

  const views = useMemo(() => {
    const filteredNeedIds = new Set(
      applyNeedFilters(dataset.needs, needFilters).map((need) => need.id)
    );
    return allViews.filter(
      (view) =>
        filteredNeedIds.has(view.need.id) &&
        (crisisIds.length === 0 || crisisIds.includes(view.crisis.id)) &&
        (gapStatuses.length === 0 ||
          gapStatuses.includes(view.assessment.status))
    );
  }, [allViews, crisisIds, dataset.needs, gapStatuses, needFilters]);

  const hasActiveFilters =
    needFilters.categories.length > 0 ||
    needFilters.urgencyLevels.length > 0 ||
    needFilters.responsePhases.length > 0 ||
    crisisIds.length > 0 ||
    gapStatuses.length > 0;

  const activeFilterChips: ActiveFilterChip[] = [
    ...crisisIds.map((id) => ({
      key: `crisis-${id}`,
      label: crisisOptions.find((crisis) => crisis.id === id)?.name ?? id,
      onRemove: () => toggleCrisis(id),
    })),
    ...needFilters.categories.map((category) => ({
      key: `category-${category}`,
      label: humanLabel(category),
      onRemove: () => toggleCategory(category),
    })),
    ...needFilters.urgencyLevels.map((level) => ({
      key: `urgency-${level}`,
      label: humanLabel(level),
      onRemove: () => toggleUrgency(level),
    })),
    ...needFilters.responsePhases.map((phase) => ({
      key: `phase-${phase}`,
      label: humanLabel(phase),
      onRemove: () => togglePhase(phase),
    })),
    ...gapStatuses.map((status) => ({
      key: `gap-${status}`,
      label: gapStatusLabel(status),
      onRemove: () => toggleGap(status),
    })),
  ];

  return (
    <div>
      <header className="border-b border-line pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <p className={eyebrowClass}>Needs</p>
            <h1 className={`${pageTitleClass} mt-3`}>
              Needs and opportunity gaps
            </h1>
          </div>
          <p aria-live="polite" className="data-num text-sm text-body-strong">
            {views.length} {views.length === 1 ? "need" : "needs"} shown
          </p>
        </div>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-body">
          Compare reported needs with documented response capacity for each
          need. Severity, scale, unmet need, response, resources, accessibility
          and confidence are shown as separate dimensions — there is no
          composite score and no ranking of suffering.
        </p>
        <div className="mt-4 max-w-[72ch] space-y-2 text-sm leading-relaxed text-body">
          <p>
            Low media reporting is not low need, and unknown data is not zero
            need, no response, or full coverage.
          </p>
          <p>
            Each card separates directly reported evidence from a derived
            Opportunity Gap assessment. A documented shortage — reported unmet
            need above zero with only partial or no documented response — is
            labelled differently from an information gap, where evidence is
            insufficient to assess a gap. Unknown is never zero, and missing
            evidence is never presented as a shortage or as no need.
          </p>
          <p>
            Accessibility is described through each need&apos;s geographic
            scope. Where no separate accessibility assessment is recorded, this
            page does not imply access or lack of access.
          </p>
        </div>
        {dataset.kind === "sample" ? (
          <CautionNote className="mt-4 max-w-prose">
            {dataset.label} · Captured {formatDate(dataset.capturedAt)}
          </CautionNote>
        ) : null}
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="rounded-card border border-line bg-surface-raised lg:sticky lg:top-24">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="need-filter-controls"
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-4 text-left lg:hidden"
          >
            <span className={eyebrowClass}>Filters</span>
            <span className="text-sm text-body-strong">
              {filtersOpen ? "Hide" : "Show"}
            </span>
          </button>
          <div
            id="need-filter-controls"
            className={filtersOpen ? "block" : "hidden lg:block"}
          >
            <div className="space-y-5 p-4 sm:p-5">
              <fieldset>
                <legend className={legendClass}>Crisis</legend>
                <div className="mt-2 space-y-0.5">
                  {crisisOptions.map((crisis) => (
                    <label key={crisis.id} className={optionLabelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={crisisIds.includes(crisis.id)}
                        onChange={() => toggleCrisis(crisis.id)}
                      />
                      <span>{crisis.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legendClass}>Need category</legend>
                <div className="mt-2 space-y-0.5">
                  {NEED_CATEGORIES.map((category: NeedCategory) => (
                    <label key={category} className={optionLabelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={needFilters.categories.includes(category)}
                        onChange={() => toggleCategory(category)}
                      />
                      <span>
                        {humanLabel(category) +
                          facetSuffix(presentCategories.has(category))}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legendClass}>Urgency</legend>
                <div className="mt-2 space-y-0.5">
                  {URGENCY_LEVELS.map((level: UrgencyLevel) => (
                    <label key={level} className={optionLabelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={needFilters.urgencyLevels.includes(level)}
                        onChange={() => toggleUrgency(level)}
                      />
                      <span>
                        {humanLabel(level) +
                          facetSuffix(presentUrgency.has(level))}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legendClass}>Response phase</legend>
                <div className="mt-2 space-y-0.5">
                  {RESPONSE_PHASES.map((phase: ResponsePhase) => (
                    <label key={phase} className={optionLabelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={needFilters.responsePhases.includes(phase)}
                        onChange={() => togglePhase(phase)}
                      />
                      <span>
                        {humanLabel(phase) +
                          facetSuffix(presentPhases.has(phase))}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={legendClass}>Gap assessment status</legend>
                <div className="mt-2 space-y-0.5">
                  {GAP_STATUS_ORDER.map((status) => (
                    <label key={status} className={optionLabelClass}>
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={gapStatuses.includes(status)}
                        onChange={() => toggleGap(status)}
                      />
                      <span>{gapStatusLabel(status)}</span>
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
                  Clear filters
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <ActiveFilterChips filters={activeFilterChips} />
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
            Sort order: alphabetical by crisis name, then need category.
            Alphabetical order is not a ranking of severity, suffering, or
            importance.
          </p>

          {views.length > 0 ? (
            <ul className="mt-4 space-y-5">
              {views.map((view) => (
                <li key={view.need.id}>
                  <NeedGapCard
                    view={view}
                    now={now}
                    sourcesById={sourcesById}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-card border border-line bg-surface-raised p-6">
              <p className={eyebrowClass}>Nothing to show</p>
              <p className="mt-2 max-w-prose text-base leading-relaxed text-body">
                {allViews.length === 0
                  ? dataset.needs.length === 0
                    ? "No needs in this dataset. This dataset contains no needs to assess — missing records are not evidence that there is no need."
                    : "No needs are shown for a published crisis in this dataset. This dataset contains needs, but none belongs to a published crisis, so none can be shown here yet — unpublished or missing records are not evidence that there is no need."
                  : "No needs match the selected filters. This does not mean there is no need — matching nothing here only means no need in this dataset matches these filters, or the evidence is insufficient to assess a gap. Use “Clear filters” in the filter controls above to see every need again."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
