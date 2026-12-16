import { describe, expect, it } from "vitest";
import {
  crisisSchema,
  donationAppealSchema,
  impactRecordSchema,
  needSchema,
  organizationSchema,
  reportedQuantitySchema,
  storySchema,
  trustAssessmentSchema,
} from "./schemas";

const attribution = {
  sourceIds: ["src-ocha"],
  publishedAt: "2026-10-01T00:00:00Z",
  retrievedAt: "2026-11-01T00:00:00Z",
  reviewedAt: "2026-11-15T00:00:00Z",
  confidence: "medium" as const,
};

const validCrisis = {
  id: "example-crisis",
  slug: "example-crisis",
  name: "Example Crisis",
  category: "conflict" as const,
  description: "Example description for contract tests.",
  status: "ongoing" as const,
  regionIds: ["africa" as const],
  countries: [{ code: "SD", name: "Sudan" }],
  location: {
    latitude: 15.5,
    longitude: 32.53,
    precision: "approximate" as const,
    label: "Khartoum area",
  },
  startedAt: "2023-04-15T00:00:00Z",
  lastSignificantDevelopmentAt: "2026-11-10T00:00:00Z",
  severity: {
    level: "high" as const,
    basis: "Documented in source reports.",
    confidence: "medium" as const,
  },
  affectedPeople: {
    value: null,
    unit: "people",
    status: "unknown" as const,
    confidence: "low" as const,
  },
  keyStatistics: [],
  editorialFeatured: false,
  publicationStatus: "published" as const,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-15T00:00:00Z",
  attribution,
};

const validNeed = {
  id: "need-example-food",
  crisisId: "example-crisis",
  category: "food-and-nutrition" as const,
  description: "People need food assistance.",
  geographicScope: "Khartoum area",
  urgencyLevel: "high" as const,
  responsePhase: "immediate" as const,
  reportedQuantity: {
    value: 1000,
    unit: "people",
    status: "estimated" as const,
    confidence: "medium" as const,
  },
  reportedUnmetRequirement: {
    value: 600,
    unit: "people",
    status: "estimated" as const,
    confidence: "medium" as const,
  },
  documentedResponse: {
    coverageStatus: "partial" as const,
    description: "Some assistance documented by responders.",
    organizationIds: ["org-example"],
    confidence: "medium" as const,
  },
  attribution,
};

describe("crisis schema", () => {
  it("accepts a complete crisis with unknown affected-people quantity", () => {
    expect(crisisSchema.parse(validCrisis).id).toBe("example-crisis");
  });

  it("rejects a crisis missing source attribution", () => {
    const { attribution: _a, ...withoutAttribution } = validCrisis;
    expect(() =>
      crisisSchema.parse({ ...withoutAttribution, attribution: undefined })
    ).toThrow();
  });

  it("rejects attribution with no source ids", () => {
    expect(() =>
      crisisSchema.parse({
        ...validCrisis,
        attribution: { ...attribution, sourceIds: [] },
      })
    ).toThrow();
  });

  it("rejects retrieval before publication", () => {
    expect(() =>
      crisisSchema.parse({
        ...validCrisis,
        attribution: { ...attribution, retrievedAt: "2026-09-01T00:00:00Z" },
      })
    ).toThrow();
  });

  it("rejects review before retrieval", () => {
    expect(() =>
      crisisSchema.parse({
        ...validCrisis,
        attribution: { ...attribution, reviewedAt: "2026-10-15T00:00:00Z" },
      })
    ).toThrow();
  });

  it("rejects a composite score field (strict object, no score leakage)", () => {
    expect(() =>
      crisisSchema.parse({ ...validCrisis, compositeScore: 87 })
    ).toThrow();
    expect(() => crisisSchema.parse({ ...validCrisis, score: 87 })).toThrow();
    expect(() => crisisSchema.parse({ ...validCrisis, ranking: 1 })).toThrow();
  });

  it("rejects invalid crisis status and category", () => {
    expect(() =>
      crisisSchema.parse({ ...validCrisis, status: "live" })
    ).toThrow();
    expect(() =>
      crisisSchema.parse({ ...validCrisis, category: "everything" })
    ).toThrow();
  });

  it("rejects out-of-range coordinates", () => {
    expect(() =>
      crisisSchema.parse({
        ...validCrisis,
        location: { ...validCrisis.location, latitude: 999 },
      })
    ).toThrow();
  });
});

