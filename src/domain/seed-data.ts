import { domainDatasetSchema } from "./schemas";
import type {
  Attribution,
  DomainDataset,
  MoneyAmount,
  ReportedQuantity,
} from "./schemas";
import type { ConfidenceLevel } from "./enums";

/**
 * Curated sample dataset (spec §5 Phase 1, §4.8).
 *
 * This is SAMPLE data for development and design validation. It uses
 * real organizations and real source registries with qualitative,
 * source-attributable summaries that direct readers to the source for
 * live figures. It deliberately asserts NO crisis numbers: quantities
 * are `unknown` (null), never invented zeroes or estimates. Every
 * record carries attribution with publication, retrieval, and review
 * dates. The dataset is labelled sample at the dataset level and must
 * be visibly labelled wherever it is rendered; it must never be
 * presented as live production information.
 *
 * One organization is an explicitly fictional sample organization used
 * to demonstrate UNVERIFIED handling. One crisis record is stale at
 * capture time to demonstrate freshness handling.
 */

function attr(
  sourceIds: string[],
  publishedAt: string,
  retrievedAt: string,
  reviewedAt: string,
  confidence: ConfidenceLevel
): Attribution {
  return { sourceIds, publishedAt, retrievedAt, reviewedAt, confidence };
}

const unknownQuantity: ReportedQuantity = {
  value: null,
  unit: null,
  status: "unknown",
  confidence: "low",
};

const unknownMoney: MoneyAmount = {
  amount: null,
  currency: "USD",
  status: "unknown",
  confidence: "low",
};

