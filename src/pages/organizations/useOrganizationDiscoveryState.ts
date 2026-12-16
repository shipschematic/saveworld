import { useCallback } from "react";
import {
  applyOrganizationDiscoveryStateToSearchParams,
  createDefaultOrganizationDiscoveryState,
  organizationDiscoveryStateFromSearchParams,
} from "../../domain/index";
import type {
  NeedCategory,
  OrganizationType,
  RegionId,
  TrustClassification,
} from "../../domain/index";
import {
  toggleValue,
  useShareableDiscoveryState,
} from "../useShareableDiscoveryState";

/** URL-backed organization discovery state (ticket 33): `q`, `trust`, `type`, `focus`, `region`. */
export function useOrganizationDiscoveryState() {
  const { state, update } = useShareableDiscoveryState(
    organizationDiscoveryStateFromSearchParams,
    applyOrganizationDiscoveryStateToSearchParams
  );

  const setSearchQuery = useCallback(
    (value: string) => update((s) => ({ ...s, searchQuery: value }), true),
    [update]
  );
  const toggleTrust = useCallback(
    (value: TrustClassification) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            trustClassifications: toggleValue(
              s.filters.trustClassifications,
              value
            ),
          },
        }),
        false
      ),
    [update]
  );
  const toggleType = useCallback(
    (value: OrganizationType) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            organizationTypes: toggleValue(s.filters.organizationTypes, value),
          },
        }),
        false
      ),
    [update]
  );
  const toggleFocus = useCallback(
    (value: NeedCategory) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            focusAreas: toggleValue(s.filters.focusAreas, value),
          },
        }),
        false
      ),
    [update]
  );
  const toggleRegion = useCallback(
    (value: RegionId) =>
      update(
        (s) => ({
          ...s,
          filters: {
            ...s.filters,
            regionIds: toggleValue(s.filters.regionIds, value),
          },
        }),
        false
      ),
    [update]
  );
  const clearFilters = useCallback(
    () => update(() => createDefaultOrganizationDiscoveryState(), false),
    [update]
  );

  return {
    state,
    setSearchQuery,
    toggleTrust,
    toggleType,
    toggleFocus,
    toggleRegion,
    clearFilters,
  };
}
