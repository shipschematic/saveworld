import { useMemo } from "react";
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

export interface NeedsPageProps {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}

const legendClass = "text-sm font-semibold text-slate-900";
const optionLabelClass =
  "flex min-h-11 items-center gap-2 text-sm text-slate-800";

// Full-enum facets (ticket 33, one rule as ticket 31): values absent from
// the dataset stay listed and selectable, marked as having no records.
function facetSuffix(present: boolean): string {
  return present ? "" : " (no records in dataset)";
}

export default function NeedsPage({
  dataset = sampleDataset,
  now: nowProp,
}: NeedsPageProps) {
  const now = resolveReferenceInstant(nowProp);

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
        Needs and opportunity gaps
      </h1>

      {dataset.kind === "sample" ? (
        <p className="mt-3 inline-block rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-900">
          {dataset.label} · Captured {formatDate(dataset.capturedAt)}
        </p>
      ) : null}

      <p className="mt-4 max-w-3xl text-slate-700">
        Compare reported needs with documented response capacity for each need.
        Severity, scale, unmet need, response, resources, accessibility and
        confidence are shown as separate dimensions — there is no composite
        score and no ranking of suffering.
      </p>
      <p className="mt-3 max-w-3xl text-slate-700">
        Low media reporting is not low need, and unknown data is not zero need,
        no response, or full coverage.
      </p>
      <p className="mt-3 max-w-3xl text-slate-700">
        Each card separates directly reported evidence from a derived
        Opportunity Gap assessment. A documented shortage — reported unmet need
        above zero with only partial or no documented response — is labelled
        differently from an information gap, where evidence is insufficient to
        assess a gap. Unknown is never zero, and missing evidence is never
        presented as a shortage or as no need.
      </p>
      <p className="mt-3 max-w-3xl text-slate-700">
        Accessibility is described through each need&apos;s geographic scope.
        Where no separate accessibility assessment is recorded, this page does
        not imply access or lack of access.
      </p>
      <p className="mt-3 max-w-3xl text-slate-700">
        Sort order: alphabetical by crisis name, then need category.
        Alphabetical order is not a ranking of severity, suffering, or
        importance.
      </p>

      <div className="mt-8 grid gap-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-5">
        <fieldset>
          <legend className={legendClass}>Crisis</legend>
          <div className="mt-2 space-y-1">
            {crisisOptions.map((crisis) => (
              <label key={crisis.id} className={optionLabelClass}>
                <input
                  type="checkbox"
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
          <div className="mt-2 space-y-1">
            {NEED_CATEGORIES.map((category: NeedCategory) => (
              <label key={category} className={optionLabelClass}>
                <input
                  type="checkbox"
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
          <div className="mt-2 space-y-1">
            {URGENCY_LEVELS.map((level: UrgencyLevel) => (
              <label key={level} className={optionLabelClass}>
                <input
                  type="checkbox"
                  checked={needFilters.urgencyLevels.includes(level)}
                  onChange={() => toggleUrgency(level)}
                />
                <span>
                  {humanLabel(level) + facetSuffix(presentUrgency.has(level))}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>Response phase</legend>
          <div className="mt-2 space-y-1">
            {RESPONSE_PHASES.map((phase: ResponsePhase) => (
              <label key={phase} className={optionLabelClass}>
                <input
                  type="checkbox"
                  checked={needFilters.responsePhases.includes(phase)}
                  onChange={() => togglePhase(phase)}
                />
                <span>
                  {humanLabel(phase) + facetSuffix(presentPhases.has(phase))}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>Gap assessment status</legend>
          <div className="mt-2 space-y-1">
            {GAP_STATUS_ORDER.map((status) => (
              <label key={status} className={optionLabelClass}>
                <input
                  type="checkbox"
                  checked={gapStatuses.includes(status)}
                  onChange={() => toggleGap(status)}
                />
                <span>{gapStatusLabel(status)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {hasActiveFilters ? (
        <button
          type="button"
          onClick={clearFilters}
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-4 py-2 font-semibold text-white hover:bg-teal-900"
        >
          Clear filters
        </button>
      ) : null}

      <p
        aria-live="polite"
        className="mt-6 text-sm font-semibold text-slate-800"
      >
        {views.length} {views.length === 1 ? "need" : "needs"} shown
      </p>

      {views.length > 0 ? (
        <ul className="mt-4 space-y-6">
          {views.map((view) => (
            <li key={view.need.id}>
              <NeedGapCard view={view} now={now} sourcesById={sourcesById} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-slate-700">
            {allViews.length === 0
              ? dataset.needs.length === 0
                ? "No needs in this dataset. This dataset contains no needs to assess — missing records are not evidence that there is no need."
                : "No needs are shown for a published crisis in this dataset. This dataset contains needs, but none belongs to a published crisis, so none can be shown here yet — unpublished or missing records are not evidence that there is no need."
              : "No needs match the selected filters. This does not mean there is no need — matching nothing here only means no need in this dataset matches these filters, or the evidence is insufficient to assess a gap. Use “Clear filters” in the filter controls above to see every need again."}
          </p>
        </div>
      )}
    </div>
  );
}