const rawDataset: DomainDataset = {
  kind: "sample",
  label:
    "Sample data — illustrative only, not live crisis information. Verify current status at each named source.",
  capturedAt: "2026-06-15T12:00:00.000Z",

  sources: [
    {
      id: "src-unhcr-data",
      name: "UNHCR Data Portal",
      sourceType: "intergovernmental",
      publisher: "UNHCR",
      url: "https://data.unhcr.org/en",
      description:
        "UNHCR operational data portal covering displacement figures by country of origin and asylum. Sample registry entry — always verify figures at source.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-unhcr-data"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-reliefweb",
      name: "ReliefWeb",
      sourceType: "intergovernmental",
      publisher: "UN OCHA",
      url: "https://reliefweb.int/",
      description:
        "UN OCHA humanitarian information service aggregating reports, situation updates, and appeals. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-reliefweb"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-who",
      name: "World Health Organization",
      sourceType: "intergovernmental",
      publisher: "WHO",
      url: "https://www.who.int/",
      description:
        "WHO health emergency reporting and guidance. Sample registry entry — verify health figures at source.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-who"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-wfp",
      name: "World Food Programme",
      sourceType: "intergovernmental",
      publisher: "WFP",
      url: "https://www.wfp.org/",
      description:
        "WFP food security assessments, emergency appeals, and operational reporting. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-wfp"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-unicef",
      name: "UNICEF",
      sourceType: "intergovernmental",
      publisher: "UNICEF",
      url: "https://www.unicef.org/",
      description:
        "UNICEF child-focused humanitarian reporting. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-unicef"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-icrc",
      name: "International Committee of the Red Cross",
      sourceType: "humanitarian-organization",
      publisher: "ICRC",
      url: "https://www.icrc.org/",
      description:
        "ICRC operational updates and positions on armed conflict. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: false,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-icrc"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-msf",
      name: "Médecins Sans Frontières",
      sourceType: "humanitarian-organization",
      publisher: "MSF",
      url: "https://www.msf.org/",
      description:
        "MSF medical humanitarian reporting and activity updates. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: false,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-msf"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-unhcr-main",
      name: "UNHCR main site",
      sourceType: "intergovernmental",
      publisher: "UNHCR",
      url: "https://www.unhcr.org/",
      description:
        "UNHCR main website: appeals, operational stories, and country pages. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-unhcr-main"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-unocha",
      name: "UN OCHA",
      sourceType: "intergovernmental",
      publisher: "UN OCHA",
      url: "https://www.unocha.org/",
      description:
        "UN OCHA coordination and humanitarian response planning information. Sample registry entry.",
      reliabilityClassification: "high",
      isOfficialSource: true,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-unocha"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "src-saveworld-editorial",
      name: "SAVE THE WORLD editorial assessments (sample)",
      sourceType: "platform-editorial",
      publisher: "SAVE THE WORLD editorial team",
      url: "https://saveworld-d4p.pages.dev/sources",
      description:
        "Internal editorial trust-assessment basis for this sample dataset. In production, trust evidence must reference the underlying official and independent sources directly.",
      reliabilityClassification: "medium",
      isOfficialSource: false,
      applicableGeographicScope: "Global",
      attribution: attr(
        ["src-saveworld-editorial"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "medium"
      ),
    },
  ],

  crises: [
    {
      id: "crisis-sudan-conflict",
      slug: "sudan-conflict",
      name: "Sudan conflict (sample record)",
      category: "conflict",
      description:
        "Armed conflict in Sudan with large-scale displacement. Sample summary only — see UNHCR and WFP sources for current figures and status.",
      status: "deteriorating",
      regionIds: ["africa"],
      countries: [{ code: "SD", name: "Sudan" }],
      location: {
        latitude: 15.5,
        longitude: 30.5,
        precision: "approximate",
        label: "Sudan (approximate)",
      },
      startedAt: "2023-04-15T00:00:00.000Z",
      lastSignificantDevelopmentAt: null,
      severity: {
        level: "critical",
        basis:
          "UNHCR and WFP reporting of mass displacement and acute food insecurity; see sources for the current basis. Sample assessment.",
        confidence: "medium",
      },
      affectedPeople: unknownQuantity,
      keyStatistics: [
        {
          label:
            "People displaced — see UNHCR Data Portal for the current figure (not asserted in this sample)",
          quantity: unknownQuantity,
          attribution: attr(
            ["src-unhcr-data"],
            "2026-05-01T00:00:00.000Z",
            "2026-06-10T00:00:00.000Z",
            "2026-06-10T00:00:00.000Z",
            "medium"
          ),
        },
      ],
      editorialFeatured: true,
      publicationStatus: "published",
      createdAt: "2026-06-10T00:00:00.000Z",
      updatedAt: "2026-06-10T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-data", "src-wfp", "src-reliefweb"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "crisis-ukraine-war",
      slug: "ukraine-war",
      name: "Ukraine war (sample record)",
      category: "conflict",
      description:
        "International armed conflict in Ukraine with extensive displacement and shelter needs. Sample summary — see UNHCR and OCHA sources for current status.",
      status: "ongoing",
      regionIds: ["europe"],
      countries: [{ code: "UA", name: "Ukraine" }],
      location: {
        latitude: 49.0,
        longitude: 31.5,
        precision: "approximate",
        label: "Ukraine (approximate)",
      },
      startedAt: "2022-02-24T00:00:00.000Z",
      lastSignificantDevelopmentAt: null,
      severity: {
        level: "high",
        basis:
          "UNHCR reporting of continued displacement and shelter needs; see sources. Sample assessment.",
        confidence: "medium",
      },
      affectedPeople: unknownQuantity,
      keyStatistics: [],
      editorialFeatured: true,
      publicationStatus: "published",
      createdAt: "2026-06-10T00:00:00.000Z",
      updatedAt: "2026-06-12T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-data", "src-reliefweb"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "crisis-gaza-emergency",
      slug: "gaza-humanitarian-emergency",
      name: "Gaza humanitarian emergency (sample record)",
      category: "conflict",
      description:
        "Severe humanitarian conditions in Gaza including strain on health services. Sample summary — see WHO and OCHA sources for current status.",
      status: "deteriorating",
      regionIds: ["middle-east"],
      countries: [{ code: "PS", name: "Palestine" }],
      location: {
        latitude: 31.4,
        longitude: 34.4,
        precision: "approximate",
        label: "Gaza (approximate)",
      },
      startedAt: "2023-10-07T00:00:00.000Z",
      lastSignificantDevelopmentAt: null,
      severity: {
        level: "critical",
        basis:
          "WHO and OCHA reporting of severe health-system strain and unmet humanitarian needs; see sources. Sample assessment.",
        confidence: "medium",
      },
      affectedPeople: unknownQuantity,
      keyStatistics: [],
      editorialFeatured: false,
      publicationStatus: "published",
      createdAt: "2026-06-05T00:00:00.000Z",
      updatedAt: "2026-06-05T00:00:00.000Z",
      attribution: attr(
        ["src-who", "src-reliefweb"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-05T00:00:00.000Z",
        "2026-06-05T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "crisis-myanmar-earthquake",
      slug: "myanmar-earthquake-2025",
      name: "Myanmar earthquake 2025 (sample record)",
      category: "natural-disaster",
      description:
        "Earthquake in Myanmar in March 2025 with continuing shelter and recovery needs. Sample summary — see ReliefWeb/OCHA for current assessments. This record is intentionally stale at capture to demonstrate freshness handling.",
      status: "recovery",
      regionIds: ["asia-pacific"],
      countries: [{ code: "MM", name: "Myanmar" }],
      location: {
        latitude: 21.9,
        longitude: 96.0,
        precision: "approximate",
        label: "Myanmar (approximate)",
      },
      startedAt: "2025-03-28T00:00:00.000Z",
      lastSignificantDevelopmentAt: null,
      severity: {
        level: "moderate",
        basis:
          "OCHA situation reporting on shelter damage and recovery needs; see sources. Sample assessment, last reviewed March 2026.",
        confidence: "low",
      },
      affectedPeople: unknownQuantity,
      keyStatistics: [],
      editorialFeatured: false,
      publicationStatus: "published",
      createdAt: "2026-03-02T00:00:00.000Z",
      updatedAt: "2026-03-02T00:00:00.000Z",
      attribution: attr(
        ["src-reliefweb"],
        "2026-03-01T00:00:00.000Z",
        "2026-03-02T00:00:00.000Z",
        "2026-03-02T00:00:00.000Z",
        "low"
      ),
    },
  ],

  crisisUpdates: [
    {
      id: "update-sudan-displacement-2026-05",
      crisisId: "crisis-sudan-conflict",
      headline: "Displacement reporting continues — see UNHCR (sample update)",
      description:
        "UNHCR continues to report large-scale displacement in Sudan. This sample record asserts no figures; refer to the UNHCR Data Portal for current data.",
      developmentAt: "2026-05-20T00:00:00.000Z",
      publicationStatus: "published",
      verificationStatus: "reported",
      attribution: attr(
        ["src-unhcr-data"],
        "2026-05-20T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "update-ukraine-shelter-2026-04",
      crisisId: "crisis-ukraine-war",
      headline:
        "Shelter assistance programming continues — see UNHCR (sample update)",
      description:
        "UNHCR and partners report ongoing shelter assistance in Ukraine. Sample summary only; refer to source for coverage by region.",
      developmentAt: "2026-04-10T00:00:00.000Z",
      publicationStatus: "published",
      verificationStatus: "reported",
      attribution: attr(
        ["src-unhcr-data"],
        "2026-04-10T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
  ],

  needs: [
    {
      id: "need-sudan-food",
      crisisId: "crisis-sudan-conflict",
      category: "food-and-nutrition",
      description:
        "Food assistance needs in Sudan. Sample summary — WFP reports acute food insecurity; refer to WFP for current figures. Quantity and unmet requirement are not asserted here.",
      geographicScope: "Sudan",
      urgencyLevel: "critical",
      responsePhase: "immediate",
      reportedQuantity: unknownQuantity,
      reportedUnmetRequirement: unknownQuantity,
      documentedResponse: {
        coverageStatus: "unknown",
        description:
          "Coverage not assessed in this sample dataset; see WFP for current operational presence. Unknown is not the same as no response.",
        organizationIds: [],
        confidence: "low",
      },
      attribution: attr(
        ["src-wfp"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "need-sudan-shelter",
      crisisId: "crisis-sudan-conflict",
      category: "shelter-and-housing",
      description:
        "Emergency shelter needs for displaced people in Sudan. Sample summary — refer to UNHCR for current figures.",
      geographicScope: "Sudan",
      urgencyLevel: "critical",
      responsePhase: "immediate",
      reportedQuantity: unknownQuantity,
      reportedUnmetRequirement: unknownQuantity,
      documentedResponse: {
        coverageStatus: "unknown",
        description:
          "Coverage not assessed in this sample dataset; unknown must not be read as absence of response.",
        organizationIds: [],
        confidence: "low",
      },
      attribution: attr(
        ["src-unhcr-main"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "need-ukraine-shelter",
      crisisId: "crisis-ukraine-war",
      category: "shelter-and-housing",
      description:
        "Shelter and housing support needs in Ukraine. Sample summary — UNHCR reports shelter programmes; unmet figures are not asserted here.",
      geographicScope: "Ukraine",
      urgencyLevel: "high",
      responsePhase: "immediate",
      reportedQuantity: unknownQuantity,
      reportedUnmetRequirement: unknownQuantity,
      documentedResponse: {
        coverageStatus: "partial",
        description:
          "UNHCR and partners report shelter programmes; coverage varies by region. Sample summary — verify at source.",
        organizationIds: ["org-unhcr"],
        confidence: "medium",
      },
      attribution: attr(
        ["src-unhcr-data"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "need-gaza-healthcare",
      crisisId: "crisis-gaza-emergency",
      category: "healthcare",
      description:
        "Healthcare needs in Gaza under severe system strain. Sample summary — refer to WHO and OCHA for current status.",
      geographicScope: "Gaza",
      urgencyLevel: "critical",
      responsePhase: "immediate",
      reportedQuantity: unknownQuantity,
      reportedUnmetRequirement: unknownQuantity,
      documentedResponse: {
        coverageStatus: "unknown",
        description:
          "Coverage not assessed in this sample dataset; unknown must not be read as absence of response.",
        organizationIds: [],
        confidence: "low",
      },
      attribution: attr(
        ["src-who"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-05T00:00:00.000Z",
        "2026-06-05T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "need-myanmar-shelter",
      crisisId: "crisis-myanmar-earthquake",
      category: "shelter-and-housing",
      description:
        "Shelter repair and transitional housing needs after the Myanmar earthquake. Sample summary, last reviewed March 2026 — refer to ReliefWeb/OCHA for current assessments.",
      geographicScope: "Myanmar",
      urgencyLevel: "moderate",
      responsePhase: "recovery",
      reportedQuantity: unknownQuantity,
      reportedUnmetRequirement: unknownQuantity,
      documentedResponse: {
        coverageStatus: "unknown",
        description:
          "Coverage not assessed in this sample dataset and this record is stale; unknown must not be read as absence of response.",
        organizationIds: [],
        confidence: "low",
      },
      attribution: attr(
        ["src-reliefweb"],
        "2026-03-01T00:00:00.000Z",
        "2026-03-02T00:00:00.000Z",
        "2026-03-02T00:00:00.000Z",
        "low"
      ),
    },
  ],

  organizations: [
    {
      id: "org-wfp",
      slug: "world-food-programme",
      name: "World Food Programme",
      description:
        "UN agency providing food assistance. Registration on this platform is a sample record — donations go only through WFP's official website.",
      organizationType: "international-organization",
      registrationJurisdiction: "Intergovernmental organization",
      officialWebsiteUrl: "https://www.wfp.org/",
      publicContactEmail: null,
      geographicOperations: [
        "africa",
        "asia-pacific",
        "europe",
        "middle-east",
        "americas",
      ],
      focusAreas: ["food-and-nutrition", "logistics"],
      accountabilityLinks: [
        { label: "WFP official site", url: "https://www.wfp.org/" },
      ],
      programmes: [
        {
          name: "Emergency food assistance (sample summary)",
          description:
            "Food assistance operations; see WFP for current country programmes.",
        },
      ],
      publicationStatus: "published",
      createdAt: "2026-06-08T00:00:00.000Z",
      updatedAt: "2026-06-08T00:00:00.000Z",
      attribution: attr(
        ["src-wfp"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "org-unhcr",
      slug: "unhcr",
      name: "UNHCR",
      description:
        "UN refugee agency. Sample record — donations and current information via UNHCR's official website.",
      organizationType: "international-organization",
      registrationJurisdiction: "Intergovernmental organization",
      officialWebsiteUrl: "https://www.unhcr.org/",
      publicContactEmail: null,
      geographicOperations: [
        "africa",
        "asia-pacific",
        "europe",
        "middle-east",
        "americas",
      ],
      focusAreas: ["displacement-support", "shelter-and-housing", "protection"],
      accountabilityLinks: [
        { label: "UNHCR Data Portal", url: "https://data.unhcr.org/en" },
      ],
      programmes: [
        {
          name: "Displacement and shelter support (sample summary)",
          description:
            "Support to displaced people; see UNHCR for current operations.",
        },
      ],
      publicationStatus: "published",
      createdAt: "2026-06-08T00:00:00.000Z",
      updatedAt: "2026-06-08T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-main"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "org-msf",
      slug: "medecins-sans-frontieres",
      name: "Médecins Sans Frontières",
      description:
        "International medical humanitarian organization. Sample record — official information via MSF's website.",
      organizationType: "international-organization",
      registrationJurisdiction:
        "International NGO (multiple national sections)",
      officialWebsiteUrl: "https://www.msf.org/",
      publicContactEmail: null,
      geographicOperations: ["africa", "asia-pacific", "europe", "middle-east"],
      focusAreas: ["healthcare", "public-health"],
      accountabilityLinks: [
        { label: "MSF official site", url: "https://www.msf.org/" },
      ],
      programmes: [
        {
          name: "Medical care programmes (sample summary)",
          description:
            "Emergency and ongoing medical care; see MSF for current projects.",
        },
      ],
      publicationStatus: "published",
      createdAt: "2026-06-08T00:00:00.000Z",
      updatedAt: "2026-06-08T00:00:00.000Z",
      attribution: attr(
        ["src-msf"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "org-who",
      slug: "world-health-organization",
      name: "World Health Organization",
      description:
        "UN specialized health agency. Sample record — guidance and reporting via WHO's official website.",
      organizationType: "international-organization",
      registrationJurisdiction: "Intergovernmental organization",
      officialWebsiteUrl: "https://www.who.int/",
      publicContactEmail: null,
      geographicOperations: [
        "africa",
        "asia-pacific",
        "europe",
        "middle-east",
        "americas",
      ],
      focusAreas: ["healthcare", "public-health"],
      accountabilityLinks: [
        { label: "WHO official site", url: "https://www.who.int/" },
      ],
      programmes: [
        {
          name: "Health emergency guidance (sample summary)",
          description: "Health system support and emergency guidance; see WHO.",
        },
      ],
      publicationStatus: "published",
      createdAt: "2026-06-08T00:00:00.000Z",
      updatedAt: "2026-06-08T00:00:00.000Z",
      attribution: attr(
        ["src-who"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "org-example-collective",
      slug: "example-community-relief-collective",
      name: "Example Community Relief Collective (sample organization — not a real organization)",
      description:
        "Fictional sample organization included only to demonstrate UNVERIFIED handling. It is not a real organization and must never be presented as a donation destination.",
      organizationType: "community-group",
      registrationJurisdiction: null,
      officialWebsiteUrl: "https://example.org/",
      publicContactEmail: null,
      geographicOperations: ["africa"],
      focusAreas: ["food-and-nutrition", "shelter-and-housing"],
      accountabilityLinks: [],
      programmes: [],
      publicationStatus: "published",
      createdAt: "2026-06-08T00:00:00.000Z",
      updatedAt: "2026-06-08T00:00:00.000Z",
      attribution: attr(
        ["src-saveworld-editorial"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "low"
      ),
    },
  ],

  trustAssessments: [
    {
      id: "trust-wfp",
      organizationId: "org-wfp",
      classification: "VERIFIED",
      assessedAt: "2026-06-08T00:00:00.000Z",
      reviewExpiresAt: "2026-12-01T00:00:00.000Z",
      evidenceIds: ["ev-wfp-trust"],
      reviewer: "SAVE THE WORLD editorial team (sample assessment)",
      explanation:
        "Sample assessment: WFP official presence and accountability reporting reviewed against the source registry. Re-verify at source before relying on this classification.",
      decisionHistory: [
        {
          classification: "VERIFIED",
          decidedAt: "2026-06-08T00:00:00.000Z",
          explanation: "Initial sample assessment recorded 2026-06-08.",
        },
      ],
      attribution: attr(
        ["src-saveworld-editorial", "src-wfp"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-09T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "trust-unhcr",
      organizationId: "org-unhcr",
      classification: "VERIFIED",
      assessedAt: "2026-06-08T00:00:00.000Z",
      reviewExpiresAt: "2026-12-01T00:00:00.000Z",
      evidenceIds: ["ev-unhcr-trust"],
      reviewer: "SAVE THE WORLD editorial team (sample assessment)",
      explanation:
        "Sample assessment: UNHCR official presence and reporting reviewed against the source registry. Re-verify at source.",
      decisionHistory: [
        {
          classification: "VERIFIED",
          decidedAt: "2026-06-08T00:00:00.000Z",
          explanation: "Initial sample assessment recorded 2026-06-08.",
        },
      ],
      attribution: attr(
        ["src-saveworld-editorial", "src-unhcr-main"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-09T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "trust-msf",
      organizationId: "org-msf",
      classification: "REVIEWED",
      assessedAt: "2026-06-08T00:00:00.000Z",
      reviewExpiresAt: "2026-12-01T00:00:00.000Z",
      evidenceIds: ["ev-msf-trust"],
      reviewer: "SAVE THE WORLD editorial team (sample assessment)",
      explanation:
        "Sample assessment: MSF official presence and reporting reviewed; classified REVIEWED in this sample. Re-verify at source.",
      decisionHistory: [
        {
          classification: "REVIEWED",
          decidedAt: "2026-06-08T00:00:00.000Z",
          explanation: "Initial sample assessment recorded 2026-06-08.",
        },
      ],
      attribution: attr(
        ["src-saveworld-editorial", "src-msf"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-09T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "trust-who",
      organizationId: "org-who",
      classification: "VERIFIED",
      assessedAt: "2026-06-08T00:00:00.000Z",
      reviewExpiresAt: "2026-12-01T00:00:00.000Z",
      evidenceIds: ["ev-who-trust"],
      reviewer: "SAVE THE WORLD editorial team (sample assessment)",
      explanation:
        "Sample assessment: WHO official presence reviewed against the source registry. Re-verify at source.",
      decisionHistory: [
        {
          classification: "VERIFIED",
          decidedAt: "2026-06-08T00:00:00.000Z",
          explanation: "Initial sample assessment recorded 2026-06-08.",
        },
      ],
      attribution: attr(
        ["src-saveworld-editorial", "src-who"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-09T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "high"
      ),
    },
    {
      id: "trust-example-collective",
      organizationId: "org-example-collective",
      classification: "UNVERIFIED",
      assessedAt: "2026-06-08T00:00:00.000Z",
      reviewExpiresAt: null,
      evidenceIds: [],
      reviewer: "SAVE THE WORLD editorial team (sample assessment)",
      explanation:
        "Sample organization: no verifiable registration, reporting, or official presence found at assessment time. Classified UNVERIFIED and excluded from trusted donation destinations.",
      decisionHistory: [
        {
          classification: "UNVERIFIED",
          decidedAt: "2026-06-08T00:00:00.000Z",
          explanation: "Initial sample assessment recorded 2026-06-08.",
        },
      ],
      attribution: attr(
        ["src-saveworld-editorial"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "low"
      ),
    },
  ],

  organizationCrisisRelationships: [
    {
      id: "rel-wfp-sudan",
      organizationId: "org-wfp",
      crisisId: "crisis-sudan-conflict",
      role: "operational-lead",
      geographicArea: "Sudan",
      focusAreas: ["food-and-nutrition", "logistics"],
      evidenceIds: ["ev-sudan-food"],
      status: "active",
      lastConfirmedAt: "2026-06-10T00:00:00.000Z",
      attribution: attr(
        ["src-wfp"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "rel-unhcr-sudan",
      organizationId: "org-unhcr",
      crisisId: "crisis-sudan-conflict",
      role: "coordinator",
      geographicArea: "Sudan",
      focusAreas: ["displacement-support", "shelter-and-housing", "protection"],
      evidenceIds: ["ev-sudan-displacement"],
      status: "active",
      lastConfirmedAt: "2026-06-10T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-data"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "rel-unhcr-ukraine",
      organizationId: "org-unhcr",
      crisisId: "crisis-ukraine-war",
      role: "implementing-partner",
      geographicArea: "Ukraine",
      focusAreas: ["shelter-and-housing", "displacement-support"],
      evidenceIds: ["ev-ukraine-shelter"],
      status: "active",
      lastConfirmedAt: "2026-06-12T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-data"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "rel-msf-gaza",
      organizationId: "org-msf",
      crisisId: "crisis-gaza-emergency",
      role: "implementing-partner",
      geographicArea: "Gaza",
      focusAreas: ["healthcare"],
      evidenceIds: ["ev-gaza-health"],
      status: "active",
      lastConfirmedAt: "2026-06-05T00:00:00.000Z",
      attribution: attr(
        ["src-who"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-05T00:00:00.000Z",
        "2026-06-05T00:00:00.000Z",
        "medium"
      ),
    },
  ],

  donationAppeals: [
    {
      id: "appeal-wfp-sudan",
      organizationId: "org-wfp",
      crisisId: "crisis-sudan-conflict",
      title: "WFP emergency appeal for Sudan (sample record)",
      description:
        "Sample record pointing to WFP's official donation channel. Funding figures are not asserted in this sample — see WFP for current appeal status and reporting.",
      appealType: "emergency-response",
      purpose:
        "Food assistance through WFP official channels (summary — see destination).",
      officialDestinationUrl: "https://www.wfp.org/",
      destinationVerificationStatus: "verified",
      destinationLastCheckedAt: "2026-06-12T00:00:00.000Z",
      status: "active",
      processingModel: "external-organization",
      reportingUrls: ["https://www.wfp.org/"],
      funding: {
        requested: unknownMoney,
        pledged: unknownMoney,
        received: unknownMoney,
        assistanceDelivered: null,
      },
      attribution: attr(
        ["src-wfp"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "appeal-unhcr-ukraine",
      organizationId: "org-unhcr",
      crisisId: "crisis-ukraine-war",
      title: "UNHCR Ukraine appeal (sample record)",
      description:
        "Sample record pointing to UNHCR's official channels. Funding figures are not asserted in this sample — see UNHCR for current status.",
      appealType: "emergency-response",
      purpose:
        "Support to displaced people in Ukraine through UNHCR (summary — see destination).",
      officialDestinationUrl: "https://www.unhcr.org/",
      destinationVerificationStatus: "verified",
      destinationLastCheckedAt: "2026-06-12T00:00:00.000Z",
      status: "active",
      processingModel: "external-organization",
      reportingUrls: ["https://www.unhcr.org/"],
      funding: {
        requested: unknownMoney,
        pledged: unknownMoney,
        received: unknownMoney,
        assistanceDelivered: null,
      },
      attribution: attr(
        ["src-unhcr-main"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "appeal-example-collective",
      organizationId: "org-example-collective",
      crisisId: "crisis-sudan-conflict",
      title:
        "Example Collective appeal (sample — paused, destination unverified)",
      description:
        "Deliberately paused sample appeal for the fictional UNVERIFIED organization. It must never be presented as a trusted donation destination.",
      appealType: "emergency-response",
      purpose: "Sample record only — no real destination exists.",
      officialDestinationUrl: "https://example.org/donate",
      destinationVerificationStatus: "unverified",
      destinationLastCheckedAt: null,
      status: "paused",
      processingModel: "external-organization",
      reportingUrls: [],
      funding: {
        requested: unknownMoney,
        pledged: unknownMoney,
        received: unknownMoney,
        assistanceDelivered: null,
      },
      attribution: attr(
        ["src-saveworld-editorial"],
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "2026-06-08T00:00:00.000Z",
        "low"
      ),
    },
  ],

  opportunities: [
    {
      id: "opp-wfp-logistics-remote",
      slug: "wfp-logistics-remote-sample",
      organizationId: "org-wfp",
      crisisId: "crisis-sudan-conflict",
      title: "Logistics support roles (sample record — verify at WFP)",
      description:
        "Sample record indicating the kind of remote logistics expertise WFP-type operations may list. No specific vacancy is asserted — see WFP for current openings and requirements.",
      opportunityType: "logistics",
      participationMode: "remote",
      skills: ["logistics coordination", "data analysis"],
      locationLabel: "Remote (sample record)",
      eligibility: "See WFP listings for current eligibility (sample summary).",
      requiredQualifications: "See WFP listings (sample summary).",
      timeCommitment: "See WFP listings (sample summary).",
      safetyAndTrainingRequirements: "See WFP listings (sample summary).",
      applicationUrl: "https://www.wfp.org/",
      verificationStatus: "verified",
      status: "open",
      closingAt: null,
      lastCheckedAt: "2026-06-12T00:00:00.000Z",
      attribution: attr(
        ["src-wfp"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "opp-msf-healthcare-remote",
      slug: "msf-healthcare-expertise-sample",
      organizationId: "org-msf",
      crisisId: "crisis-gaza-emergency",
      title: "Healthcare expertise roles (sample record — verify at MSF)",
      description:
        "Sample record indicating the kind of professional-expertise routes MSF-type organizations may list. No specific posting is asserted — see MSF for current roles.",
      opportunityType: "professional-expertise",
      participationMode: "remote",
      skills: ["clinical care", "public health"],
      locationLabel: "Remote (sample record)",
      eligibility: "See MSF listings for current eligibility (sample summary).",
      requiredQualifications: "See MSF listings (sample summary).",
      timeCommitment: "See MSF listings (sample summary).",
      safetyAndTrainingRequirements: "See MSF listings (sample summary).",
      applicationUrl: "https://www.msf.org/",
      verificationStatus: "reviewed",
      status: "open",
      closingAt: null,
      lastCheckedAt: "2026-06-11T00:00:00.000Z",
      attribution: attr(
        ["src-msf"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-11T00:00:00.000Z",
        "2026-06-11T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "opp-unhcr-shelter-remote",
      slug: "unhcr-shelter-support-sample",
      organizationId: "org-unhcr",
      crisisId: "crisis-ukraine-war",
      title: "Shelter support volunteering (sample record — verify at UNHCR)",
      description:
        "Sample record indicating remote shelter-support volunteering routes of the kind UNHCR-type operations may list. No specific posting is asserted — see UNHCR for current opportunities.",
      opportunityType: "remote-volunteering",
      participationMode: "remote",
      skills: ["shelter programming"],
      locationLabel: "Remote (sample record)",
      eligibility:
        "See UNHCR listings for current eligibility (sample summary).",
      requiredQualifications: "See UNHCR listings (sample summary).",
      timeCommitment: "See UNHCR listings (sample summary).",
      safetyAndTrainingRequirements: "See UNHCR listings (sample summary).",
      applicationUrl: "https://www.unhcr.org/",
      verificationStatus: "verified",
      status: "open",
      closingAt: null,
      lastCheckedAt: "2026-06-12T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-main"],
        "2026-06-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
  ],

  evidenceRecords: [
    {
      id: "ev-sudan-displacement",
      sourceId: "src-unhcr-data",
      relatedEntityType: "crisis",
      relatedEntityId: "crisis-sudan-conflict",
      claim:
        "UNHCR reports continued large-scale displacement in Sudan; refer to the UNHCR Data Portal for current figures. Sample evidence summary.",
      geographicScope: "Sudan",
      verificationStatus: "reported",
      confidence: "medium",
      publishedAt: "2026-05-01T00:00:00.000Z",
      retrievedAt: "2026-06-10T00:00:00.000Z",
      originalReferenceUrl: "https://data.unhcr.org/en",
    },
    {
      id: "ev-sudan-food",
      sourceId: "src-wfp",
      relatedEntityType: "need",
      relatedEntityId: "need-sudan-food",
      claim:
        "WFP reports acute food insecurity in Sudan; dimensions and figures must be verified at source. Sample evidence summary.",
      geographicScope: "Sudan",
      verificationStatus: "reported",
      confidence: "medium",
      publishedAt: "2026-05-01T00:00:00.000Z",
      retrievedAt: "2026-06-10T00:00:00.000Z",
      originalReferenceUrl: "https://www.wfp.org/",
    },
    {
      id: "ev-ukraine-shelter",
      sourceId: "src-unhcr-data",
      relatedEntityType: "need",
      relatedEntityId: "need-ukraine-shelter",
      claim:
        "UNHCR reports shelter assistance programmes in Ukraine; refer to source for coverage by region. Sample evidence summary.",
      geographicScope: "Ukraine",
      verificationStatus: "reported",
      confidence: "medium",
      publishedAt: "2026-05-01T00:00:00.000Z",
      retrievedAt: "2026-06-12T00:00:00.000Z",
      originalReferenceUrl: "https://data.unhcr.org/en",
    },
    {
      id: "ev-gaza-health",
      sourceId: "src-who",
      relatedEntityType: "need",
      relatedEntityId: "need-gaza-healthcare",
      claim:
        "WHO reports severe strain on health services in Gaza; refer to WHO and OCHA for current status. Sample evidence summary.",
      geographicScope: "Gaza",
      verificationStatus: "reported",
      confidence: "medium",
      publishedAt: "2026-05-01T00:00:00.000Z",
      retrievedAt: "2026-06-05T00:00:00.000Z",
      originalReferenceUrl: "https://www.who.int/",
    },
    {
      id: "ev-myanmar-shelter",
      sourceId: "src-reliefweb",
      relatedEntityType: "need",
      relatedEntityId: "need-myanmar-shelter",
      claim:
        "ReliefWeb/OCHA reporting covers earthquake shelter needs in Myanmar; refer to source for current assessments. Sample evidence summary, last retrieved March 2026.",
      geographicScope: "Myanmar",
      verificationStatus: "reported",
      confidence: "low",
      publishedAt: "2026-03-01T00:00:00.000Z",
      retrievedAt: "2026-03-02T00:00:00.000Z",
      originalReferenceUrl: "https://reliefweb.int/",
    },
    {
      id: "ev-wfp-trust",
      sourceId: "src-saveworld-editorial",
      relatedEntityType: "organization",
      relatedEntityId: "org-wfp",
      claim:
        "Sample trust assessment basis: official organizational presence and accountability reporting reviewed 2026-06-08. Re-verify at source.",
      geographicScope: "Global",
      verificationStatus: "confirmed",
      confidence: "high",
      publishedAt: "2026-06-08T00:00:00.000Z",
      retrievedAt: "2026-06-09T00:00:00.000Z",
      originalReferenceUrl: "https://www.wfp.org/",
    },
    {
      id: "ev-unhcr-trust",
      sourceId: "src-saveworld-editorial",
      relatedEntityType: "organization",
      relatedEntityId: "org-unhcr",
      claim:
        "Sample trust assessment basis: official organizational presence and reporting reviewed 2026-06-08. Re-verify at source.",
      geographicScope: "Global",
      verificationStatus: "confirmed",
      confidence: "high",
      publishedAt: "2026-06-08T00:00:00.000Z",
      retrievedAt: "2026-06-09T00:00:00.000Z",
      originalReferenceUrl: "https://www.unhcr.org/",
    },
    {
      id: "ev-msf-trust",
      sourceId: "src-saveworld-editorial",
      relatedEntityType: "organization",
      relatedEntityId: "org-msf",
      claim:
        "Sample trust assessment basis: official organizational presence and reporting reviewed 2026-06-08. Re-verify at source.",
      geographicScope: "Global",
      verificationStatus: "confirmed",
      confidence: "high",
      publishedAt: "2026-06-08T00:00:00.000Z",
      retrievedAt: "2026-06-09T00:00:00.000Z",
      originalReferenceUrl: "https://www.msf.org/",
    },
    {
      id: "ev-who-trust",
      sourceId: "src-saveworld-editorial",
      relatedEntityType: "organization",
      relatedEntityId: "org-who",
      claim:
        "Sample trust assessment basis: official organizational presence reviewed 2026-06-08. Re-verify at source.",
      geographicScope: "Global",
      verificationStatus: "confirmed",
      confidence: "high",
      publishedAt: "2026-06-08T00:00:00.000Z",
      retrievedAt: "2026-06-09T00:00:00.000Z",
      originalReferenceUrl: "https://www.who.int/",
    },
  ],

  impactRecords: [
    {
      id: "impact-wfp-sudan-food",
      organizationId: "org-wfp",
      crisisId: "crisis-sudan-conflict",
      programmeName: "Emergency food assistance in Sudan (sample summary)",
      category: "assistance-delivered",
      result: unknownQuantity,
      reportingPeriod: {
        startsAt: "2026-01-01T00:00:00.000Z",
        endsAt: "2026-03-31T00:00:00.000Z",
      },
      verificationStatus: "organization-reported",
      evidenceIds: [],
      remainingChallenges:
        "Access constraints and funding gaps are reported by WFP; see source for current status. No result quantity is asserted in this sample.",
      publishedAt: "2026-05-01T00:00:00.000Z",
      attribution: attr(
        ["src-wfp"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "2026-06-10T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "impact-unhcr-ukraine-shelter",
      organizationId: "org-unhcr",
      crisisId: "crisis-ukraine-war",
      programmeName: "Shelter assistance in Ukraine (sample summary)",
      category: "assistance-delivered",
      result: unknownQuantity,
      reportingPeriod: {
        startsAt: "2026-01-01T00:00:00.000Z",
        endsAt: "2026-03-31T00:00:00.000Z",
      },
      verificationStatus: "organization-reported",
      evidenceIds: [],
      remainingChallenges:
        "Ongoing shelter needs are reported by UNHCR; see source for current status. No result quantity is asserted in this sample.",
      publishedAt: "2026-05-01T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-main"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
  ],

  stories: [
    {
      id: "story-ukraine-shelter-sample",
      slug: "ukraine-shelter-support-sample",
      title:
        "Shelter support in Ukraine: what agencies report (sample summary)",
      summary:
        "A sample editorial summary of agency-reported shelter support in Ukraine, directing readers to UNHCR for current information.",
      body: "UNHCR and partners report shelter assistance programmes in Ukraine, with coverage varying by region. This sample story asserts no individual outcomes, names, or figures; readers should follow the linked UNHCR reporting for current, attributable information. Any future published story in production must be based on consented interviews and verified reporting, with media rights confirmed.",
      category: "response",
      crisisId: "crisis-ukraine-war",
      organizationIds: ["org-unhcr"],
      mediaReferences: [],
      publicationStatus: "published",
      publishedAt: "2026-05-15T00:00:00.000Z",
      attribution: attr(
        ["src-unhcr-data"],
        "2026-05-01T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "2026-06-12T00:00:00.000Z",
        "medium"
      ),
    },
    {
      id: "story-myanmar-recovery-sample",
      slug: "myanmar-earthquake-recovery-sample",
      title:
        "Myanmar earthquake recovery: early shelter efforts (sample summary)",
      summary:
        "A sample summary of early shelter efforts after the Myanmar earthquake, based on OCHA/ReliefWeb reporting categories. This record is stale at capture and must be re-verified before any republication.",
      body: "Following the March 2025 earthquake in Myanmar, humanitarian agencies reported shelter and recovery needs. This sample story is intentionally dated and stale: it asserts no current conditions and must not be treated as live information. Refer to ReliefWeb/OCHA for current assessments before using any part of it.",
      category: "recovery",
      crisisId: "crisis-myanmar-earthquake",
      organizationIds: [],
      mediaReferences: [],
      publicationStatus: "published",
      publishedAt: "2026-03-15T00:00:00.000Z",
      attribution: attr(
        ["src-reliefweb"],
        "2026-03-01T00:00:00.000Z",
        "2026-03-02T00:00:00.000Z",
        "2026-03-02T00:00:00.000Z",
        "low"
      ),
    },
  ],
};

/**
 * Parsed at import time: a malformed seed dataset fails loudly here
 * rather than rendering invented structure downstream.
 *
 * The `/*@__PURE__*\/` annotation lets the production bundler
 * tree-shake this module out of the frontend bundle when no frontend
 * code imports `sampleDataset` (ticket 13: the frontend reads the
 * D1-backed API instead; this module remains for worker seeding and
 * tests). Do not remove it without re-checking bundle contents.
 */
export const sampleDataset: DomainDataset =
  /*@__PURE__*/ domainDatasetSchema.parse(rawDataset);

/** Alias for later tickets that prefer a SEED_* name. */
export const SEED_DATASET = sampleDataset;