describe("reported quantity (unknown vs zero vs estimated)", () => {
  it("unknown means value is null, never zero", () => {
    expect(
      reportedQuantitySchema.parse({
        value: null,
        unit: "people",
        status: "unknown",
        confidence: "low",
      }).value
    ).toBeNull();
    expect(() =>
      reportedQuantitySchema.parse({
        value: 0,
        unit: "people",
        status: "unknown",
        confidence: "low",
      })
    ).toThrow();
  });

  it("zero is a real reported value only when confirmed or estimated", () => {
    expect(
      reportedQuantitySchema.parse({
        value: 0,
        unit: "people",
        status: "estimated",
        confidence: "medium",
      }).value
    ).toBe(0);
  });

  it("confirmed/estimated require a value and a unit", () => {
    expect(() =>
      reportedQuantitySchema.parse({
        value: null,
        unit: "people",
        status: "estimated",
        confidence: "medium",
      })
    ).toThrow();
    expect(() =>
      reportedQuantitySchema.parse({
        value: 10,
        unit: null,
        status: "confirmed",
        confidence: "high",
      })
    ).toThrow();
  });
});

describe("need schema", () => {
  it("accepts a need with documented partial response", () => {
    expect(needSchema.parse(validNeed).category).toBe("food-and-nutrition");
  });

  it("rejects substantial/partial coverage with no responding organizations", () => {
    expect(() =>
      needSchema.parse({
        ...validNeed,
        documentedResponse: {
          ...validNeed.documentedResponse,
          organizationIds: [],
        },
      })
    ).toThrow();
  });

  it("rejects unknown need category and urgency", () => {
    expect(() =>
      needSchema.parse({ ...validNeed, category: "general" })
    ).toThrow();
    expect(() =>
      needSchema.parse({ ...validNeed, urgencyLevel: "maximum" })
    ).toThrow();
  });
});

describe("organization schema (trust kept separate)", () => {
  const validOrganization = {
    id: "org-example",
    slug: "org-example",
    name: "Example Organization",
    description: "Example organization for contract tests.",
    organizationType: "international-organization" as const,
    registrationJurisdiction: "Exampleland",
    officialWebsiteUrl: "https://example.org/",
    publicContactEmail: null,
    geographicOperations: ["africa" as const],
    focusAreas: ["food-and-nutrition" as const],
    accountabilityLinks: [],
    programmes: [],
    publicationStatus: "published" as const,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-15T00:00:00Z",
    attribution,
  };

  it("accepts an organization without any trust field", () => {
    expect(organizationSchema.parse(validOrganization).id).toBe("org-example");
  });

  it("rejects trust classification stamped on the organization itself", () => {
    expect(() =>
      organizationSchema.parse({
        ...validOrganization,
        trustClassification: "VERIFIED",
      })
    ).toThrow();
    expect(() =>
      organizationSchema.parse({ ...validOrganization, trusted: true })
    ).toThrow();
  });
});

describe("trust assessment schema", () => {
  const base = {
    id: "trust-example",
    organizationId: "org-example",
    assessedAt: "2026-10-01T00:00:00Z",
    reviewExpiresAt: "2027-10-01T00:00:00Z",
    evidenceIds: ["ev-example"],
    reviewer: "SAVE THE WORLD review team",
    explanation: "Identity and accountability evidence reviewed.",
    decisionHistory: [],
    attribution,
  };

  it("accepts VERIFIED with evidence", () => {
    expect(
      trustAssessmentSchema.parse({ ...base, classification: "VERIFIED" })
        .classification
    ).toBe("VERIFIED");
  });

  it("rejects VERIFIED/REVIEWED with no evidence references", () => {
    expect(() =>
      trustAssessmentSchema.parse({
        ...base,
        classification: "VERIFIED",
        evidenceIds: [],
      })
    ).toThrow();
    expect(() =>
      trustAssessmentSchema.parse({
        ...base,
        classification: "REVIEWED",
        evidenceIds: [],
      })
    ).toThrow();
  });

  it("allows UNVERIFIED with no evidence, explanation still required", () => {
    expect(
      trustAssessmentSchema.parse({
        ...base,
        classification: "UNVERIFIED",
        evidenceIds: [],
      }).classification
    ).toBe("UNVERIFIED");
    expect(() =>
      trustAssessmentSchema.parse({
        ...base,
        classification: "UNVERIFIED",
        evidenceIds: [],
        explanation: "",
      })
    ).toThrow();
  });

  it("rejects expiry before assessment", () => {
    expect(() =>
      trustAssessmentSchema.parse({
        ...base,
        classification: "VERIFIED",
        reviewExpiresAt: "2026-01-01T00:00:00Z",
      })
    ).toThrow();
  });
});

