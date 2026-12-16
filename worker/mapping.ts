import type {
  Attribution,
  Crisis,
  CrisisUpdate,
  DonationAppeal,
  EvidenceRecord,
  ImpactRecord,
  Need,
  Opportunity,
  Organization,
  OrganizationCrisisRelationship,
  Source,
  Story,
  TrustAssessment,
} from "../src/domain/schemas";

/**
 * D1 row mapping for the domain contract (spec §4.6/§4.7).
 *
 * Column choices:
 * - Scalar, filterable/sortable/joinable fields are real columns.
 * - `attribution` is flattened into `attr_*` columns on every entity that
 *   carries it, so source, dates, and confidence stay queryable and are
 *   preserved verbatim (evidence records have no attribution object; their
 *   own published/retrieved dates are plain columns).
 * - Crisis location is flattened to latitude/longitude/precision/label
 *   columns so bounding-box queries run in SQL; severity likewise.
 * - Genuinely nested composites and arrays stay JSON TEXT: reported
 *   quantities, money/funding, key statistics, documented response,
 *   accountability links, programmes, decision history, evidence/id
 *   arrays, skills, region/focus arrays, media references. Phase 1 read
 *   endpoints load whole entities; no query needs to join inside them.
 * - Booleans are INTEGER 0/1 (SQLite has no BOOLEAN type).
 */

export type DbRow = Record<string, unknown>;
export type RowValues = Record<string, string | number | null>;

function str(row: DbRow, key: string): string {
  return row[key] as string;
}

function strOrNull(row: DbRow, key: string): string | null {
  const value = row[key];
  return value === null || value === undefined ? null : (value as string);
}

function numOrNull(row: DbRow, key: string): number | null {
  const value = row[key];
  return value === null || value === undefined ? null : Number(value);
}

function bool(row: DbRow, key: string): boolean {
  return row[key] === 1 || row[key] === true;
}

function jparse<T>(row: DbRow, key: string): T {
  return JSON.parse(str(row, key)) as T;
}

function jstr(value: unknown): string {
  return JSON.stringify(value);
}

function attributionColumns(attribution: Attribution): RowValues {
  return {
    attr_source_ids: jstr(attribution.sourceIds),
    attr_published_at: attribution.publishedAt,
    attr_retrieved_at: attribution.retrievedAt,
    attr_reviewed_at: attribution.reviewedAt,
    attr_confidence: attribution.confidence,
  };
}

function attributionFromRow(row: DbRow): Attribution {
  return {
    sourceIds: jparse<string[]>(row, "attr_source_ids"),
    publishedAt: str(row, "attr_published_at"),
    retrievedAt: str(row, "attr_retrieved_at"),
    reviewedAt: str(row, "attr_reviewed_at"),
    confidence: str(row, "attr_confidence") as Attribution["confidence"],
  };
}

// ---------------------------------------------------------------------
// Crises
// ---------------------------------------------------------------------

export function crisisToRow(crisis: Crisis): RowValues {
  return {
    id: crisis.id,
    slug: crisis.slug,
    name: crisis.name,
    category: crisis.category,
    description: crisis.description,
    status: crisis.status,
    region_ids: jstr(crisis.regionIds),
    countries: jstr(crisis.countries),
    latitude: crisis.location?.latitude ?? null,
    longitude: crisis.location?.longitude ?? null,
    location_precision: crisis.location?.precision ?? null,
    location_label: crisis.location?.label ?? null,
    started_at: crisis.startedAt,
    last_significant_development_at: crisis.lastSignificantDevelopmentAt,
    severity_level: crisis.severity.level,
    severity_basis: crisis.severity.basis,
    severity_confidence: crisis.severity.confidence,
    affected_people: jstr(crisis.affectedPeople),
    key_statistics: jstr(crisis.keyStatistics),
    editorial_featured: crisis.editorialFeatured ? 1 : 0,
    publication_status: crisis.publicationStatus,
    created_at: crisis.createdAt,
    updated_at: crisis.updatedAt,
    ...attributionColumns(crisis.attribution),
  };
}

