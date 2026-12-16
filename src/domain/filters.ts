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
import {
  getCurrentTrustAssessment,
  isTrustAssessmentExpired,
} from "./eligibility";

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
  now: Date = new Date()
): T[] {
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
      if (current === null || isTrustAssessmentExpired(current, now)) {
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
