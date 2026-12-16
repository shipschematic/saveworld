import { z } from "zod";
import {
  APPEAL_STATUSES,
  APPEAL_TYPES,
  CONFIDENCE_LEVELS,
  CRISIS_CATEGORIES,
  CRISIS_STATUSES,
  DATA_STATUSES,
  DATASET_KINDS,
  DESTINATION_VERIFICATION_STATUSES,
  EVIDENCE_VERIFICATION_STATUSES,
  IMPACT_CATEGORIES,
  IMPACT_VERIFICATION_STATUSES,
  NEED_CATEGORIES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  ORGANIZATION_CRISIS_ROLES,
  ORGANIZATION_TYPES,
  PARTICIPATION_MODES,
  PUBLICATION_STATUSES,
  REGION_IDS,
  RELATED_ENTITY_TYPES,
  RELATIONSHIP_STATUSES,
  RESPONSE_COVERAGE_STATUSES,
  RESPONSE_PHASES,
  SEVERITY_LEVELS,
  SOURCE_TYPES,
  STORY_CATEGORIES,
  TRUST_CLASSIFICATIONS,
  URGENCY_LEVELS,
  VERIFICATION_STATUSES,
} from "./enums";

/**
 * Runtime domain contract (spec §4.6).
 *
 * Every schema is a strict object: unknown keys are rejected. That is
 * structural, not cosmetic — there is no field anywhere in this contract
 * for a composite score, a ranking position, a `trusted` flag stamped on
 * an organization, or a combined trust+relevance number. Trust lives only
 * in TrustAssessment records; relevance lives only in documented
 * Organization–Crisis relationships (see eligibility.ts).
 *
 * Every record carries Attribution: named source(s), publication date,
 * retrieval date, review date, and confidence (spec §4.7).
 */

const isoDateTime = z.iso.datetime();
const idSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9][a-z0-9-]*$/, "id must be kebab-case");
const slugSchema = idSchema;
const httpsUrl = z.url();

function dateOrderIssue(
  ctx: z.RefinementCtx,
  from: string,
  to: string,
  fromLabel: string,
  toLabel: string
) {
  if (Date.parse(to) < Date.parse(from)) {
    ctx.addIssue({
      code: "custom",
      message: `${toLabel} must be on or after ${fromLabel}`,
      path: [toLabel === "retrievedAt" ? "retrievedAt" : "reviewedAt"],
    });
  }
}

export const attributionSchema = z
  .strictObject({
    sourceIds: z.array(idSchema).min(1),
    publishedAt: isoDateTime,
    retrievedAt: isoDateTime,
    reviewedAt: isoDateTime,
    confidence: z.enum(CONFIDENCE_LEVELS),
  })
  .superRefine((value, ctx) => {
    dateOrderIssue(
      ctx,
      value.publishedAt,
      value.retrievedAt,
      "publishedAt",
      "retrievedAt"
    );
    dateOrderIssue(
      ctx,
      value.retrievedAt,
      value.reviewedAt,
      "retrievedAt",
      "reviewedAt"
    );
  });
export type Attribution = z.infer<typeof attributionSchema>;

/**
 * A reported quantity. `unknown` means value is null (missing data is
 * never zero and never absence of need); a real zero is only valid when
 * the source confirmed or estimated it.
 */
export const reportedQuantitySchema = z
  .strictObject({
    value: z.number().nonnegative().nullable(),
    unit: z.string().min(1).nullable(),
    status: z.enum(DATA_STATUSES),
    confidence: z.enum(CONFIDENCE_LEVELS),
  })
  .superRefine((value, ctx) => {
    if (value.status === "unknown" && value.value !== null) {
      ctx.addIssue({
        code: "custom",
        message: "unknown quantity must have a null value, not a number",
        path: ["value"],
      });
    }
    if (value.status !== "unknown" && value.value === null) {
      ctx.addIssue({
        code: "custom",
        message: `${value.status} quantity must have a numeric value`,
        path: ["value"],
      });
    }
    if (value.status !== "unknown" && value.unit === null) {
      ctx.addIssue({
        code: "custom",
        message: `${value.status} quantity must have a unit`,
        path: ["unit"],
      });
    }
  });
