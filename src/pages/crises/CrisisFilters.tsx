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
import { secondaryButtonClass } from "../../components/primitives/typography";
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

const inputClass =
  "mt-2 min-h-11 w-full rounded-md border border-line-strong bg-surface-raised px-3 py-2 text-base text-ink placeholder:text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const checkboxClass =
  "size-5 shrink-0 rounded border-line-strong accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
// Ticket 40 (#39 follow-up): the label row is the touch target and must
// meet the 44px convention (min-h-11); the visible checkbox glyph stays
// a symbolic 20px, matching the map-marker hit-area/visual split.
const labelClass =
  "flex min-h-11 items-center gap-2.5 text-sm text-body-strong";
const legendClass = "eyebrow";
const groupClass = "mt-3 flex flex-wrap gap-x-5 gap-y-1";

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
      className="space-y-6"
    >
      <div>
        <label htmlFor="crisis-search" className={legendClass}>
          Search crises
        </label>
        <input
          id="crisis-search"
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder="Name or keyword, e.g. Sudan"
          className={inputClass}
        />
      </div>

      <fieldset>
        <legend className={legendClass}>Category</legend>
        <div className={groupClass}>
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
        <legend className={legendClass}>Crisis status</legend>
        <div className={groupClass}>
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
        <legend className={legendClass}>Region</legend>
        <div className={groupClass}>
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
        <legend className={legendClass}>Opportunities and response</legend>
        <div className="mt-2 space-y-1">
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
        <p className="mt-3 text-meta leading-relaxed text-body">
          Under-addressed requires documented unmet-need evidence from the
          domain opportunity-gap assessment. Where evidence is unknown the
          assessment is insufficient evidence — never an invented gap, and
          unknown is not zero.
        </p>
      </fieldset>

      <button type="button" onClick={onClear} className={secondaryButtonClass}>
        Clear filters
      </button>
    </form>
  );
}
