import { useCallback } from "react";
import {
  applyDonationDiscoveryStateToSearchParams,
  createDefaultDonationDiscoveryState,
  donationDiscoveryStateFromSearchParams,
} from "../../domain/index";
import type { AppealType, TrustClassification } from "../../domain/index";
import {
  toggleValue,
  useShareableDiscoveryState,
} from "../useShareableDiscoveryState";

/** URL-backed donation discovery state (ticket 33): `q`, `crisis`, `organization`, `appeal`, `trust`. */
export function useDonationDiscoveryState() {
  const { state, update } = useShareableDiscoveryState(
    donationDiscoveryStateFromSearchParams,
    applyDonationDiscoveryStateToSearchParams
  );

  const setSearchQuery = useCallback(
    (value: string) => update((s) => ({ ...s, searchQuery: value }), true),
    [update]
  );
  const setCrisisId = useCallback(
    (value: string) => update((s) => ({ ...s, crisisId: value }), false),
    [update]
  );
  const setOrganizationId = useCallback(
    (value: string) => update((s) => ({ ...s, organizationId: value }), false),
    [update]
  );
  const toggleAppealType = useCallback(
    (value: AppealType) =>
      update(
        (s) => ({ ...s, appealTypes: toggleValue(s.appealTypes, value) }),
        false
      ),
    [update]
  );
  const toggleTrust = useCallback(
    (value: TrustClassification) =>
      update(
        (s) => ({
          ...s,
          trustClassifications: toggleValue(s.trustClassifications, value),
        }),
        false
      ),
    [update]
  );
  const clearFilters = useCallback(
    () => update(() => createDefaultDonationDiscoveryState(), false),
    [update]
  );

  return {
    state,
    setSearchQuery,
    setCrisisId,
    setOrganizationId,
    toggleAppealType,
    toggleTrust,
    clearFilters,
  };
}
