import { useCallback } from "react";
import {
  applyNeedDiscoveryStateToSearchParams,
  createDefaultNeedDiscoveryState,
  needDiscoveryStateFromSearchParams,
} from "../../domain/index";
import type {
  NeedCategory,
  OpportunityGapStatus,
  ResponsePhase,
  UrgencyLevel,
} from "../../domain/index";
import {
  toggleValue,
  useShareableDiscoveryState,
} from "../useShareableDiscoveryState";

/** URL-backed needs discovery state (ticket 33): `category`, `urgency`, `phase`, `crisis`, `gap`. */
export function useNeedDiscoveryState() {
  const { state, update } = useShareableDiscoveryState(
    needDiscoveryStateFromSearchParams,
    applyNeedDiscoveryStateToSearchParams
  );

  const toggleCategory = useCallback(
    (value: NeedCategory) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            categories: toggleValue(s.filters.categories, value),
          },
        }),
        false
      ),
    [update]
  );
  const toggleUrgency = useCallback(
    (value: UrgencyLevel) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            urgencyLevels: toggleValue(s.filters.urgencyLevels, value),
          },
        }),
        false
      ),
    [update]
  );
  const togglePhase = useCallback(
    (value: ResponsePhase) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            responsePhases: toggleValue(s.filters.responsePhases, value),
          },
        }),
        false
      ),
    [update]
  );
  const toggleCrisis = useCallback(
    (value: string) =>
      update(
        (s) => ({ ...s, crisisIds: toggleValue(s.crisisIds, value) }),
        false
      ),
    [update]
  );
  const toggleGap = useCallback(
    (value: OpportunityGapStatus) =>
      update(
        (s) => ({ ...s, gapStatuses: toggleValue(s.gapStatuses, value) }),
        false
      ),
    [update]
  );
  const clearFilters = useCallback(
    () => update(() => createDefaultNeedDiscoveryState(), false),
    [update]
  );

  return {
    state,
    toggleCategory,
    toggleUrgency,
    togglePhase,
    toggleCrisis,
    toggleGap,
    clearFilters,
  };
}