export type ReportedQuantity = z.infer<typeof reportedQuantitySchema>;

const moneyAmountSchema = z
  .strictObject({
    amount: z.number().nonnegative().nullable(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/, "currency must be a 3-letter uppercase code"),
    status: z.enum(DATA_STATUSES),
    confidence: z.enum(CONFIDENCE_LEVELS),
  })
  .superRefine((value, ctx) => {
    if (value.status === "unknown" && value.amount !== null) {
      ctx.addIssue({
        code: "custom",
        message: "unknown amount must be null",
        path: ["amount"],
      });
    }
    if (value.status !== "unknown" && value.amount === null) {
      ctx.addIssue({
        code: "custom",
        message: `${value.status} amount must be numeric`,
        path: ["amount"],
      });
    }
  });
export type MoneyAmount = z.infer<typeof moneyAmountSchema>;

const keyStatisticSchema = z.strictObject({
  label: z.string().min(1),
  quantity: reportedQuantitySchema,
  attribution: attributionSchema,
});
export type KeyStatistic = z.infer<typeof keyStatisticSchema>;

export const crisisSchema = z.strictObject({
  id: idSchema,
  slug: slugSchema,
  name: z.string().min(1),
  category: z.enum(CRISIS_CATEGORIES),
  description: z.string().min(1),
  status: z.enum(CRISIS_STATUSES),
  regionIds: z.array(z.enum(REGION_IDS)).min(1),
  countries: z
    .array(
      z.strictObject({
        code: z.string().regex(/^[A-Z]{2}$/),
        name: z.string().min(1),
      })
    )
    .min(1),
  location: z
    .strictObject({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      precision: z.enum(["approximate", "exact"]),
      label: z.string().min(1),
    })
    .nullable(),
  startedAt: isoDateTime.nullable(),
  lastSignificantDevelopmentAt: isoDateTime.nullable(),
  /** Severity dimension only — presented independently, never combined into a score (§4.8). */
  severity: z.strictObject({
    level: z.enum(SEVERITY_LEVELS),
    basis: z.string().min(1),
    confidence: z.enum(CONFIDENCE_LEVELS),
  }),
  affectedPeople: reportedQuantitySchema,
  keyStatistics: z.array(keyStatisticSchema),
  editorialFeatured: z.boolean(),
  publicationStatus: z.enum(PUBLICATION_STATUSES),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  attribution: attributionSchema,
});
export type Crisis = z.infer<typeof crisisSchema>;

export const crisisUpdateSchema = z.strictObject({
  id: idSchema,
  crisisId: idSchema,
  headline: z.string().min(1),
  description: z.string().min(1),
  developmentAt: isoDateTime,
  publicationStatus: z.enum(PUBLICATION_STATUSES),
  verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
  attribution: attributionSchema,
});
export type CrisisUpdate = z.infer<typeof crisisUpdateSchema>;

export const needSchema = z.strictObject({
  id: idSchema,
  crisisId: idSchema,
  category: z.enum(NEED_CATEGORIES),
  description: z.string().min(1),
  geographicScope: z.string().min(1),
  urgencyLevel: z.enum(URGENCY_LEVELS),
  responsePhase: z.enum(RESPONSE_PHASES),
  reportedQuantity: reportedQuantitySchema,
  reportedUnmetRequirement: reportedQuantitySchema,
  documentedResponse: z
    .strictObject({
      coverageStatus: z.enum(RESPONSE_COVERAGE_STATUSES),
      description: z.string().min(1),
      organizationIds: z.array(idSchema),
      confidence: z.enum(CONFIDENCE_LEVELS),
    })
    .superRefine((value, ctx) => {
      if (
        (value.coverageStatus === "partial" ||
          value.coverageStatus === "substantial") &&
        value.organizationIds.length === 0
      ) {
        ctx.addIssue({
          code: "custom",
          message:
            "partial/substantial documented response must name responding organizations",
          path: ["organizationIds"],
        });
      }
    }),
  attribution: attributionSchema,
});
export type Need = z.infer<typeof needSchema>;

