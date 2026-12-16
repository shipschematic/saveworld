import type {
  Crisis,
  Need,
  Opportunity,
  Organization,
  TrustAssessment,
} from "./schemas";
import type {
  AppealType,
  CrisisCategory,
  CrisisStatus,
  NeedCategory,
  OpportunityStatus,
  OpportunityType,
  OrganizationType,
  ParticipationMode,
  RegionId,
  ResponsePhase,
  TrustClassification,
  UrgencyLevel,
} from "./enums";
import {
  APPEAL_TYPES,
  CRISIS_CATEGORIES,
  CRISIS_STATUSES,
  NEED_CATEGORIES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  ORGANIZATION_TYPES,
  PARTICIPATION_MODES,
  REGION_IDS,
  RESPONSE_PHASES,
  TRUST_CLASSIFICATIONS,
  URGENCY_LEVELS,
} from "./enums";
import {
  OPPORTUNITY_GAP_STATUSES,
  type OpportunityGapStatus,
} from "./opportunity-gap";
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

/**
 * Shareable discovery state for the remaining directories (ticket 33),
 * extending the ticket-31 crisis model comparably. One param vocabulary
 * per route: q=<text> plus comma-separated enum facets emitted in
 * canonical enum order; invalid values are ignored on parse and deduped.
 * Defaults are deleted from the URL (clean URLs). Two surfaces have
 * non-empty defaults (donate appeal/trust, opportunity status): there an
 * absent param means the default and a present-but-empty param is an
 * explicit empty selection, so `appeal=` / `status=` survive serialization.
 * Entity ids (crisis/organization) are opaque strings: single-id params
 * and the needs crisis list carry no dataset knowledge in this pure layer.
 */
function setOrDeleteParam(next: URLSearchParams, name: string, value: string) {
  if (value.length > 0) next.set(name, value);
  else next.delete(name);
}

/** Text params keep the raw typed value (a trailing space while typing a
 * multi-word query must survive); all-whitespace deletes the param. */
function setTextParam(next: URLSearchParams, name: string, value: string) {
  if (value.trim().length > 0) next.set(name, value);
  else next.delete(name);
}

function canonicalEnumList<T extends string>(
  values: readonly T[],
  allowed: readonly T[]
): T[] {
  return allowed.filter((entry) => values.includes(entry));
}

