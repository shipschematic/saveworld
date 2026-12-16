import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCurrentTrustAssessment,
  isEligibleDonationDestination,
  isTrustAssessmentExpired,
  isTrustedDonationOrganization,
} from "./eligibility";
import type { DonationAppeal, Organization, TrustAssessment } from "./schemas";

const NOW = new Date("2026-06-15T12:00:00.000Z");

const org = {
  id: "org-example",
} as Organization;

function assessment(overrides: Partial<TrustAssessment> = {}): TrustAssessment {
  return {
    id: "trust-1",
    organizationId: "org-example",
    classification: "VERIFIED",
    assessedAt: "2026-01-01T00:00:00.000Z",
    reviewExpiresAt: null,
    evidenceIds: ["ev-1"],
    reviewer: "Editorial team",
    explanation: "Evidence reviewed",
    decisionHistory: [],
    attribution: {
      sourceIds: ["src-1"],
      publishedAt: "2026-01-01T00:00:00.000Z",
      retrievedAt: "2026-01-02T00:00:00.000Z",
      reviewedAt: "2026-01-03T00:00:00.000Z",
      confidence: "high",
    },
    ...overrides,
  };
}

describe("trust eligibility (spec §4.9)", () => {
  it("UNVERIFIED organization is never a trusted donation destination", () => {
    const assessments = [assessment({ classification: "UNVERIFIED" })];
    expect(isTrustedDonationOrganization(org, assessments, NOW)).toBe(false);
  });

  it("VERIFIED organization is a trusted donation destination", () => {
    expect(isTrustedDonationOrganization(org, [assessment()], NOW)).toBe(true);
  });

  it("REVIEWED organization is a trusted donation destination", () => {
    expect(
      isTrustedDonationOrganization(
        org,
        [assessment({ classification: "REVIEWED" })],
        NOW
      )
    ).toBe(true);
  });

  it("organization with no assessment is not trusted", () => {
    expect(isTrustedDonationOrganization(org, [], NOW)).toBe(false);
  });

  it("expired trust assessment no longer confers trusted status", () => {
    const expired = assessment({
      reviewExpiresAt: "2026-02-01T00:00:00.000Z",
    });
    expect(isTrustedDonationOrganization(org, [expired], NOW)).toBe(false);
  });

  it("latest assessment wins", () => {
    const assessments = [
      assessment({ classification: "VERIFIED" }),
      assessment({
        id: "trust-2",
        classification: "UNVERIFIED",
        assessedAt: "2026-05-01T00:00:00.000Z",
      }),
    ];
    expect(getCurrentTrustAssessment(org, assessments)?.classification).toBe(
      "UNVERIFIED"
    );
    expect(isTrustedDonationOrganization(org, assessments, NOW)).toBe(false);
  });
});

describe("donation destination eligibility", () => {
  const appeal = {
    id: "appeal-1",
    organizationId: "org-example",
    crisisId: null,
    title: "Appeal",
    description: "Description",
    appealType: "emergency-response",
    purpose: "Purpose",
    officialDestinationUrl: "https://example.org/donate",
    destinationVerificationStatus: "verified",
    destinationLastCheckedAt: "2026-06-01T00:00:00.000Z",
    status: "active",
    processingModel: "external-organization",
    reportingUrls: [],
    funding: {
      requested: null,
      pledged: null,
      received: null,
      assistanceDelivered: null,
    },
    attribution: {
      sourceIds: ["src-1"],
      publishedAt: "2026-01-01T00:00:00.000Z",
      retrievedAt: "2026-01-02T00:00:00.000Z",
      reviewedAt: "2026-01-03T00:00:00.000Z",
      confidence: "high",
    },
  } as DonationAppeal;

  it("active verified appeal from VERIFIED org is eligible", () => {
    expect(
      isEligibleDonationDestination(org, [assessment()], appeal, NOW)
    ).toBe(true);
  });

  it("unverified destination is never eligible", () => {
    expect(
      isEligibleDonationDestination(
        org,
        [assessment()],
        { ...appeal, destinationVerificationStatus: "unverified" },
        NOW
      )
    ).toBe(false);
  });

  it("UNVERIFIED org appeal is never eligible even with verified destination", () => {
    expect(
      isEligibleDonationDestination(
        org,
        [assessment({ classification: "UNVERIFIED" })],
        appeal,
        NOW
      )
    ).toBe(false);
  });

  it("paused appeal is not eligible", () => {
    expect(
      isEligibleDonationDestination(
        org,
        [assessment()],
        { ...appeal, status: "paused" },
        NOW
      )
    ).toBe(false);
  });

  it("expired trust blocks eligibility", () => {
    expect(
      isEligibleDonationDestination(
        org,
        [assessment({ reviewExpiresAt: "2026-02-01T00:00:00.000Z" })],
        appeal,
        NOW
      )
    ).toBe(false);
  });
});

describe("reference instant input (contract #22)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts an ISO string reference instant", () => {
    const expiring = assessment({
      reviewExpiresAt: "2026-02-01T00:00:00.000Z",
    });
    expect(isTrustAssessmentExpired(expiring, "2026-01-15T00:00:00.000Z")).toBe(
      false
    );
    expect(isTrustAssessmentExpired(expiring, "2026-06-15T00:00:00.000Z")).toBe(
      true
    );
    expect(
      isTrustedDonationOrganization(org, [expiring], "2026-01-15T00:00:00.000Z")
    ).toBe(true);
    expect(
      isTrustedDonationOrganization(org, [expiring], "2026-06-15T00:00:00.000Z")
    ).toBe(false);
  });

  it("omitted reference instant uses the real clock", () => {
    const expiring = assessment({
      reviewExpiresAt: "2026-02-01T00:00:00.000Z",
    });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T00:00:00.000Z"));
    expect(isTrustedDonationOrganization(org, [expiring])).toBe(true);
    vi.setSystemTime(new Date("2026-06-15T00:00:00.000Z"));
    expect(isTrustedDonationOrganization(org, [expiring])).toBe(false);
    expect(isTrustAssessmentExpired(expiring)).toBe(true);
  });
});
