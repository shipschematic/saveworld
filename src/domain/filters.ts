import type {
  Crisis,
  Need,
  Opportunity,
  Organization,
  TrustAssessment,
} from "./schemas";
import type {
  CrisisCategory,
  CrisisStatus,
  NeedCategory,
  OpportunityType,
  OrganizationType,
  ParticipationMode,
  RegionId,
  ResponsePhase,
  TrustClassification,
  UrgencyLevel,
} from "./enums";
import { CRISIS_CATEGORIES, CRISIS_STATUSES, REGION_IDS } from "./enums";
import {
  getCurrentTrustAssessment,
  isTrustAssessmentExpired,
} from "./eligibility";
import {
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "./reference-instant";

/**
 * Shared filter + selected-crisis model (spec §4.3).
 *
 * The globe (ticket 03), map/directory (04), crisis profile (05), and
 * later surfaces all consume this one state shape so a selection made
 * in one place is the same selection everywhere. URL sync uses the
 * `crisis` search parameter holding a crisis slug/id.
 */

export interface CrisisFilters {
  categories: CrisisCategory[];
  statuses: CrisisStatus[];
  regionIds: RegionId[];
  countryCodes: string[];
}

export interface OrganizationFilters {
  trustClassifications: TrustClassification[];
  organizationTypes: OrganizationType[];
  focusAreas: NeedCategory[];
  regionIds: RegionId[];
}

export interface NeedFilters {
  categories: NeedCategory[];
  urgencyLevels: UrgencyLevel[];
  responsePhases: ResponsePhase[];
}

export interface OpportunityFilters {
  opportunityTypes: OpportunityType[];
  participationModes: ParticipationMode[];
  crisisId: string | null;
  skills: string[];
}

export type SelectedCrisisSource =
  "globe" | "map" | "directory" | "profile" | "url" | null;

export interface SelectedCrisisState {
  crisisId: string | null;
  source: SelectedCrisisSource;
}

export interface GlobalFilterState {
  crises: CrisisFilters;
  organizations: OrganizationFilters;
  needs: NeedFilters;
  opportunities: OpportunityFilters;
  searchQuery: string;
  selectedCrisis: SelectedCrisisState;
}

export function createDefaultFilters(): GlobalFilterState {
  return {
    crises: { categories: [], statuses: [], regionIds: [], countryCodes: [] },
    organizations: {
      trustClassifications: [],
      organizationTypes: [],
      focusAreas: [],
      regionIds: [],
    },
    needs: { categories: [], urgencyLevels: [], responsePhases: [] },
    opportunities: {
      opportunityTypes: [],
      participationModes: [],
      crisisId: null,
      skills: [],
    },
    searchQuery: "",
    selectedCrisis: { crisisId: null, source: null },
  };
}

export const CRISIS_SEARCH_PARAM = "crisis";

export function getSelectedCrisisIdFromSearchParams(
  params: URLSearchParams
): string | null {
  const value = params.get(CRISIS_SEARCH_PARAM);
  return value !== null && value.length > 0 ? value : null;
}

export function selectedCrisisFromSearchParams(
  params: URLSearchParams
): SelectedCrisisState {
  return {
    crisisId: getSelectedCrisisIdFromSearchParams(params),
    source: "url",
  };
}

export function selectCrisis(
  _state: SelectedCrisisState,
  crisisId: string,
  source: Exclude<SelectedCrisisSource, null>
): SelectedCrisisState {
  return { crisisId, source };
}

export function clearSelectedCrisis(
  _state: SelectedCrisisState
): SelectedCrisisState {
  return { crisisId: null, source: null };
}

/**
 * Shareable crisis discovery state (ticket 31): keyword, crisis filters,
 * the directory's opportunity/under-addressed derivations, and (via
 * `crisis`) selection, all carried in URL search params so the directory
 * and explore surfaces share one model and refresh/share/Back/Forward
 * restore the same view. Param model:
 *   q=<text> category=<csv> status=<csv> region=<csv> open=1 under=1
 * Multi-values are comma-separated enum values; invalid values are
 * ignored on parse and values are emitted in canonical enum order.
 * Country codes have no surface control, so they stay at the default.
 */
export const CRISIS_SEARCH_TEXT_PARAM = "q";
export const CRISIS_CATEGORY_SEARCH_PARAM = "category";
export const CRISIS_STATUS_SEARCH_PARAM = "status";
export const CRISIS_REGION_SEARCH_PARAM = "region";
export const CRISIS_OPEN_OPPORTUNITIES_SEARCH_PARAM = "open";
export const CRISIS_UNDER_ADDRESSED_SEARCH_PARAM = "under";

export interface CrisisDiscoveryState {
  filters: CrisisFilters;
  searchQuery: string;
  openOpportunitiesOnly: boolean;
  underAddressedOnly: boolean;
}

export function createDefaultCrisisDiscoveryState(): CrisisDiscoveryState {
  return {
    filters: createDefaultFilters().crises,
    searchQuery: "",
    openOpportunitiesOnly: false,
    underAddressedOnly: false,
  };
}

function parseEnumList<T extends string>(
  value: string | null,
  allowed: readonly T[]
): T[] {
  if (value === null) return [];
  const wanted = new Set(value.split(",").map((part) => part.trim()));
  return allowed.filter((entry) => wanted.has(entry));
}

/** Parse the shared discovery state from URL search params (invalid ignored). */
export function crisisDiscoveryStateFromSearchParams(
  params: URLSearchParams
): CrisisDiscoveryState {
  const defaults = createDefaultCrisisDiscoveryState();
  return {
    filters: {
      categories: parseEnumList(
        params.get(CRISIS_CATEGORY_SEARCH_PARAM),
        CRISIS_CATEGORIES
      ),
      statuses: parseEnumList(
        params.get(CRISIS_STATUS_SEARCH_PARAM),
        CRISIS_STATUSES
      ),
      regionIds: parseEnumList(
        params.get(CRISIS_REGION_SEARCH_PARAM),
        REGION_IDS
      ),
      countryCodes: defaults.filters.countryCodes,
    },
    searchQuery: params.get(CRISIS_SEARCH_TEXT_PARAM) ?? "",
    openOpportunitiesOnly:
      params.get(CRISIS_OPEN_OPPORTUNITIES_SEARCH_PARAM) === "1",
    underAddressedOnly: params.get(CRISIS_UNDER_ADDRESSED_SEARCH_PARAM) === "1",
  };
}

/**
 * Return a copy of `params` with discovery params set from `state`:
 * defaults are deleted (clean URLs), unrelated params (e.g. `crisis`
 * selection) are preserved.
 */
export function applyCrisisDiscoveryStateToSearchParams(
  params: URLSearchParams,
  state: CrisisDiscoveryState
): URLSearchParams {
  const next = new URLSearchParams(params);
  const setOrDelete = (name: string, value: string) => {
    if (value.length > 0) next.set(name, value);
    else next.delete(name);
  };
  setOrDelete(CRISIS_SEARCH_TEXT_PARAM, state.searchQuery.trim());
  setOrDelete(CRISIS_CATEGORY_SEARCH_PARAM, state.filters.categories.join(","));
  setOrDelete(CRISIS_STATUS_SEARCH_PARAM, state.filters.statuses.join(","));
  setOrDelete(CRISIS_REGION_SEARCH_PARAM, state.filters.regionIds.join(","));
  setOrDelete(
    CRISIS_OPEN_OPPORTUNITIES_SEARCH_PARAM,
    state.openOpportunitiesOnly ? "1" : ""
  );
  setOrDelete(
    CRISIS_UNDER_ADDRESSED_SEARCH_PARAM,
    state.underAddressedOnly ? "1" : ""
  );
  return next;
}

export interface CrisisDiscoveryHrefOptions {
  /**
   * Selection to write into the href: omitted preserves the source
   * selection, a string replaces it, `null` drops it.
   */
  crisisId?: string | null;
}

/**
 * Build an href to another discovery surface (globe, operational map,
 * directory, profile) carrying the shared ticket-31 discovery state --
 * keyword, category/status/region filters, open/under-addressed
 * narrowing and the `crisis` selection -- canonicalised through the same
 * state model, so invalid values and unrelated params are dropped and an
 * empty state yields a clean path. This is the continuity mechanism
 * (ticket 32): cross-surface links preserve/restore the shared URL state
 * instead of bypassing it.
 */
export function crisisDiscoveryHref(
  pathname: string,
  sourceParams: URLSearchParams,
  options: CrisisDiscoveryHrefOptions = {}
): string {
  const state = crisisDiscoveryStateFromSearchParams(sourceParams);
  const params = applyCrisisDiscoveryStateToSearchParams(
    new URLSearchParams(),
    state
  );
  const crisisId =
    options.crisisId === undefined
      ? sourceParams.get(CRISIS_SEARCH_PARAM)
      : options.crisisId;
  if (crisisId !== null && crisisId.length > 0) {
    params.set(CRISIS_SEARCH_PARAM, crisisId);
  }
  const query = params.toString();
  return query.length > 0 ? `${pathname}?${query}` : pathname;
}

/**
 * Href to a crisis profile: the slug is the canonical path identifier and
 * is also written as the `crisis` selection, with the source discovery
 * filters carried along.
 */
export function crisisProfileHref(
  slug: string,
  sourceParams: URLSearchParams
): string {
  return crisisDiscoveryHref(`/crises/${slug}`, sourceParams, {
    crisisId: slug,
  });
}

export function resolveSelectedCrisis<T extends Pick<Crisis, "id" | "slug">>(
  state: SelectedCrisisState,
  crises: readonly T[]
): T | null {
  if (state.crisisId === null) return null;
  return (
    crises.find((c) => c.id === state.crisisId || c.slug === state.crisisId) ??
    null
  );
}

type CrisisFilterable = Pick<
  Crisis,
  | "id"
  | "slug"
  | "name"
  | "description"
  | "category"
  | "status"
  | "regionIds"
  | "countries"
  | "publicationStatus"
>;

export function applyCrisisFilters<T extends CrisisFilterable>(
  crises: readonly T[],
  filters: CrisisFilters,
  searchQuery = ""
): T[] {
  const query = searchQuery.trim().toLowerCase();
  return crises.filter((crisis) => {
    if (crisis.publicationStatus !== "published") return false;
    if (
      filters.categories.length > 0 &&
      !filters.categories.includes(crisis.category)
    )
      return false;
    if (
      filters.statuses.length > 0 &&
      !filters.statuses.includes(crisis.status)
    )
      return false;
    if (
      filters.regionIds.length > 0 &&
      !crisis.regionIds.some((r) => filters.regionIds.includes(r))
    )
      return false;
    if (
      filters.countryCodes.length > 0 &&
      !crisis.countries.some((c) => filters.countryCodes.includes(c.code))
    )
      return false;
    if (query.length > 0) {
      const haystack =
        `${crisis.name} ${crisis.description} ${crisis.slug} ${crisis.id}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

type OrganizationFilterable = Pick<
  Organization,
  | "id"
  | "organizationType"
  | "focusAreas"
  | "geographicOperations"
  | "publicationStatus"
>;

export function applyOrganizationFilters<T extends OrganizationFilterable>(
  organizations: readonly T[],
  filters: OrganizationFilters,
  assessments?: readonly TrustAssessment[],
  now?: ReferenceInstantInput
): T[] {
  const referenceInstant = resolveReferenceInstant(now);
  return organizations.filter((org) => {
    if (org.publicationStatus !== "published") return false;
    if (
      filters.organizationTypes.length > 0 &&
      !filters.organizationTypes.includes(org.organizationType)
    )
      return false;
    if (
      filters.focusAreas.length > 0 &&
      !org.focusAreas.some((f) => filters.focusAreas.includes(f))
    )
      return false;
    if (
      filters.regionIds.length > 0 &&
      !org.geographicOperations.some((r) => filters.regionIds.includes(r))
    )
      return false;
    if (filters.trustClassifications.length > 0) {
      // Fail closed: without assessment records no organization can be
      // shown as having a trust classification. An expired current
      // assessment likewise matches no trust filter — the same
      // expiry-aware rule TrustBadge and donation eligibility apply,
      // so the directory never presents expired trust as current.
      if (assessments === undefined) return false;
      const current = getCurrentTrustAssessment(org, assessments);
      if (
        current === null ||
        isTrustAssessmentExpired(current, referenceInstant)
      ) {
        return false;
      }
      if (!filters.trustClassifications.includes(current.classification)) {
        return false;
      }
    }
    return true;
  });
}

type NeedFilterable = Pick<Need, "category" | "urgencyLevel" | "responsePhase">;

export function applyNeedFilters<T extends NeedFilterable>(
  needs: readonly T[],
  filters: NeedFilters
): T[] {
  return needs.filter((need) => {
    if (
      filters.categories.length > 0 &&
      !filters.categories.includes(need.category)
    )
      return false;
    if (
      filters.urgencyLevels.length > 0 &&
      !filters.urgencyLevels.includes(need.urgencyLevel)
    )
      return false;
    if (
      filters.responsePhases.length > 0 &&
      !filters.responsePhases.includes(need.responsePhase)
    )
      return false;
    return true;
  });
}

type OpportunityFilterable = Pick<
  Opportunity,
  "opportunityType" | "participationMode" | "crisisId" | "skills" | "status"
>;

export function applyOpportunityFilters<T extends OpportunityFilterable>(
  opportunities: readonly T[],
  filters: OpportunityFilters
): T[] {
  const wantedSkills = filters.skills
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return opportunities.filter((opp) => {
    if (opp.status !== "open") return false;
    if (
      filters.opportunityTypes.length > 0 &&
      !filters.opportunityTypes.includes(opp.opportunityType)
    )
      return false;
    if (
      filters.participationModes.length > 0 &&
      !filters.participationModes.includes(opp.participationMode)
    )
      return false;
    if (filters.crisisId !== null && opp.crisisId !== filters.crisisId)
      return false;
    if (wantedSkills.length > 0) {
      const skillText = opp.skills.join(" ").toLowerCase();
      if (!wantedSkills.every((skill) => skillText.includes(skill)))
        return false;
    }
    return true;
  });
}
