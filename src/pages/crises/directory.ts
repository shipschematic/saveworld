import { applyCrisisFilters, assessOpportunityGap } from "../../domain/index";
import type {
  CrisisFilters,
  DomainDataset,
  Need,
  Opportunity,
  OpportunityGapStatus,
} from "../../domain/index";

/**
 * Directory derivation layered on the ticket-02 domain contract (ticket 04).
 *
 * Category/status/region/country/search filtering stays in the shared
 * `applyCrisisFilters` model. The ticket also requires opportunity
 * availability and under-addressed filters, which the domain filter
 * shape does not carry; they are derived here from dataset records so
 * the shared contract itself is unchanged:
 *
 * - Opportunity availability: an `open` opportunity linked to the crisis.
 * - Under-addressed: any need of the crisis assessed `under-addressed`
 *   by `assessOpportunityGap`. Unknown evidence yields
 *   `insufficient-evidence`, never an invented gap.
 */

export interface DirectoryFilterOptions {
  crisisFilters: CrisisFilters;
  searchQuery?: string;
  openOpportunitiesOnly?: boolean;
  underAddressedOnly?: boolean;
}

export function crisisHasOpenOpportunity(
  crisisId: string,
  opportunities: readonly Opportunity[]
): boolean {
  return opportunities.some(
    (opportunity) =>
      opportunity.crisisId === crisisId && opportunity.status === "open"
  );
}

export function getCrisisNeeds(
  crisisId: string,
  needs: readonly Need[]
): Need[] {
  return needs.filter((need) => need.crisisId === crisisId);
}

/**
 * Aggregate gap status for one crisis from its needs, independently
 * evidenced: `under-addressed` only when a need documents it;
 * `sufficient-evidence` only when every need has sufficient evidence
 * and none is under-addressed; otherwise `insufficient-evidence`.
 */
export function getCrisisGapStatus(
  crisisId: string,
  needs: readonly Need[]
): OpportunityGapStatus {
  const crisisNeeds = getCrisisNeeds(crisisId, needs);
  if (crisisNeeds.length === 0) return "insufficient-evidence";
  const statuses = crisisNeeds.map((need) => assessOpportunityGap(need).status);
  if (statuses.includes("under-addressed")) return "under-addressed";
  if (statuses.every((status) => status === "sufficient-evidence")) {
    return "sufficient-evidence";
  }
  return "insufficient-evidence";
}

export function filterCrisesForDirectory(
  dataset: Pick<DomainDataset, "crises" | "needs" | "opportunities">,
  options: DirectoryFilterOptions
) {
  const filtered = applyCrisisFilters(
    dataset.crises,
    options.crisisFilters,
    options.searchQuery ?? ""
  );
  return filtered.filter((crisis) => {
    if (
      options.openOpportunitiesOnly &&
      !crisisHasOpenOpportunity(crisis.id, dataset.opportunities)
    ) {
      return false;
    }
    if (
      options.underAddressedOnly &&
      getCrisisGapStatus(crisis.id, dataset.needs) !== "under-addressed"
    ) {
      return false;
    }
    return true;
  });
}