export const organizationSchema = z.strictObject({
  id: idSchema,
  slug: slugSchema,
  name: z.string().min(1),
  description: z.string().min(1),
  organizationType: z.enum(ORGANIZATION_TYPES),
  registrationJurisdiction: z.string().min(1).nullable(),
  officialWebsiteUrl: httpsUrl,
  publicContactEmail: z.email().nullable(),
  geographicOperations: z.array(z.enum(REGION_IDS)),
  focusAreas: z.array(z.enum(NEED_CATEGORIES)),
  accountabilityLinks: z.array(
    z.strictObject({ label: z.string().min(1), url: httpsUrl })
  ),
  programmes: z.array(
    z.strictObject({
      name: z.string().min(1),
      description: z.string().min(1),
    })
  ),
  publicationStatus: z.enum(PUBLICATION_STATUSES),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  attribution: attributionSchema,
});
export type Organization = z.infer<typeof organizationSchema>;

export const trustAssessmentSchema = z
  .strictObject({
    id: idSchema,
    organizationId: idSchema,
    classification: z.enum(TRUST_CLASSIFICATIONS),
    assessedAt: isoDateTime,
    reviewExpiresAt: isoDateTime.nullable(),
    evidenceIds: z.array(idSchema),
    reviewer: z.string().min(1),
    explanation: z.string().min(1),
    decisionHistory: z.array(
      z.strictObject({
        classification: z.enum(TRUST_CLASSIFICATIONS),
        decidedAt: isoDateTime,
        explanation: z.string().min(1),
      })
    ),
    attribution: attributionSchema,
  })
  .superRefine((value, ctx) => {
    if (
      (value.classification === "VERIFIED" ||
        value.classification === "REVIEWED") &&
      value.evidenceIds.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: `${value.classification} assessment must reference evidence`,
        path: ["evidenceIds"],
      });
    }
    if (
      value.reviewExpiresAt !== null &&
      Date.parse(value.reviewExpiresAt) < Date.parse(value.assessedAt)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "reviewExpiresAt must be on or after assessedAt",
        path: ["reviewExpiresAt"],
      });
    }
  });
export type TrustAssessment = z.infer<typeof trustAssessmentSchema>;

export const organizationCrisisRelationshipSchema = z.strictObject({
  id: idSchema,
  organizationId: idSchema,
  crisisId: idSchema,
  role: z.enum(ORGANIZATION_CRISIS_ROLES),
  geographicArea: z.string().min(1),
  focusAreas: z.array(z.enum(NEED_CATEGORIES)),
  evidenceIds: z.array(idSchema).min(1),
  status: z.enum(RELATIONSHIP_STATUSES),
  lastConfirmedAt: isoDateTime,
  attribution: attributionSchema,
});
export type OrganizationCrisisRelationship = z.infer<
  typeof organizationCrisisRelationshipSchema
>;

/**
 * Funds requested, pledged, received, and assistance delivered are four
 * distinct fields. No field may be derived from clicks or pledges, and
 * `assistanceDelivered` is a described outcome, never a rename of funding.
 */