function sameEnumValues<T extends string>(
  values: readonly T[],
  defaults: readonly T[],
  allowed: readonly T[]
): boolean {
  const a = canonicalEnumList(values, allowed);
  const b = canonicalEnumList(defaults, allowed);
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function parseEnumListWithDefault<T extends string>(
  params: URLSearchParams,
  name: string,
  allowed: readonly T[],
  defaults: readonly T[]
): T[] {
  const value = params.get(name);
  return value === null ? [...defaults] : parseEnumList(value, allowed);
}

function setEnumParam<T extends string>(
  next: URLSearchParams,
  name: string,
  values: readonly T[],
  allowed: readonly T[],
  defaults: readonly T[] | null
) {
  if (defaults !== null && sameEnumValues(values, defaults, allowed)) {
    next.delete(name);
  } else {
    next.set(name, canonicalEnumList(values, allowed).join(","));
  }
}

/** Comma-separated opaque ids: trimmed, empties dropped, deduped in order. */
function parseIdList(value: string | null): string[] {
  if (value === null) return [];
  const seen = new Set<string>();
  for (const part of value.split(",")) {
    const id = part.trim();
    if (id.length > 0) seen.add(id);
  }
  return [...seen];
}

function parseSingleIdParam(params: URLSearchParams, name: string): string {
  return params.get(name)?.trim() ?? "";
}

/** Organizations directory: q, trust, type, focus, region. */
export const ORGANIZATION_SEARCH_TEXT_PARAM = "q";
export const ORGANIZATION_TRUST_PARAM = "trust";
export const ORGANIZATION_TYPE_PARAM = "type";
export const ORGANIZATION_FOCUS_PARAM = "focus";
export const ORGANIZATION_REGION_PARAM = "region";

export interface OrganizationDiscoveryState {
  filters: OrganizationFilters;
  searchQuery: string;
}

export function createDefaultOrganizationDiscoveryState(): OrganizationDiscoveryState {
  return { filters: createDefaultFilters().organizations, searchQuery: "" };
}

export function organizationDiscoveryStateFromSearchParams(
  params: URLSearchParams
): OrganizationDiscoveryState {
  return {
    filters: {
      trustClassifications: parseEnumList(
        params.get(ORGANIZATION_TRUST_PARAM),
        TRUST_CLASSIFICATIONS
      ),
      organizationTypes: parseEnumList(
        params.get(ORGANIZATION_TYPE_PARAM),
        ORGANIZATION_TYPES
      ),
      focusAreas: parseEnumList(
        params.get(ORGANIZATION_FOCUS_PARAM),
        NEED_CATEGORIES
      ),
      regionIds: parseEnumList(
        params.get(ORGANIZATION_REGION_PARAM),
        REGION_IDS
      ),
    },
    searchQuery: params.get(ORGANIZATION_SEARCH_TEXT_PARAM) ?? "",
  };
}

export function applyOrganizationDiscoveryStateToSearchParams(
  params: URLSearchParams,
  state: OrganizationDiscoveryState
): URLSearchParams {
  const next = new URLSearchParams(params);
  setTextParam(next, ORGANIZATION_SEARCH_TEXT_PARAM, state.searchQuery);
  setEnumParam(
    next,
    ORGANIZATION_TRUST_PARAM,
    state.filters.trustClassifications,
    TRUST_CLASSIFICATIONS,
    []
  );
  setEnumParam(
    next,
    ORGANIZATION_TYPE_PARAM,
    state.filters.organizationTypes,
    ORGANIZATION_TYPES,
    []
  );
  setEnumParam(
    next,
    ORGANIZATION_FOCUS_PARAM,
    state.filters.focusAreas,
    NEED_CATEGORIES,
    []
  );
  setEnumParam(
    next,
    ORGANIZATION_REGION_PARAM,
    state.filters.regionIds,
    REGION_IDS,
    []
  );
  return next;
}

/** Needs directory: category, urgency, phase, crisis (id list), gap. */
export const NEED_CATEGORY_PARAM = "category";
export const NEED_URGENCY_PARAM = "urgency";
export const NEED_PHASE_PARAM = "phase";
export const NEED_CRISIS_PARAM = "crisis";
export const NEED_GAP_PARAM = "gap";

export interface NeedDiscoveryState {
  filters: NeedFilters;
  crisisIds: string[];
  gapStatuses: OpportunityGapStatus[];
}

export function createDefaultNeedDiscoveryState(): NeedDiscoveryState {
  return {
    filters: createDefaultFilters().needs,
    crisisIds: [],
    gapStatuses: [],
  };
}

export function needDiscoveryStateFromSearchParams(
  params: URLSearchParams
): NeedDiscoveryState {
  return {
    filters: {
      categories: parseEnumList(
        params.get(NEED_CATEGORY_PARAM),
        NEED_CATEGORIES
      ),
      urgencyLevels: parseEnumList(
        params.get(NEED_URGENCY_PARAM),
        URGENCY_LEVELS
      ),
      responsePhases: parseEnumList(
        params.get(NEED_PHASE_PARAM),
        RESPONSE_PHASES
      ),
    },
    crisisIds: parseIdList(params.get(NEED_CRISIS_PARAM)),
    gapStatuses: parseEnumList(
      params.get(NEED_GAP_PARAM),
      OPPORTUNITY_GAP_STATUSES
    ),
  };
}

export function applyNeedDiscoveryStateToSearchParams(
  params: URLSearchParams,
  state: NeedDiscoveryState
): URLSearchParams {
  const next = new URLSearchParams(params);
  setEnumParam(
    next,
    NEED_CATEGORY_PARAM,
    state.filters.categories,
    NEED_CATEGORIES,
    []
  );
  setEnumParam(
    next,
    NEED_URGENCY_PARAM,
    state.filters.urgencyLevels,
    URGENCY_LEVELS,
    []
  );
  setEnumParam(
    next,
    NEED_PHASE_PARAM,
    state.filters.responsePhases,
    RESPONSE_PHASES,
    []
  );
  setOrDeleteParam(next, NEED_CRISIS_PARAM, state.crisisIds.join(","));
  setEnumParam(
    next,
    NEED_GAP_PARAM,
    state.gapStatuses,
    OPPORTUNITY_GAP_STATUSES,
    []
  );
  return next;
}

/** Donate directory: q, crisis, organization, appeal, trust. */
export const DONATION_SEARCH_TEXT_PARAM = "q";
export const DONATION_CRISIS_PARAM = "crisis";
export const DONATION_ORGANIZATION_PARAM = "organization";
export const DONATION_APPEAL_TYPE_PARAM = "appeal";
export const DONATION_TRUST_PARAM = "trust";

export const DEFAULT_DONATION_TRUST_CLASSIFICATIONS: TrustClassification[] = [
  "VERIFIED",
  "REVIEWED",
];

export interface DonationDiscoveryState {
  searchQuery: string;
  /** Crisis id, or "" for all crises. */
  crisisId: string;
  /** Organization id, or "" for all organizations. */
  organizationId: string;
  appealTypes: AppealType[];
  trustClassifications: TrustClassification[];
}

export function createDefaultDonationDiscoveryState(): DonationDiscoveryState {
  return {
    searchQuery: "",
    crisisId: "",
    organizationId: "",
    appealTypes: [...APPEAL_TYPES],
    trustClassifications: [...DEFAULT_DONATION_TRUST_CLASSIFICATIONS],
  };
}

export function donationDiscoveryStateFromSearchParams(
  params: URLSearchParams
): DonationDiscoveryState {
  const defaults = createDefaultDonationDiscoveryState();
  return {
    searchQuery: params.get(DONATION_SEARCH_TEXT_PARAM) ?? "",
    crisisId: parseSingleIdParam(params, DONATION_CRISIS_PARAM),
    organizationId: parseSingleIdParam(params, DONATION_ORGANIZATION_PARAM),
    appealTypes: parseEnumListWithDefault(
      params,
      DONATION_APPEAL_TYPE_PARAM,
      APPEAL_TYPES,
      defaults.appealTypes
    ),
    trustClassifications: parseEnumListWithDefault(
      params,
      DONATION_TRUST_PARAM,
      TRUST_CLASSIFICATIONS,
      defaults.trustClassifications
    ),
  };
}

export function applyDonationDiscoveryStateToSearchParams(
  params: URLSearchParams,
  state: DonationDiscoveryState
): URLSearchParams {
  const next = new URLSearchParams(params);
  const defaults = createDefaultDonationDiscoveryState();
  setTextParam(next, DONATION_SEARCH_TEXT_PARAM, state.searchQuery);
  setOrDeleteParam(next, DONATION_CRISIS_PARAM, state.crisisId.trim());
  setOrDeleteParam(
    next,
    DONATION_ORGANIZATION_PARAM,
    state.organizationId.trim()
  );
  setEnumParam(
    next,
    DONATION_APPEAL_TYPE_PARAM,
    state.appealTypes,
    APPEAL_TYPES,
    defaults.appealTypes
  );
  setEnumParam(
    next,
    DONATION_TRUST_PARAM,
    state.trustClassifications,
    TRUST_CLASSIFICATIONS,
    defaults.trustClassifications
  );
  return next;
}

/** Opportunities directory: q, type, mode, status, crisis, organization, skill, location. */
export const OPPORTUNITY_SEARCH_TEXT_PARAM = "q";
export const OPPORTUNITY_TYPE_PARAM = "type";
export const OPPORTUNITY_MODE_PARAM = "mode";
export const OPPORTUNITY_STATUS_PARAM = "status";
export const OPPORTUNITY_CRISIS_PARAM = "crisis";
export const OPPORTUNITY_ORGANIZATION_PARAM = "organization";
export const OPPORTUNITY_SKILL_PARAM = "skill";
export const OPPORTUNITY_LOCATION_PARAM = "location";

export const DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES: OpportunityStatus[] = [
  "open",
];

export interface OpportunityDirectoryDiscoveryState {
  opportunityTypes: OpportunityType[];
  participationModes: ParticipationMode[];
  statuses: OpportunityStatus[];
  crisisId: string | null;
  organizationId: string | null;
  searchQuery: string;
  skillQuery: string;
  locationQuery: string;
}

export function createDefaultOpportunityDirectoryDiscoveryState(): OpportunityDirectoryDiscoveryState {
  return {
    opportunityTypes: [],
    participationModes: [],
    statuses: [...DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES],
    crisisId: null,
    organizationId: null,
    searchQuery: "",
    skillQuery: "",
    locationQuery: "",
  };
}

export function opportunityDirectoryDiscoveryStateFromSearchParams(
  params: URLSearchParams
): OpportunityDirectoryDiscoveryState {
  const crisisId = parseSingleIdParam(params, OPPORTUNITY_CRISIS_PARAM);
  const organizationId = parseSingleIdParam(
    params,
    OPPORTUNITY_ORGANIZATION_PARAM
  );
  return {
    opportunityTypes: parseEnumList(
      params.get(OPPORTUNITY_TYPE_PARAM),
      OPPORTUNITY_TYPES
    ),
    participationModes: parseEnumList(
      params.get(OPPORTUNITY_MODE_PARAM),
      PARTICIPATION_MODES
    ),
    statuses: parseEnumListWithDefault(
      params,
      OPPORTUNITY_STATUS_PARAM,
      OPPORTUNITY_STATUSES,
      DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES
    ),
    crisisId: crisisId.length > 0 ? crisisId : null,
    organizationId: organizationId.length > 0 ? organizationId : null,
    searchQuery: params.get(OPPORTUNITY_SEARCH_TEXT_PARAM) ?? "",
    skillQuery: params.get(OPPORTUNITY_SKILL_PARAM) ?? "",
    locationQuery: params.get(OPPORTUNITY_LOCATION_PARAM) ?? "",
  };
}

export function applyOpportunityDirectoryDiscoveryStateToSearchParams(
  params: URLSearchParams,
  state: OpportunityDirectoryDiscoveryState
): URLSearchParams {
  const next = new URLSearchParams(params);
  setTextParam(next, OPPORTUNITY_SEARCH_TEXT_PARAM, state.searchQuery);
  setEnumParam(
    next,
    OPPORTUNITY_TYPE_PARAM,
    state.opportunityTypes,
    OPPORTUNITY_TYPES,
    []
  );
  setEnumParam(
    next,
    OPPORTUNITY_MODE_PARAM,
    state.participationModes,
    PARTICIPATION_MODES,
    []
  );
  setEnumParam(
    next,
    OPPORTUNITY_STATUS_PARAM,
    state.statuses,
    OPPORTUNITY_STATUSES,
    DEFAULT_OPPORTUNITY_DIRECTORY_STATUSES
  );
  setOrDeleteParam(next, OPPORTUNITY_CRISIS_PARAM, state.crisisId ?? "");
  setOrDeleteParam(
    next,
    OPPORTUNITY_ORGANIZATION_PARAM,
    state.organizationId ?? ""
  );
  setTextParam(next, OPPORTUNITY_SKILL_PARAM, state.skillQuery);
  setTextParam(next, OPPORTUNITY_LOCATION_PARAM, state.locationQuery);
  return next;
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
