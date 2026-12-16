import { useCallback } from "react";
import {
  applyOpportunityDirectoryDiscoveryStateToSearchParams,
  createDefaultOpportunityDirectoryDiscoveryState,
  opportunityDirectoryDiscoveryStateFromSearchParams,
} from "../../domain/index";
import type {
  OpportunityStatus,
  OpportunityType,
  ParticipationMode,
} from "../../domain/index";
import {
  toggleValue,
  useShareableDiscoveryState,
} from "../useShareableDiscoveryState";

/**
 * URL-backed opportunity directory state (ticket 33): `q`, `type`, `mode`,
 * `status`, `crisis`, `organization`, `skill`, `location`. Text inputs
 * (search/skill/location) replace; toggles and selects push.
 */
export function useOpportunityDiscoveryState() {
  const { state, update } = useShareableDiscoveryState(
    opportunityDirectoryDiscoveryStateFromSearchParams,
    applyOpportunityDirectoryDiscoveryStateToSearchParams
  );

  const setSearchQuery = useCallback(
    (value: string) => update((s) => ({ ...s, searchQuery: value }), true),
    [update]
  );
  const setSkillQuery = useCallback(
    (value: string) => update((s) => ({ ...s, skillQuery: value }), true),
    [update]
  );
  const setLocationQuery = useCallback(
    (value: string) => update((s) => ({ ...s, locationQuery: value }), true),
    [update]
  );
  const toggleType = useCallback(
    (value: OpportunityType) =>
      update(
        (s) => ({
          ...s,
          opportunityTypes: toggleValue(s.opportunityTypes, value),
        }),
        false
      ),
    [update]
  );
  const toggleMode = useCallback(
    (value: ParticipationMode) =>
      update(
        (s) => ({
          ...s,
          participationModes: toggleValue(s.participationModes, value),
        }),
        false
      ),
    [update]
  );
  const toggleStatus = useCallback(
    (value: OpportunityStatus) =>
      update(
        (s) => ({ ...s, statuses: toggleValue(s.statuses, value) }),
        false
      ),
    [update]
  );
  const setCrisisId = useCallback(
    (value: string | null) => update((s) => ({ ...s, crisisId: value }), false),
    [update]
  );
  const setOrganizationId = useCallback(
    (value: string | null) =>
      update((s) => ({ ...s, organizationId: value }), false),
    [update]
  );
  const clearFilters = useCallback(
    () =>
      update(() => createDefaultOpportunityDirectoryDiscoveryState(), false),
    [update]
  );

  return {
    state,
    setSearchQuery,
    setSkillQuery,
    setLocationQuery,
    toggleType,
    toggleMode,
    toggleStatus,
    setCrisisId,
    setOrganizationId,
    clearFilters,
  };
}