export const donationAppealSchema = z
  .strictObject({
    id: idSchema,
    organizationId: idSchema,
    crisisId: idSchema.nullable(),
    title: z.string().min(1),
    description: z.string().min(1),
    appealType: z.enum(APPEAL_TYPES),
    purpose: z.string().min(1),
    officialDestinationUrl: httpsUrl,
    destinationVerificationStatus: z.enum(DESTINATION_VERIFICATION_STATUSES),
    destinationLastCheckedAt: isoDateTime.nullable(),
    status: z.enum(APPEAL_STATUSES),
    processingModel: z.literal("external-organization"),
    reportingUrls: z.array(httpsUrl),
    funding: z.strictObject({
      requested: moneyAmountSchema.nullable(),
      pledged: moneyAmountSchema.nullable(),
      received: moneyAmountSchema.nullable(),
      assistanceDelivered: z
        .strictObject({
          description: z.string().min(1),
          quantity: reportedQuantitySchema,
        })
        .nullable(),
    }),
    attribution: attributionSchema,
  })
  .superRefine((value, ctx) => {
    if (value.status === "active") {
      if (value.destinationVerificationStatus !== "verified") {
        ctx.addIssue({
          code: "custom",
          message: "active appeal requires a verified destination",
          path: ["destinationVerificationStatus"],
        });
      }
      if (value.destinationLastCheckedAt === null) {
        ctx.addIssue({
          code: "custom",
          message: "active appeal requires a destination last-checked date",
          path: ["destinationLastCheckedAt"],
        });
      }
    }
  });
export type DonationAppeal = z.infer<typeof donationAppealSchema>;

export const opportunitySchema = z
  .strictObject({
    id: idSchema,
    slug: slugSchema,
    organizationId: idSchema,
    crisisId: idSchema.nullable(),
    title: z.string().min(1),
    description: z.string().min(1),
    opportunityType: z.enum(OPPORTUNITY_TYPES),
    participationMode: z.enum(PARTICIPATION_MODES),
    skills: z.array(z.string().min(1)),
    locationLabel: z.string().min(1).nullable(),
    eligibility: z.string().min(1),
    requiredQualifications: z.string().min(1),
    timeCommitment: z.string().min(1),
    safetyAndTrainingRequirements: z.string().min(1),
    applicationUrl: httpsUrl.nullable(),
    verificationStatus: z.enum(VERIFICATION_STATUSES),
    status: z.enum(OPPORTUNITY_STATUSES),
    closingAt: isoDateTime.nullable(),
    lastCheckedAt: isoDateTime.nullable(),
    attribution: attributionSchema,
  })
  .superRefine((value, ctx) => {
    if (value.status === "open") {
      if (value.verificationStatus === "unverified") {
        ctx.addIssue({
          code: "custom",
          message: "open opportunity requires verified or reviewed status",
          path: ["verificationStatus"],
        });
      }
      if (value.applicationUrl === null) {
        ctx.addIssue({
          code: "custom",
          message: "open opportunity requires an application URL",
          path: ["applicationUrl"],
        });
      }
      if (value.lastCheckedAt === null) {
        ctx.addIssue({
          code: "custom",
          message: "open opportunity requires a last-checked date",
          path: ["lastCheckedAt"],
        });
      }
    }
  });
export type Opportunity = z.infer<typeof opportunitySchema>;

export const sourceSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1),
  sourceType: z.enum(SOURCE_TYPES),
  publisher: z.string().min(1),
  url: httpsUrl,
  description: z.string().min(1),
  reliabilityClassification: z.enum(CONFIDENCE_LEVELS),
  isOfficialSource: z.boolean(),
  applicableGeographicScope: z.string().min(1),
  /** Attribution for the registry entry itself (who maintains this record). */
  attribution: attributionSchema,
});
export type Source = z.infer<typeof sourceSchema>;

export const evidenceRecordSchema = z
  .strictObject({
    id: idSchema,
    sourceId: idSchema,
    relatedEntityType: z.enum(RELATED_ENTITY_TYPES),
    relatedEntityId: idSchema,
    claim: z.string().min(1),
    geographicScope: z.string().min(1),
    verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
    confidence: z.enum(CONFIDENCE_LEVELS),
    publishedAt: isoDateTime,
    retrievedAt: isoDateTime,
    originalReferenceUrl: httpsUrl.nullable(),
  })
  .superRefine((value, ctx) => {
    if (Date.parse(value.retrievedAt) < Date.parse(value.publishedAt)) {
      ctx.addIssue({
        code: "custom",
        message: "retrievedAt must be on or after publishedAt",
        path: ["retrievedAt"],
      });
    }
  });