describe("donation appeal schema", () => {
  const baseAppeal = {
    id: "appeal-example",
    organizationId: "org-example",
    crisisId: "example-crisis",
    title: "Example emergency appeal",
    description: "Example appeal supporting documented needs.",
    appealType: "emergency-response" as const,
    purpose: "Fund documented food assistance.",
    officialDestinationUrl: "https://example.org/donate",
    destinationVerificationStatus: "verified" as const,
    destinationLastCheckedAt: "2026-11-10T00:00:00Z",
    status: "active" as const,
    processingModel: "external-organization" as const,
    reportingUrls: ["https://example.org/reports"],
    funding: {
      requested: {
        amount: 100000,
        currency: "USD",
        status: "confirmed" as const,
        confidence: "high" as const,
      },
      pledged: null,
      received: {
        amount: null,
        currency: "USD",
        status: "unknown" as const,
        confidence: "low" as const,
      },
      assistanceDelivered: null,
    },
    attribution,
  };

  it("accepts an active appeal only with verified, checked destination", () => {
    expect(donationAppealSchema.parse(baseAppeal).status).toBe("active");
  });

  it("rejects active appeal with unverified destination", () => {
    expect(() =>
      donationAppealSchema.parse({
        ...baseAppeal,
        destinationVerificationStatus: "unverified",
      })
    ).toThrow();
  });

  it("rejects active appeal never checked", () => {
    expect(() =>
      donationAppealSchema.parse({
        ...baseAppeal,
        destinationLastCheckedAt: null,
      })
    ).toThrow();
  });

  it("keeps requested/pledged/received/delivered as distinct fields", () => {
    const parsed = donationAppealSchema.parse(baseAppeal);
    expect(Object.keys(parsed.funding).sort()).toEqual([
      "assistanceDelivered",
      "pledged",
      "received",
      "requested",
    ]);
    expect(() =>
      donationAppealSchema.parse({
        ...baseAppeal,
        funding: { ...baseAppeal.funding, donated: 5 },
      })
    ).toThrow();
  });

  it("rejects platform-collected donation processing model", () => {
    expect(() =>
      donationAppealSchema.parse({
        ...baseAppeal,
        processingModel: "platform-collects",
      })
    ).toThrow();
  });
});

describe("impact record and story schemas", () => {
  it("independently-verified impact requires evidence references", () => {
    const base = {
      id: "impact-example",
      organizationId: "org-example",
      crisisId: "example-crisis",
      programmeName: "Example programme",
      category: "assistance-delivered" as const,
      result: {
        value: 500,
        unit: "people assisted",
        status: "confirmed" as const,
        confidence: "high" as const,
      },
      reportingPeriod: {
        startsAt: "2026-01-01T00:00:00Z",
        endsAt: "2026-06-30T00:00:00Z",
      },
      verificationStatus: "independently-verified" as const,
      evidenceIds: [],
      remainingChallenges: "Access constraints remain.",
      publishedAt: "2026-11-01T00:00:00Z",
      attribution,
    };
    expect(() => impactRecordSchema.parse(base)).toThrow();
    expect(
      impactRecordSchema.parse({ ...base, evidenceIds: ["ev-example"] })
        .verificationStatus
    ).toBe("independently-verified");
  });

  it("published story requires publication date and sources", () => {
    const base = {
      id: "story-example",
      slug: "example-story",
      title: "Example story",
      summary: "Example summary.",
      body: "Example body text.",
      category: "response" as const,
      crisisId: null,
      organizationIds: [],
      mediaReferences: [],
      publicationStatus: "published" as const,
      publishedAt: null,
      attribution,
    };
    expect(() => storySchema.parse(base)).toThrow();
    expect(
      storySchema.parse({ ...base, publishedAt: "2026-11-01T00:00:00Z" }).slug
    ).toBe("example-story");
  });
});
