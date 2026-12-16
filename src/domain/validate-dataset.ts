import type { DomainDataset } from "./schemas";
import { isTrustedDonationOrganization } from "./eligibility";
import type { RelatedEntityType } from "./enums";
import {
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "./reference-instant";

/**
 * Cross-reference integrity for a whole dataset (spec §4.6).
 * Schema validation (schemas.ts) checks each record in isolation;
 * this checks that references resolve, ids are unique, attribution
 * points at registered sources, and no active appeal is attached to
 * an organization that is not currently a trusted destination.
 */

export interface DatasetValidationIssue {
  code: string;
  path: string;
  message: string;
}

const RELATED_COLLECTIONS: Record<
  RelatedEntityType,
  keyof Pick<
    DomainDataset,
    | "crises"
    | "crisisUpdates"
    | "needs"
    | "organizations"
    | "trustAssessments"
    | "donationAppeals"
    | "opportunities"
    | "impactRecords"
    | "stories"
  >
> = {
  crisis: "crises",
  "crisis-update": "crisisUpdates",
  need: "needs",
  organization: "organizations",
  "trust-assessment": "trustAssessments",
  "donation-appeal": "donationAppeals",
  opportunity: "opportunities",
  "impact-record": "impactRecords",
  story: "stories",
};

export function validateDataset(
  dataset: DomainDataset,
  now?: ReferenceInstantInput
): DatasetValidationIssue[] {
  const issues: DatasetValidationIssue[] = [];
  // Capture instant is provenance only: it bounds reviewedAt values.
  // Trust expiry is judged at the reference instant (real clock when
  // omitted), never at the capture instant.
  const capturedAt = new Date(dataset.capturedAt);
  const referenceInstant = resolveReferenceInstant(now);

  const collections: Record<string, readonly { id: string }[]> = {
    crises: dataset.crises,
    crisisUpdates: dataset.crisisUpdates,
    needs: dataset.needs,
    organizations: dataset.organizations,
    trustAssessments: dataset.trustAssessments,
    organizationCrisisRelationships: dataset.organizationCrisisRelationships,
    donationAppeals: dataset.donationAppeals,
    opportunities: dataset.opportunities,
    sources: dataset.sources,
    evidenceRecords: dataset.evidenceRecords,
    impactRecords: dataset.impactRecords,
    stories: dataset.stories,
  };
  const idSets = new Map<string, Set<string>>();
  for (const [name, records] of Object.entries(collections)) {
    const seen = new Set<string>();
    for (const record of records) {
      if (seen.has(record.id)) {
        issues.push({
          code: "duplicate-id",
          path: `${name}[${record.id}]`,
          message: `duplicate id ${record.id} in ${name}`,
        });
      }
      seen.add(record.id);
    }
    idSets.set(name, seen);
  }

  const slugCollections: Record<string, readonly { slug: string }[]> = {
    crises: dataset.crises,
    organizations: dataset.organizations,
    opportunities: dataset.opportunities,
    stories: dataset.stories,
  };
  for (const [name, records] of Object.entries(slugCollections)) {
    const seen = new Set<string>();
    for (const record of records) {
      if (seen.has(record.slug)) {
        issues.push({
          code: "duplicate-slug",
          path: `${name}[${record.slug}]`,
          message: `duplicate slug ${record.slug} in ${name}`,
        });
      }
      seen.add(record.slug);
    }
  }

  const sourceIds = idSets.get("sources") ?? new Set<string>();
  function checkAttribution(
    path: string,
    attribution: { sourceIds: string[]; reviewedAt: string }
  ) {
    for (const sourceId of attribution.sourceIds) {
      if (!sourceIds.has(sourceId)) {
        issues.push({
          code: "unresolved-reference",
          path: `${path}.attribution.sourceIds`,
          message: `attribution references missing source ${sourceId}`,
        });
      }
    }
    if (Date.parse(attribution.reviewedAt) > capturedAt.getTime()) {
      issues.push({
        code: "reviewed-after-capture",
        path: `${path}.attribution.reviewedAt`,
        message: `reviewedAt ${attribution.reviewedAt} is after dataset capturedAt`,
      });
    }
  }

  function ref(
    path: string,
    id: string | null,
    collection: string,
    label: string
  ) {
    if (id === null) return;
    const set = idSets.get(collection) ?? new Set<string>();
    if (!set.has(id)) {
      issues.push({
        code: "unresolved-reference",
        path,
        message: `${label} references missing ${collection} record ${id}`,
      });
    }
  }

  const crisisById = new Map(dataset.crises.map((c) => [c.id, c]));
  const orgById = new Map(dataset.organizations.map((o) => [o.id, o]));

  for (const crisis of dataset.crises) {
    checkAttribution(`crises[${crisis.id}]`, crisis.attribution);
    crisis.keyStatistics.forEach((stat, index) =>
      checkAttribution(
        `crises[${crisis.id}].keyStatistics[${index}]`,
        stat.attribution
      )
    );
  }

  for (const update of dataset.crisisUpdates) {
    checkAttribution(`crisisUpdates[${update.id}]`, update.attribution);
    ref(
      `crisisUpdates[${update.id}].crisisId`,
      update.crisisId,
      "crises",
      "crisis update"
    );
  }

  for (const need of dataset.needs) {
    checkAttribution(`needs[${need.id}]`, need.attribution);
    ref(`needs[${need.id}].crisisId`, need.crisisId, "crises", "need");
    const crisis = crisisById.get(need.crisisId);
    if (crisis && crisis.publicationStatus !== "published") {
      issues.push({
        code: "references-unpublished-crisis",
        path: `needs[${need.id}].crisisId`,
        message: `need references unpublished crisis ${need.crisisId}`,
      });
    }
    need.documentedResponse.organizationIds.forEach((orgId) =>
      ref(
        `needs[${need.id}].documentedResponse.organizationIds`,
        orgId,
        "organizations",
        "documented response"
      )
    );
  }

  for (const org of dataset.organizations) {
    checkAttribution(`organizations[${org.id}]`, org.attribution);
  }

  for (const trust of dataset.trustAssessments) {
    checkAttribution(`trustAssessments[${trust.id}]`, trust.attribution);
    ref(
      `trustAssessments[${trust.id}].organizationId`,
      trust.organizationId,
      "organizations",
      "trust assessment"
    );
    trust.evidenceIds.forEach((evId) =>
      ref(
        `trustAssessments[${trust.id}].evidenceIds`,
        evId,
        "evidenceRecords",
        "trust assessment"
      )
    );
  }

  for (const rel of dataset.organizationCrisisRelationships) {
    checkAttribution(
      `organizationCrisisRelationships[${rel.id}]`,
      rel.attribution
    );
    ref(
      `organizationCrisisRelationships[${rel.id}].organizationId`,
      rel.organizationId,
      "organizations",
      "organization-crisis relationship"
    );
    ref(
      `organizationCrisisRelationships[${rel.id}].crisisId`,
      rel.crisisId,
      "crises",
      "organization-crisis relationship"
    );
    rel.evidenceIds.forEach((evId) =>
      ref(
        `organizationCrisisRelationships[${rel.id}].evidenceIds`,
        evId,
        "evidenceRecords",
        "organization-crisis relationship"
      )
    );
  }

  for (const appeal of dataset.donationAppeals) {
    checkAttribution(`donationAppeals[${appeal.id}]`, appeal.attribution);
    ref(
      `donationAppeals[${appeal.id}].organizationId`,
      appeal.organizationId,
      "organizations",
      "donation appeal"
    );
    ref(
      `donationAppeals[${appeal.id}].crisisId`,
      appeal.crisisId,
      "crises",
      "donation appeal"
    );
    if (appeal.status === "active") {
      const org = orgById.get(appeal.organizationId);
      if (
        org &&
        !isTrustedDonationOrganization(
          org,
          dataset.trustAssessments,
          referenceInstant
        )
      ) {
        issues.push({
          code: "active-appeal-untrusted-organization",
          path: `donationAppeals[${appeal.id}].organizationId`,
          message: `active appeal belongs to organization ${appeal.organizationId} which is not currently a trusted donation destination`,
        });
      }
    }
  }

  for (const opp of dataset.opportunities) {
    checkAttribution(`opportunities[${opp.id}]`, opp.attribution);
    ref(
      `opportunities[${opp.id}].organizationId`,
      opp.organizationId,
      "organizations",
      "opportunity"
    );
    ref(
      `opportunities[${opp.id}].crisisId`,
      opp.crisisId,
      "crises",
      "opportunity"
    );
  }

  for (const source of dataset.sources) {
    checkAttribution(`sources[${source.id}]`, source.attribution);
  }

  for (const evidence of dataset.evidenceRecords) {
    ref(
      `evidenceRecords[${evidence.id}].sourceId`,
      evidence.sourceId,
      "sources",
      "evidence record"
    );
    const collection = RELATED_COLLECTIONS[evidence.relatedEntityType];
    ref(
      `evidenceRecords[${evidence.id}].relatedEntityId`,
      evidence.relatedEntityId,
      collection,
      "evidence record"
    );
  }

  for (const impact of dataset.impactRecords) {
    checkAttribution(`impactRecords[${impact.id}]`, impact.attribution);
    ref(
      `impactRecords[${impact.id}].organizationId`,
      impact.organizationId,
      "organizations",
      "impact record"
    );
    ref(
      `impactRecords[${impact.id}].crisisId`,
      impact.crisisId,
      "crises",
      "impact record"
    );
    impact.evidenceIds.forEach((evId) =>
      ref(
        `impactRecords[${impact.id}].evidenceIds`,
        evId,
        "evidenceRecords",
        "impact record"
      )
    );
  }

  for (const story of dataset.stories) {
    checkAttribution(`stories[${story.id}]`, story.attribution);
    ref(`stories[${story.id}].crisisId`, story.crisisId, "crises", "story");
    story.organizationIds.forEach((orgId) =>
      ref(
        `stories[${story.id}].organizationIds`,
        orgId,
        "organizations",
        "story"
      )
    );
    if (story.publicationStatus === "published") {
      story.mediaReferences.forEach((media, index) => {
        if (!media.rightsConfirmed || !media.consentConfirmed) {
          issues.push({
            code: "published-story-media-rights",
            path: `stories[${story.id}].mediaReferences[${index}]`,
            message:
              "published story media requires rights and consent confirmation",
          });
        }
      });
    }
  }

  return issues;
}