export function crisisFromRow(row: DbRow): Crisis {
  const latitude = numOrNull(row, "latitude");
  return {
    id: str(row, "id"),
    slug: str(row, "slug"),
    name: str(row, "name"),
    category: str(row, "category") as Crisis["category"],
    description: str(row, "description"),
    status: str(row, "status") as Crisis["status"],
    regionIds: jparse<Crisis["regionIds"]>(row, "region_ids"),
    countries: jparse<Crisis["countries"]>(row, "countries"),
    location:
      latitude === null
        ? null
        : {
            latitude,
            longitude: numOrNull(row, "longitude") as number,
            precision: str(
              row,
              "location_precision"
            ) as Crisis["location"] extends infer L
              ? L extends { precision: infer P }
                ? P
                : never
              : never,
            label: str(row, "location_label"),
          },
    startedAt: strOrNull(row, "started_at"),
    lastSignificantDevelopmentAt: strOrNull(
      row,
      "last_significant_development_at"
    ),
    severity: {
      level: str(row, "severity_level") as Crisis["severity"]["level"],
      basis: str(row, "severity_basis"),
      confidence: str(
        row,
        "severity_confidence"
      ) as Crisis["severity"]["confidence"],
    },
    affectedPeople: jparse<Crisis["affectedPeople"]>(row, "affected_people"),
    keyStatistics: jparse<Crisis["keyStatistics"]>(row, "key_statistics"),
    editorialFeatured: bool(row, "editorial_featured"),
    publicationStatus: str(
      row,
      "publication_status"
    ) as Crisis["publicationStatus"],
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Crisis updates
// ---------------------------------------------------------------------

export function crisisUpdateToRow(update: CrisisUpdate): RowValues {
  return {
    id: update.id,
    crisis_id: update.crisisId,
    headline: update.headline,
    description: update.description,
    development_at: update.developmentAt,
    publication_status: update.publicationStatus,
    verification_status: update.verificationStatus,
    ...attributionColumns(update.attribution),
  };
}

export function crisisUpdateFromRow(row: DbRow): CrisisUpdate {
  return {
    id: str(row, "id"),
    crisisId: str(row, "crisis_id"),
    headline: str(row, "headline"),
    description: str(row, "description"),
    developmentAt: str(row, "development_at"),
    publicationStatus: str(
      row,
      "publication_status"
    ) as CrisisUpdate["publicationStatus"],
    verificationStatus: str(
      row,
      "verification_status"
    ) as CrisisUpdate["verificationStatus"],
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Needs
// ---------------------------------------------------------------------

export function needToRow(need: Need): RowValues {
  return {
    id: need.id,
    crisis_id: need.crisisId,
    category: need.category,
    description: need.description,
    geographic_scope: need.geographicScope,
    urgency_level: need.urgencyLevel,
    response_phase: need.responsePhase,
    reported_quantity: jstr(need.reportedQuantity),
    reported_unmet_requirement: jstr(need.reportedUnmetRequirement),
    documented_response: jstr(need.documentedResponse),
    ...attributionColumns(need.attribution),
  };
}

export function needFromRow(row: DbRow): Need {
  return {
    id: str(row, "id"),
    crisisId: str(row, "crisis_id"),
    category: str(row, "category") as Need["category"],
    description: str(row, "description"),
    geographicScope: str(row, "geographic_scope"),
    urgencyLevel: str(row, "urgency_level") as Need["urgencyLevel"],
    responsePhase: str(row, "response_phase") as Need["responsePhase"],
    reportedQuantity: jparse<Need["reportedQuantity"]>(
      row,
      "reported_quantity"
    ),
    reportedUnmetRequirement: jparse<Need["reportedUnmetRequirement"]>(
      row,
      "reported_unmet_requirement"
    ),
    documentedResponse: jparse<Need["documentedResponse"]>(
      row,
      "documented_response"
    ),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Organizations
// ---------------------------------------------------------------------

export function organizationToRow(org: Organization): RowValues {
  return {
    id: org.id,
    slug: org.slug,
    name: org.name,
    description: org.description,
    organization_type: org.organizationType,
    registration_jurisdiction: org.registrationJurisdiction,
    official_website_url: org.officialWebsiteUrl,
    public_contact_email: org.publicContactEmail,
    geographic_operations: jstr(org.geographicOperations),
    focus_areas: jstr(org.focusAreas),
    accountability_links: jstr(org.accountabilityLinks),
    programmes: jstr(org.programmes),
    publication_status: org.publicationStatus,
    created_at: org.createdAt,
    updated_at: org.updatedAt,
    ...attributionColumns(org.attribution),
  };
}

export function organizationFromRow(row: DbRow): Organization {
  return {
    id: str(row, "id"),
    slug: str(row, "slug"),
    name: str(row, "name"),
    description: str(row, "description"),
    organizationType: str(
      row,
      "organization_type"
    ) as Organization["organizationType"],
    registrationJurisdiction: strOrNull(row, "registration_jurisdiction"),
    officialWebsiteUrl: str(row, "official_website_url"),
    publicContactEmail: strOrNull(row, "public_contact_email"),
    geographicOperations: jparse<Organization["geographicOperations"]>(
      row,
      "geographic_operations"
    ),
    focusAreas: jparse<Organization["focusAreas"]>(row, "focus_areas"),
    accountabilityLinks: jparse<Organization["accountabilityLinks"]>(
      row,
      "accountability_links"
    ),
    programmes: jparse<Organization["programmes"]>(row, "programmes"),
    publicationStatus: str(
      row,
      "publication_status"
    ) as Organization["publicationStatus"],
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Trust assessments
// ---------------------------------------------------------------------

export function trustToRow(trust: TrustAssessment): RowValues {
  return {
    id: trust.id,
    organization_id: trust.organizationId,
    classification: trust.classification,
    assessed_at: trust.assessedAt,
    review_expires_at: trust.reviewExpiresAt,
    evidence_ids: jstr(trust.evidenceIds),
    reviewer: trust.reviewer,
    explanation: trust.explanation,
    decision_history: jstr(trust.decisionHistory),
    ...attributionColumns(trust.attribution),
  };
}

export function trustFromRow(row: DbRow): TrustAssessment {
  return {
    id: str(row, "id"),
    organizationId: str(row, "organization_id"),
    classification: str(
      row,
      "classification"
    ) as TrustAssessment["classification"],
    assessedAt: str(row, "assessed_at"),
    reviewExpiresAt: strOrNull(row, "review_expires_at"),
    evidenceIds: jparse<TrustAssessment["evidenceIds"]>(row, "evidence_ids"),
    reviewer: str(row, "reviewer"),
    explanation: str(row, "explanation"),
    decisionHistory: jparse<TrustAssessment["decisionHistory"]>(
      row,
      "decision_history"
    ),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Organization-crisis relationships
// ---------------------------------------------------------------------

export function relationshipToRow(
  rel: OrganizationCrisisRelationship
): RowValues {
  return {
    id: rel.id,
    organization_id: rel.organizationId,
    crisis_id: rel.crisisId,
    role: rel.role,
    geographic_area: rel.geographicArea,
    focus_areas: jstr(rel.focusAreas),
    evidence_ids: jstr(rel.evidenceIds),
    status: rel.status,
    last_confirmed_at: rel.lastConfirmedAt,
    ...attributionColumns(rel.attribution),
  };
}

export function relationshipFromRow(
  row: DbRow
): OrganizationCrisisRelationship {
  return {
    id: str(row, "id"),
    organizationId: str(row, "organization_id"),
    crisisId: str(row, "crisis_id"),
    role: str(row, "role") as OrganizationCrisisRelationship["role"],
    geographicArea: str(row, "geographic_area"),
    focusAreas: jparse<OrganizationCrisisRelationship["focusAreas"]>(
      row,
      "focus_areas"
    ),
    evidenceIds: jparse<OrganizationCrisisRelationship["evidenceIds"]>(
      row,
      "evidence_ids"
    ),
    status: str(row, "status") as OrganizationCrisisRelationship["status"],
    lastConfirmedAt: str(row, "last_confirmed_at"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Donation appeals
// ---------------------------------------------------------------------

export function appealToRow(appeal: DonationAppeal): RowValues {
  return {
    id: appeal.id,
    organization_id: appeal.organizationId,
    crisis_id: appeal.crisisId,
    title: appeal.title,
    description: appeal.description,
    appeal_type: appeal.appealType,
    purpose: appeal.purpose,
    official_destination_url: appeal.officialDestinationUrl,
    destination_verification_status: appeal.destinationVerificationStatus,
    destination_last_checked_at: appeal.destinationLastCheckedAt,
    status: appeal.status,
    processing_model: appeal.processingModel,
    reporting_urls: jstr(appeal.reportingUrls),
    funding: jstr(appeal.funding),
    ...attributionColumns(appeal.attribution),
  };
}

export function appealFromRow(row: DbRow): DonationAppeal {
  return {
    id: str(row, "id"),
    organizationId: str(row, "organization_id"),
    crisisId: strOrNull(row, "crisis_id"),
    title: str(row, "title"),
    description: str(row, "description"),
    appealType: str(row, "appeal_type") as DonationAppeal["appealType"],
    purpose: str(row, "purpose"),
    officialDestinationUrl: str(row, "official_destination_url"),
    destinationVerificationStatus: str(
      row,
      "destination_verification_status"
    ) as DonationAppeal["destinationVerificationStatus"],
    destinationLastCheckedAt: strOrNull(row, "destination_last_checked_at"),
    status: str(row, "status") as DonationAppeal["status"],
    processingModel: str(
      row,
      "processing_model"
    ) as DonationAppeal["processingModel"],
    reportingUrls: jparse<DonationAppeal["reportingUrls"]>(
      row,
      "reporting_urls"
    ),
    funding: jparse<DonationAppeal["funding"]>(row, "funding"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Opportunities
// ---------------------------------------------------------------------

export function opportunityToRow(opp: Opportunity): RowValues {
  return {
    id: opp.id,
    slug: opp.slug,
    organization_id: opp.organizationId,
    crisis_id: opp.crisisId,
    title: opp.title,
    description: opp.description,
    opportunity_type: opp.opportunityType,
    participation_mode: opp.participationMode,
    skills: jstr(opp.skills),
    location_label: opp.locationLabel,
    eligibility: opp.eligibility,
    required_qualifications: opp.requiredQualifications,
    time_commitment: opp.timeCommitment,
    safety_and_training_requirements: opp.safetyAndTrainingRequirements,
    application_url: opp.applicationUrl,
    verification_status: opp.verificationStatus,
    status: opp.status,
    closing_at: opp.closingAt,
    last_checked_at: opp.lastCheckedAt,
    ...attributionColumns(opp.attribution),
  };
}

export function opportunityFromRow(row: DbRow): Opportunity {
  return {
    id: str(row, "id"),
    slug: str(row, "slug"),
    organizationId: str(row, "organization_id"),
    crisisId: strOrNull(row, "crisis_id"),
    title: str(row, "title"),
    description: str(row, "description"),
    opportunityType: str(
      row,
      "opportunity_type"
    ) as Opportunity["opportunityType"],
    participationMode: str(
      row,
      "participation_mode"
    ) as Opportunity["participationMode"],
    skills: jparse<Opportunity["skills"]>(row, "skills"),
    locationLabel: strOrNull(row, "location_label"),
    eligibility: str(row, "eligibility"),
    requiredQualifications: str(row, "required_qualifications"),
    timeCommitment: str(row, "time_commitment"),
    safetyAndTrainingRequirements: str(row, "safety_and_training_requirements"),
    applicationUrl: strOrNull(row, "application_url"),
    verificationStatus: str(
      row,
      "verification_status"
    ) as Opportunity["verificationStatus"],
    status: str(row, "status") as Opportunity["status"],
    closingAt: strOrNull(row, "closing_at"),
    lastCheckedAt: strOrNull(row, "last_checked_at"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------

export function sourceToRow(source: Source): RowValues {
  return {
    id: source.id,
    name: source.name,
    source_type: source.sourceType,
    publisher: source.publisher,
    url: source.url,
    description: source.description,
    reliability_classification: source.reliabilityClassification,
    is_official_source: source.isOfficialSource ? 1 : 0,
    applicable_geographic_scope: source.applicableGeographicScope,
    ...attributionColumns(source.attribution),
  };
}

export function sourceFromRow(row: DbRow): Source {
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    sourceType: str(row, "source_type") as Source["sourceType"],
    publisher: str(row, "publisher"),
    url: str(row, "url"),
    description: str(row, "description"),
    reliabilityClassification: str(
      row,
      "reliability_classification"
    ) as Source["reliabilityClassification"],
    isOfficialSource: bool(row, "is_official_source"),
    applicableGeographicScope: str(row, "applicable_geographic_scope"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Evidence records (no attribution object in the contract)
// ---------------------------------------------------------------------

export function evidenceToRow(evidence: EvidenceRecord): RowValues {
  return {
    id: evidence.id,
    source_id: evidence.sourceId,
    related_entity_type: evidence.relatedEntityType,
    related_entity_id: evidence.relatedEntityId,
    claim: evidence.claim,
    geographic_scope: evidence.geographicScope,
    verification_status: evidence.verificationStatus,
    confidence: evidence.confidence,
    published_at: evidence.publishedAt,
    retrieved_at: evidence.retrievedAt,
    original_reference_url: evidence.originalReferenceUrl,
  };
}

export function evidenceFromRow(row: DbRow): EvidenceRecord {
  return {
    id: str(row, "id"),
    sourceId: str(row, "source_id"),
    relatedEntityType: str(
      row,
      "related_entity_type"
    ) as EvidenceRecord["relatedEntityType"],
    relatedEntityId: str(row, "related_entity_id"),
    claim: str(row, "claim"),
    geographicScope: str(row, "geographic_scope"),
    verificationStatus: str(
      row,
      "verification_status"
    ) as EvidenceRecord["verificationStatus"],
    confidence: str(row, "confidence") as EvidenceRecord["confidence"],
    publishedAt: str(row, "published_at"),
    retrievedAt: str(row, "retrieved_at"),
    originalReferenceUrl: strOrNull(row, "original_reference_url"),
  };
}

// ---------------------------------------------------------------------
// Impact records
// ---------------------------------------------------------------------

export function impactToRow(impact: ImpactRecord): RowValues {
  return {
    id: impact.id,
    organization_id: impact.organizationId,
    crisis_id: impact.crisisId,
    programme_name: impact.programmeName,
    category: impact.category,
    result: jstr(impact.result),
    reporting_period_starts_at: impact.reportingPeriod.startsAt,
    reporting_period_ends_at: impact.reportingPeriod.endsAt,
    verification_status: impact.verificationStatus,
    evidence_ids: jstr(impact.evidenceIds),
    remaining_challenges: impact.remainingChallenges,
    published_at: impact.publishedAt,
    ...attributionColumns(impact.attribution),
  };
}

export function impactFromRow(row: DbRow): ImpactRecord {
  return {
    id: str(row, "id"),
    organizationId: str(row, "organization_id"),
    crisisId: strOrNull(row, "crisis_id"),
    programmeName: str(row, "programme_name"),
    category: str(row, "category") as ImpactRecord["category"],
    result: jparse<ImpactRecord["result"]>(row, "result"),
    reportingPeriod: {
      startsAt: str(row, "reporting_period_starts_at"),
      endsAt: str(row, "reporting_period_ends_at"),
    },
    verificationStatus: str(
      row,
      "verification_status"
    ) as ImpactRecord["verificationStatus"],
    evidenceIds: jparse<ImpactRecord["evidenceIds"]>(row, "evidence_ids"),
    remainingChallenges: str(row, "remaining_challenges"),
    publishedAt: str(row, "published_at"),
    attribution: attributionFromRow(row),
  };
}

// ---------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------

export function storyToRow(story: Story): RowValues {
  return {
    id: story.id,
    slug: story.slug,
    title: story.title,
    summary: story.summary,
    body: story.body,
    category: story.category,
    crisis_id: story.crisisId,
    organization_ids: jstr(story.organizationIds),
    media_references: jstr(story.mediaReferences),
    publication_status: story.publicationStatus,
    published_at: story.publishedAt,
    ...attributionColumns(story.attribution),
  };
}

export function storyFromRow(row: DbRow): Story {
  return {
    id: str(row, "id"),
    slug: str(row, "slug"),
    title: str(row, "title"),
    summary: str(row, "summary"),
    body: str(row, "body"),
    category: str(row, "category") as Story["category"],
    crisisId: strOrNull(row, "crisis_id"),
    organizationIds: jparse<Story["organizationIds"]>(row, "organization_ids"),
    mediaReferences: jparse<Story["mediaReferences"]>(row, "media_references"),
    publicationStatus: str(
      row,
      "publication_status"
    ) as Story["publicationStatus"],
    publishedAt: strOrNull(row, "published_at"),
    attribution: attributionFromRow(row),
  };
}