export type EvidenceRecord = z.infer<typeof evidenceRecordSchema>;

export const impactRecordSchema = z
  .strictObject({
    id: idSchema,
    organizationId: idSchema,
    crisisId: idSchema.nullable(),
    programmeName: z.string().min(1),
    category: z.enum(IMPACT_CATEGORIES),
    result: reportedQuantitySchema,
    reportingPeriod: z.strictObject({
      startsAt: isoDateTime,
      endsAt: isoDateTime,
    }),
    verificationStatus: z.enum(IMPACT_VERIFICATION_STATUSES),
    evidenceIds: z.array(idSchema),
    remainingChallenges: z.string().min(1),
    publishedAt: isoDateTime,
    attribution: attributionSchema,
  })
  .superRefine((value, ctx) => {
    if (
      value.verificationStatus === "independently-verified" &&
      value.evidenceIds.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: "independently-verified impact requires evidence references",
        path: ["evidenceIds"],
      });
    }
    if (
      Date.parse(value.reportingPeriod.endsAt) <
      Date.parse(value.reportingPeriod.startsAt)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "reporting period endsAt must be on or after startsAt",
        path: ["reportingPeriod", "endsAt"],
      });
    }
  });
export type ImpactRecord = z.infer<typeof impactRecordSchema>;

export const storySchema = z
  .strictObject({
    id: idSchema,
    slug: slugSchema,
    title: z.string().min(1),
    summary: z.string().min(1),
    body: z.string().min(1),
    category: z.enum(STORY_CATEGORIES),
    crisisId: idSchema.nullable(),
    organizationIds: z.array(idSchema),
    mediaReferences: z.array(
      z.strictObject({
        url: httpsUrl,
        credit: z.string().min(1),
        rightsConfirmed: z.boolean(),
        consentConfirmed: z.boolean(),
        // Ticket 36: optional, backward-compatible descriptive media
        // metadata. Records omitting these remain valid; the renderer
        // falls back to a per-record description.
        altText: z.string().min(1).optional(),
        width: z.number().int().positive().optional(),
        height: z.number().int().positive().optional(),
      })
    ),
    publicationStatus: z.enum(PUBLICATION_STATUSES),
    publishedAt: isoDateTime.nullable(),
    attribution: attributionSchema,
  })
  .superRefine((value, ctx) => {
    if (value.publicationStatus === "published" && value.publishedAt === null) {
      ctx.addIssue({
        code: "custom",
        message: "published story requires a publication date",
        path: ["publishedAt"],
      });
    }
  });
export type Story = z.infer<typeof storySchema>;

/**
 * The full dataset contract. Later backend migration (ticket 13) replaces
 * the seeded source behind this same shape without UI changes.
 */
export const domainDatasetSchema = z
  .strictObject({
    kind: z.enum(DATASET_KINDS),
    label: z.string().min(1),
    capturedAt: isoDateTime,
    crises: z.array(crisisSchema),
    crisisUpdates: z.array(crisisUpdateSchema),
    needs: z.array(needSchema),
    organizations: z.array(organizationSchema),
    trustAssessments: z.array(trustAssessmentSchema),
    organizationCrisisRelationships: z.array(
      organizationCrisisRelationshipSchema
    ),
    donationAppeals: z.array(donationAppealSchema),
    opportunities: z.array(opportunitySchema),
    sources: z.array(sourceSchema),
    evidenceRecords: z.array(evidenceRecordSchema),
    impactRecords: z.array(impactRecordSchema),
    stories: z.array(storySchema),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "sample" && !/sample/i.test(value.label)) {
      ctx.addIssue({
        code: "custom",
        message: "sample dataset label must clearly say it is sample data",
        path: ["label"],
      });
    }
  });
export type DomainDataset = z.infer<typeof domainDatasetSchema>;
