import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CRISIS_SEARCH_PARAM,
  applyCrisisDiscoveryStateToSearchParams,
  createDefaultCrisisDiscoveryState,
  crisisDiscoveryStateFromSearchParams,
  selectedCrisisFromSearchParams,
} from "../../domain/index";
import type {
  CrisisCategory,
  CrisisDiscoveryState,
  CrisisStatus,
  RegionId,
  SelectedCrisisState,
} from "../../domain/index";

/**
 * Shared URL-backed crisis discovery state (ticket 31): keyword,
 * category/status/region filters, open-opportunity and under-addressed
 * narrowing, and crisis selection — one model for the directory and
 * explore surfaces, carried in URL search params (domain filters.ts).
 *
 * History semantics: text typing replaces the current entry (no history
 * entry per keystroke); toggles, clear-filters and selection push a new
 * entry, so Back/Forward restores prior filter/selection states.
 */
function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

export function useCrisisDiscoveryState() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Selection (`crisis`) is not part of the discovery state. Keying the
  // parse on the discovery params only keeps the same state object when
  // the user selects a crisis, so the directory filter result and the
  // map's crisis list keep their identity instead of being rebuilt.
  const discoveryKey = useMemo(() => {
    const params = new URLSearchParams(searchParams);
    params.delete(CRISIS_SEARCH_PARAM);
    return params.toString();
  }, [searchParams]);

  const discoveryState: CrisisDiscoveryState = useMemo(
    () =>
      crisisDiscoveryStateFromSearchParams(new URLSearchParams(discoveryKey)),
    [discoveryKey]
  );

  const selectedState: SelectedCrisisState = useMemo(
    () => selectedCrisisFromSearchParams(new URLSearchParams(searchParams)),
    [searchParams]
  );

  const updateDiscovery = useCallback(
    (
      mutate: (state: CrisisDiscoveryState) => CrisisDiscoveryState,
      replace: boolean
    ) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          return applyCrisisDiscoveryStateToSearchParams(
            params,
            mutate(crisisDiscoveryStateFromSearchParams(params))
          );
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  const setSearchQuery = useCallback(
    (value: string) =>
      updateDiscovery((state) => ({ ...state, searchQuery: value }), true),
    [updateDiscovery]
  );

  const toggleCategory = useCallback(
    (category: CrisisCategory) =>
      updateDiscovery(
        (state) => ({
          ...state,
          filters: {
            ...state.filters,
            categories: toggleValue(state.filters.categories, category),
          },
        }),
        false
      ),
    [updateDiscovery]
  );

  const toggleStatus = useCallback(
    (status: CrisisStatus) =>
      updateDiscovery(
        (state) => ({
          ...state,
          filters: {
            ...state.filters,
            statuses: toggleValue(state.filters.statuses, status),
          },
        }),
        false
      ),
    [updateDiscovery]
  );

  const toggleRegion = useCallback(
    (region: RegionId) =>
      updateDiscovery(
        (state) => ({
          ...state,
          filters: {
            ...state.filters,
            regionIds: toggleValue(state.filters.regionIds, region),
          },
        }),
        false
      ),
    [updateDiscovery]
  );

  const setOpenOpportunitiesOnly = useCallback(
    (value: boolean) =>
      updateDiscovery(
        (state) => ({ ...state, openOpportunitiesOnly: value }),
        false
      ),
    [updateDiscovery]
  );

  const setUnderAddressedOnly = useCallback(
    (value: boolean) =>
      updateDiscovery(
        (state) => ({ ...state, underAddressedOnly: value }),
        false
      ),
    [updateDiscovery]
  );

  const clearFilters = useCallback(
    () => updateDiscovery(() => createDefaultCrisisDiscoveryState(), false),
    [updateDiscovery]
  );

  /** Write the shared `crisis` selection param (slug), pushing history. */
  const writeSelectedCrisisId = useCallback(
    (crisisId: string | null) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (crisisId === null || crisisId.length === 0) {
            params.delete(CRISIS_SEARCH_PARAM);
          } else {
            params.set(CRISIS_SEARCH_PARAM, crisisId);
          }
          return params;
        },
        { replace: false }
      );
    },
    [setSearchParams]
  );

  const currentSearchParams = useMemo(
    () => new URLSearchParams(searchParams),
    [searchParams]
  );

  return {
    discoveryState,
    selectedState,
    currentSearchParams,
    setSearchQuery,
    toggleCategory,
    toggleStatus,
    toggleRegion,
    setOpenOpportunitiesOnly,
    setUnderAddressedOnly,
    clearFilters,
    writeSelectedCrisisId,
  };
}
