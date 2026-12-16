import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import {
  applyDonationDiscoveryFilters,
  createDefaultDonationFilters,
  getEligibleDonationAppealEntries,
} from "./donation-discovery";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const AFTER_TRUST_EXPIRY = new Date("2027-01-01T12:00:00.000Z");

function ids(dataset: DomainDataset, now: Date = NOW): string[] {
  return getEligibleDonationAppealEntries(dataset, now).map(
    (entry) => entry.appeal.id
  );
}

/**
 * Test-only dataset whose destinations are specific (non-homepage)
 * verified destinations, so the eligible branch can be exercised
 * without recording invented destinations in the seed (ticket 24).
 */
const specificDataset: DomainDataset = {
  ...sampleDataset,
  donationAppeals: sampleDataset.donationAppeals.map((appeal) => {
    if (appeal.id === "appeal-wfp-sudan")
      return {
        ...appeal,
        officialDestinationUrl: "https://www.wfp.org/donate",
      };
    if (appeal.id === "appeal-unhcr-ukraine")
      return {
        ...appeal,
        officialDestinationUrl: "https://www.unhcr.org/donate",
      };
    return appeal;
  }),
};

describe("eligible donation appeal entries", () => {
  it("lists the two specific-destination sample appeals from verified organizations", () => {
    expect(ids(specificDataset).sort()).toEqual([
      "appeal-unhcr-ukraine",
      "appeal-wfp-sudan",
    ]);
  });

  it("withholds seed appeals whose recorded destination is only the organization's homepage", () => {
    expect(ids(sampleDataset)).toEqual([]);
  });

  it("fails closed on an unparseable recorded destination", () => {
    const dataset: DomainDataset = {
      ...specificDataset,
      donationAppeals: specificDataset.donationAppeals.map((appeal) =>
        appeal.id === "appeal-wfp-sudan"
          ? { ...appeal, officialDestinationUrl: "not a url" }
          : appeal
      ),
    };
    expect(ids(dataset)).not.toContain("appeal-wfp-sudan");
  });

  it("never lists the paused, unverified fictional appeal as a destination", () => {
    expect(ids(sampleDataset)).not.toContain("appeal-example-collective");
  });

  it("excludes an active appeal from an UNVERIFIED organization even with a verified destination", () => {
    const dataset: DomainDataset = {
      ...specificDataset,
      donationAppeals: sampleDataset.donationAppeals.map((appeal) =>
        appeal.id === "appeal-example-collective"
          ? {
              ...appeal,
              status: "active" as const,
              destinationVerificationStatus: "verified" as const,
              destinationLastCheckedAt: "2026-06-12T00:00:00.000Z",
            }
          : appeal
      ),
    };
    expect(ids(dataset)).not.toContain("appeal-example-collective");
  });

  it("excludes appeals whose organization trust assessment has expired", () => {
    expect(ids(sampleDataset, AFTER_TRUST_EXPIRY)).toEqual([]);
  });

  it("excludes paused appeals and appeals with unverified or unchecked destinations", () => {
    const dataset: DomainDataset = {
      ...sampleDataset,
      donationAppeals: sampleDataset.donationAppeals.map((appeal) => {
        if (appeal.id === "appeal-wfp-sudan")
          return { ...appeal, status: "paused" as const };
        if (appeal.id === "appeal-unhcr-ukraine")
          return {
            ...appeal,
            destinationVerificationStatus: "unverified" as const,
            destinationLastCheckedAt: null,
          };
        return appeal;
      }),
    };
    expect(ids(dataset)).toEqual([]);
  });

  it("keeps an appeal with no linked crisis eligible and resolves its organization and trust", () => {
    const dataset: DomainDataset = {
      ...specificDataset,
      donationAppeals: specificDataset.donationAppeals.map((appeal) =>
        appeal.id === "appeal-wfp-sudan"
          ? { ...appeal, crisisId: null }
          : appeal
      ),
    };
    const entry = getEligibleDonationAppealEntries(dataset, NOW).find(
      (e) => e.appeal.id === "appeal-wfp-sudan"
    );
    expect(entry?.crisis).toBeNull();
    expect(entry?.organization.slug).toBe("world-food-programme");
    expect(entry?.trustClassification).toBe("VERIFIED");
    expect(entry?.trustAssessment?.organizationId).toBe("org-wfp");
  });
});

describe("donation discovery filters", () => {
  const entries = getEligibleDonationAppealEntries(specificDataset, NOW);

  it("default filters keep every eligible appeal", () => {
    expect(
      applyDonationDiscoveryFilters(entries, createDefaultDonationFilters())
    ).toHaveLength(2);
  });

  it("searches title, purpose, organization and crisis text case-insensitively", () => {
    const found = applyDonationDiscoveryFilters(entries, {
      ...createDefaultDonationFilters(),
      searchQuery: "ukraine",
    });
    expect(found.map((e) => e.appeal.id)).toEqual(["appeal-unhcr-ukraine"]);
  });

  it("filters by crisis and by organization", () => {
    expect(
      applyDonationDiscoveryFilters(entries, {
        ...createDefaultDonationFilters(),
        crisisId: "crisis-sudan-conflict",
      }).map((e) => e.appeal.id)
    ).toEqual(["appeal-wfp-sudan"]);
    expect(
      applyDonationDiscoveryFilters(entries, {
        ...createDefaultDonationFilters(),
        organizationId: "org-unhcr",
      }).map((e) => e.appeal.id)
    ).toEqual(["appeal-unhcr-ukraine"]);
  });

  it("filters by appeal type and trust classification", () => {
    expect(
      applyDonationDiscoveryFilters(entries, {
        ...createDefaultDonationFilters(),
        appealTypes: ["recovery"],
      })
    ).toEqual([]);
    expect(
      applyDonationDiscoveryFilters(entries, {
        ...createDefaultDonationFilters(),
        trustClassifications: ["REVIEWED"],
      })
    ).toEqual([]);
    expect(
      applyDonationDiscoveryFilters(entries, {
        ...createDefaultDonationFilters(),
        trustClassifications: ["VERIFIED"],
      })
    ).toHaveLength(2);
  });
});
