import {
  CRISIS_CATEGORIES,
  CRISIS_STATUSES,
  REGION_IDS,
} from "../../domain/index";
import type {
  CrisisCategory,
  CrisisFilters as CrisisFilterValues,
  CrisisStatus,
  RegionId,
} from "../../domain/index";
import { CATEGORY_LABELS, REGION_LABELS, STATUS_LABELS } from "./labels";

/**
 * Directory filters. Category/status/region write into the shared
 * domain `CrisisFilters` model; opportunity availability and
 * under-addressed state are ticket-04 directory derivations (see
 * directory.ts). All controls are native inputs: fully keyboard
 * operable with no map or WebGL required.
 */

export interface CrisisFiltersProps {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  crisisFilters: CrisisFilterValues;
  onToggleCategory: (category: CrisisCategory) => void;
  onToggleStatus: (status: CrisisStatus) => void;
  onToggleRegion: (region: RegionId) => void;
  openOpportunitiesOnly: boolean;
  onOpenOpportunitiesOnlyChange: (value: boolean) => void;
  underAddressedOnly: boolean;
  onUnderAddressedOnlyChange: (value: boolean) => void;
  onClear: () => void;
}

const checkboxClass =
  "mt-0.5 h-5 w-5 shrink-0 rounded border-slate-400 accent-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary";
// Ticket 40 (#39 follow-up): the label row is the touch target and must
// meet the 44px convention (min-h-11); the visible checkbox glyph stays
// a symbolic 20px, matching the map-marker hit-area/visual split.
const labelClass =
  "flex min-h-11 items-center gap-2 text-base text-body-strong";

export default function CrisisFilters({
  searchQuery,
  onSearchQueryChange,
  crisisFilters,
  onToggleCategory,
  onToggleStatus,
  onToggleRegion,
  openOpportunitiesOnly,
  onOpenOpportunitiesOnlyChange,
  underAddressedOnly,
  onUnderAddressedOnlyChange,
  onClear,
}: CrisisFiltersProps) {
  return (
    <form
      aria-label="Filter crises"
      onSubmit={(event) => event.preventDefault()}
      className="space-y-5 rounded-lg border border-line-strong bg-neutral-bg p-5"
    >
      <div>
        <label
          htmlFor="crisis-search"
          className="block text-base font-semibold text-ink-soft"
        >
          Search crises
        </label>
        <input
          id="crisis-search"
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder="Name or keyword, e.g. Sudan"
          className="mt-2 min-h-11 w-full max-w-md rounded-md border border-slate-400 bg-surface px-3 py-2 text-base text-ink-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </div>

      <fieldset>
        <legend className="text-base font-semibold text-ink-soft">
          Category
        </legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {CRISIS_CATEGORIES.map((category) => (
            <label key={category} className={labelClass}>
              <input
                type="checkbox"
                className={checkboxClass}
                checked={crisisFilters.categories.includes(category)}
                onChange={() => onToggleCategory(category)}
              />
              {CATEGORY_LABELS[category]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-base font-semibold text-ink-soft">
          Crisis status
        </legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {CRISIS_STATUSES.map((status) => (
            <label key={status} className={labelClass}>
              <input
                type="checkbox"
                className={checkboxClass}
                checked={crisisFilters.statuses.includes(status)}
                onChange={() => onToggleStatus(status)}
              />
              {STATUS_LABELS[status]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-base font-semibold text-ink-soft">
          Region
        </legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {REGION_IDS.map((region) => (
            <label key={region} className={labelClass}>
              <input
                type="checkbox"
                className={checkboxClass}
                checked={crisisFilters.regionIds.includes(region)}
                onChange={() => onToggleRegion(region)}
              />
              {REGION_LABELS[region]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-base font-semibold text-ink-soft">
          Opportunities and response
        </legend>
        <div className="mt-2 space-y-2">
          <label className={labelClass}>
            <input
              type="checkbox"
              className={checkboxClass}
              checked={openOpportunitiesOnly}
              onChange={(event) =>
                onOpenOpportunitiesOnlyChange(event.target.checked)
              }
            />
            Only crises with open opportunities
          </label>
          <label className={labelClass}>
            <input
              type="checkbox"
              className={checkboxClass}
              checked={underAddressedOnly}
              onChange={(event) =>
                onUnderAddressedOnlyChange(event.target.checked)
              }
            />
            Only under-addressed crises
          </label>
        </div>
        <p className="mt-2 max-w-prose text-sm text-body">
          Under-addressed requires documented unmet-need evidence from the
          domain opportunity-gap assessment. Where evidence is unknown the
          assessment is insufficient evidence — never an invented gap, and
          unknown is not zero.
        </p>
      </fieldset>

      <button
        type="button"
        onClick={onClear}
        className="inline-flex min-h-11 items-center rounded-md bg-surface px-4 py-2 font-semibold text-primary-deep ring-1 ring-primary hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Clear filters
      </button>
    </form>
  );
}
