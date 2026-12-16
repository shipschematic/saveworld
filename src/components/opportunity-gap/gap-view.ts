import {
  assessOpportunityGap,
  isTrustedDonationOrganizationAtReferenceInstant,
  resolveReferenceInstant,
  type ReferenceInstantInput,
  type Crisis,
  type DomainDataset,
  type DonationAppeal,
  type Need,
  type Opportunity,
  type OpportunityGapAssessment,
  type Organization,
} from "../../domain/index";
import { humanLabel } from "../organizations/organization-labels";
import { appealHasReliableFigures } from "./gap-labels";

export interface RespondingOrganizationEntry {
  organization: Organization;
  /** Where the documentation comes from — kept visible, never merged silently. */
  source: "need-record" | "crisis-relationship";
}

export interface NeedGapView {
  need: Need;
  crisis: Crisis;
  assessment: OpportunityGapAssessment;
  respondingOrganizations: RespondingOrganizationEntry[];
  openOpportunities: Opportunity[];
  /** Appeals of trusted organizations only; unverified orgs are never shown here. */
  fundingAppeals: DonationAppeal[];
  hasReliableFundingFigures: boolean;
}

function publishedById<T extends { id: string; publicationStatus: string }>(
  items: readonly T[]
): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) {
    if (item.publicationStatus === "published") map.set(item.id, item);
  }
  return map;
}

/**
 * Build one view per need belonging to a published crisis.
 *
 * Order is alphabetical by crisis name, then need category — a neutral,
 * reproducible listing order. It is not ordered by severity, scale,
 * suffering, or any computed value (there is deliberately no such value).
 */
export function buildNeedGapViews(
  dataset: DomainDataset,
  now?: ReferenceInstantInput
): NeedGapView[] {
  const referenceInstant = resolveReferenceInstant(now);
  const crisesById = publishedById(dataset.crises);
  const organizationsById = publishedById(dataset.organizations);

  const views: NeedGapView[] = [];
  for (const need of dataset.needs) {
    const crisis = crisesById.get(need.crisisId);
    if (!crisis) continue;

    const responding: RespondingOrganizationEntry[] = [];
    const seen = new Set<string>();

    // 1. Organizations named in this need's own documented-response record.
    for (const orgId of need.documentedResponse.organizationIds) {
      const organization = organizationsById.get(orgId);
      if (!organization || seen.has(orgId)) continue;
      seen.add(orgId);
      responding.push({ organization, source: "need-record" });
    }

    // 2. Organizations with an active crisis relationship whose focus
    //    areas include this need category, labelled as such in the UI.
    for (const relationship of dataset.organizationCrisisRelationships) {
      if (relationship.status !== "active") continue;
      if (relationship.crisisId !== need.crisisId) continue;
      if (!relationship.focusAreas.includes(need.category)) continue;
      const organization = organizationsById.get(relationship.organizationId);
      if (!organization || seen.has(organization.id)) continue;
      seen.add(organization.id);
      responding.push({ organization, source: "crisis-relationship" });
    }

    const openOpportunities = dataset.opportunities.filter(
      (opportunity) =>
        opportunity.crisisId === need.crisisId && opportunity.status === "open"
    );

    const fundingAppeals = dataset.donationAppeals.filter((appeal) => {
      if (appeal.crisisId !== need.crisisId) return false;
      const organization = organizationsById.get(appeal.organizationId);
      if (!organization) return false;
      return isTrustedDonationOrganizationAtReferenceInstant(
        organization,
        dataset.trustAssessments,
        referenceInstant
      );
    });

    views.push({
      need,
      crisis,
      assessment: assessOpportunityGap(need),
      respondingOrganizations: responding,
      openOpportunities,
      fundingAppeals,
      hasReliableFundingFigures: fundingAppeals.some(appealHasReliableFigures),
    });
  }

  views.sort((a, b) => {
    const byCrisis = a.crisis.name.localeCompare(b.crisis.name, "en-GB");
    if (byCrisis !== 0) return byCrisis;
    const byCategory = humanLabel(a.need.category).localeCompare(
      humanLabel(b.need.category),
      "en-GB"
    );
    if (byCategory !== 0) return byCategory;
    return a.need.id.localeCompare(b.need.id);
  });

  return views;
}
