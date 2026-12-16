import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeFreshness,
  getAttributionFreshness,
  isStale,
} from "./freshness";
import {
  isEligibleDonationDestination,
  isTrustAssessmentExpired,
  isTrustedDonationOrganization,
} from "./eligibility";
import { resolveReferenceInstant } from "./reference-instant";
import type {
  Attribution,
  DonationAppeal,
  Organization,
  TrustAssessment,
} from "./schemas";

const NOW = "2026-12-16T00:00:00Z";
const NOW_DATE = new Date("2026-06-15T12:00:00.000Z");

const org = { id: "org-example" } as Organization;

function attribution(reviewedAt: string): Attribution {
  return {
    sourceIds: ["src-ocha"],
    publishedAt: "2026-10-01T00:00:00Z",
    retrievedAt: "2026-11-01T00:00:00Z",
    reviewedAt,
    confidence: "medium",
  };
}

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
    attribution: attribution("2026-01-03T00:00:00Z"),
    ...overrides,
  };
}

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
  attribution: attribution("2026-01-03T00:00:00Z"),
} as DonationAppeal;

afterEach(() => {
  vi.useRealTimers();
});

describe("resolveReferenceInstant", () => {
  it("defaults to the real current instant when none is injected", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T00:00:00.000Z"));
    expect(resolveReferenceInstant().toISOString()).toBe(
      "2026-12-16T00:00:00.000Z"
    );
    expect(resolveReferenceInstant(undefined).toISOString()).toBe(
      "2026-12-16T00:00:00.000Z"
    );
  });

  it("accepts an injected Date instant", () => {
    expect(resolveReferenceInstant(NOW_DATE)).toBe(NOW_DATE);
  });

  it("accepts an injected ISO string instant", () => {
    expect(resolveReferenceInstant(NOW).getTime()).toBe(
      new Date(NOW).getTime()
    );
  });
});

describe("freshness at the reference instant", () => {
  // Boundaries are the existing 30/90-day thresholds from freshness.ts:
  // <=30 days current, 31-90 aging, >90 stale. No new threshold is introduced.
  it("classifies current and stale freshness at fixed instants", () => {
    expect(computeFreshness("2026-11-16T00:00:00Z", NOW)).toBe("current");
    expect(computeFreshness("2026-03-01T00:00:00Z", NOW_DATE)).toBe("stale");
  });

  it("classifies ageing and stale outcomes at the 30/90-day boundaries", () => {
    expect(computeFreshness("2026-11-15T00:00:00Z", NOW)).toBe("aging");
    expect(computeFreshness("2026-09-17T00:00:00Z", NOW)).toBe("aging");
    expect(computeFreshness("2026-09-16T00:00:00Z", NOW)).toBe("stale");
    expect(isStale("2026-09-16T00:00:00Z", NOW)).toBe(true);
    expect(isStale("2026-09-17T00:00:00Z", NOW)).toBe(false);
  });

  it("keeps missing or invalid review dates unknown", () => {
    expect(computeFreshness(null, NOW)).toBe("unknown");
    expect(computeFreshness(undefined, NOW)).toBe("unknown");
    expect(computeFreshness("not-a-date", NOW)).toBe("unknown");
    expect(computeFreshness("2026-11-16T00:00:00Z", "bad")).toBe("unknown");
  });

  it("classifies attribution freshness at the reference instant", () => {
    expect(
      getAttributionFreshness(attribution("2026-11-20T00:00:00Z"), NOW)
    ).toBe("current");
    expect(
      getAttributionFreshness(attribution("2025-03-01T00:00:00Z"), NOW)
    ).toBe("stale");
  });

  it("defaults to the real current instant in production", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    expect(computeFreshness("2026-11-16T00:00:00Z")).toBe("current");
    expect(computeFreshness("2026-09-16T00:00:00Z")).toBe("stale");
  });
});

describe("eligibility at the reference instant", () => {
  it("classifies trust expiry at fixed instants", () => {
    const expired = assessment({
      reviewExpiresAt: "2026-02-01T00:00:00.000Z",
    });
    const current = assessment({
      reviewExpiresAt: "2027-01-01T00:00:00.000Z",
    });
    expect(isTrustAssessmentExpired(expired, NOW_DATE)).toBe(true);
    expect(isTrustAssessmentExpired(current, NOW_DATE)).toBe(false);
    expect(isTrustAssessmentExpired(assessment(), NOW_DATE)).toBe(false);
  });

  it("classifies trusted-donation-organization at fixed instants", () => {
    expect(isTrustedDonationOrganization(org, [assessment()], NOW_DATE)).toBe(
      true
    );
    expect(
      isTrustedDonationOrganization(
        org,
        [
          assessment({
            classification: "UNVERIFIED",
          }),
        ],
        NOW_DATE
      )
    ).toBe(false);
    expect(
      isTrustedDonationOrganization(
        org,
        [
          assessment({
            reviewExpiresAt: "2026-02-01T00:00:00.000Z",
          }),
        ],
        "2026-06-15T12:00:00.000Z"
      )
    ).toBe(false);
  });

  it("classifies eligible-donation-destination at fixed instants", () => {
    expect(
      isEligibleDonationDestination(org, [assessment()], appeal, NOW_DATE)
    ).toBe(true);
    expect(
      isEligibleDonationDestination(
        org,
        [
          assessment({
            reviewExpiresAt: "2026-02-01T00:00:00.000Z",
          }),
        ],
        appeal,
        NOW_DATE
      )
    ).toBe(false);
  });

  it("defaults to the real current instant in production", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    expect(isTrustedDonationOrganization(org, [assessment()])).toBe(true);
    expect(
      isEligibleDonationDestination(
        org,
        [
          assessment({
            reviewExpiresAt: "2026-02-01T00:00:00.000Z",
          }),
        ],
        appeal
      )
    ).toBe(false);
  });
});
