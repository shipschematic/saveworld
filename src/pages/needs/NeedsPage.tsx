import { DatasetGate } from "../../data/useDataset";
import { useMemo, useState } from "react";
import {
  NEED_CATEGORIES,
  RESPONSE_PHASES,
  URGENCY_LEVELS,
  applyNeedFilters,
  createDefaultFilters,
  type DomainDataset,
  type NeedCategory,
  type NeedFilters,
  type ResponsePhase,
  type UrgencyLevel,
} from "../../domain/index";
import {
  GAP_STATUS_ORDER,
  formatDate,
  gapStatusLabel,
  humanLabel,
  type GapStatusFilter,
} from "../../components/opportunity-gap/gap-labels";
import { buildNeedGapViews } from "../../components/opportunity-gap/gap-view";
import NeedGapCard from "../../components/opportunity-gap/NeedGapCard";

export interface NeedsPageProps {
  dataset?: DomainDataset;
  now?: string;
}

const legendClass = "text-sm font-semibold text-slate-900";
const optionLabelClass =
  "flex min-h-11 items-center gap-2 text-sm text-slate-800";

function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export default function NeedsPage({ dataset, now }: NeedsPageProps) {
  if (dataset) {
    return <NeedsContent dataset={dataset} now={now} />;
  }
  return (
    <DatasetGate>
      {(data) => <NeedsContent dataset={data} now={now} />}
    </DatasetGate>
  );
}

function NeedsContent({
  dataset,
  now: nowProp,
}: {
  dataset: DomainDataset;
  now?: string;
}) {
  const now = nowProp ?? dataset.capturedAt;

  const [needFilters, setNeedFilters] = useState<NeedFilters>(
    () => createDefaultFilters().needs
  );
  const [crisisIds, setCrisisIds] = useState<string[]>([]);
  const [gapStatuses, setGapStatuses] = useState<GapStatusFilter[]>([]);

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

  const categoryOptions = useMemo(
    () =>
      NEED_CATEGORIES.filter((category) =>
        allViews.some((view) => view.need.category === category)
      ),
    [allViews]
  );

  const urgencyOptions = useMemo(
    () =>
      URGENCY_LEVELS.filter((level) =>
        allViews.some((view) => view.need.urgencyLevel === level)
      ),
    [allViews]
  );

  const phaseOptions = useMemo(
    () =>
      RESPONSE_PHASES.filter((phase) =>
        allViews.some((view) => view.need.responsePhase === phase)
      ),
    [allViews]
  );

  const views = useMemo(() => {
    const filteredNeedIds = new Set(
      applyNeedFilters(dataset.needs, needFilters).map((need) => need.id)
    );
    return allViews.filter(
      (view) =>
        filteredNeedIds.has(view.need.id) &&
        (crisisIds.length === 0 || crisisIds.includes(view.crisis.id)) &&
        (gapStatuses.length === 0 ||
          gapStatuses.includes(view.assessment.status as GapStatusFilter))
    );
  }, [allViews, crisisIds, dataset.needs, gapStatuses, needFilters]);

  function clearFilters() {
    setNeedFilters(createDefaultFilters().needs);
    setCrisisIds([]);
    setGapStatuses([]);
  }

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
                  onChange={() =>
                    setCrisisIds((prev) => toggleValue(prev, crisis.id))
                  }
                />
                <span>{crisis.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>Need category</legend>
          <div className="mt-2 space-y-1">
            {categoryOptions.map((category: NeedCategory) => (
              <label key={category} className={optionLabelClass}>
                <input
                  type="checkbox"
                  checked={needFilters.categories.includes(category)}
                  onChange={() =>
                    setNeedFilters((prev) => ({
                      ...prev,
                      categories: toggleValue(prev.categories, category),
                    }))
                  }
                />
                <span>{humanLabel(category)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>Urgency</legend>
          <div className="mt-2 space-y-1">
            {urgencyOptions.map((level: UrgencyLevel) => (
              <label key={level} className={optionLabelClass}>
                <input
                  type="checkbox"
                  checked={needFilters.urgencyLevels.includes(level)}
                  onChange={() =>
                    setNeedFilters((prev) => ({
                      ...prev,
                      urgencyLevels: toggleValue(prev.urgencyLevels, level),
                    }))
                  }
                />
                <span>{humanLabel(level)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={legendClass}>Response phase</legend>
          <div className="mt-2 space-y-1">
            {phaseOptions.map((phase: ResponsePhase) => (
              <label key={phase} className={optionLabelClass}>
                <input
                  type="checkbox"
                  checked={needFilters.responsePhases.includes(phase)}
                  onChange={() =>
                    setNeedFilters((prev) => ({
                      ...prev,
                      responsePhases: toggleValue(prev.responsePhases, phase),
                    }))
                  }
                />
                <span>{humanLabel(phase)}</span>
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
                  onChange={() =>
                    setGapStatuses((prev) => toggleValue(prev, status))
                  }
                />
                <span>{gapStatusLabel(status)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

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
            No needs match the selected filters. This does not mean there is no
            need — matching nothing here only means no need in this dataset
            matches these filters, or the evidence is insufficient to assess a
            gap.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-4 py-2 font-semibold text-white hover:bg-teal-900"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
