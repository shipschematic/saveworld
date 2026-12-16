import { describe, expect, it } from "vitest";
import { APPEAL_TYPES } from "./enums";
import {
  applyCrisisDiscoveryStateToSearchParams,
  applyCrisisFilters,
  applyDonationDiscoveryStateToSearchParams,
  applyNeedDiscoveryStateToSearchParams,
  applyNeedFilters,
  applyOpportunityDirectoryDiscoveryStateToSearchParams,
  applyOpportunityFilters,
  applyOrganizationDiscoveryStateToSearchParams,
  applyOrganizationFilters,
  clearSelectedCrisis,
  createDefaultCrisisDiscoveryState,
  createDefaultDonationDiscoveryState,
  createDefaultFilters,
  createDefaultNeedDiscoveryState,
  createDefaultOpportunityDirectoryDiscoveryState,
  createDefaultOrganizationDiscoveryState,
  crisisDiscoveryHref,
  crisisDiscoveryStateFromSearchParams,
  crisisProfileHref,
  donationDiscoveryStateFromSearchParams,
  getSelectedCrisisIdFromSearchParams,
  needDiscoveryStateFromSearchParams,
  opportunityDirectoryDiscoveryStateFromSearchParams,
  organizationDiscoveryStateFromSearchParams,
  resolveSelectedCrisis,
  selectCrisis,
  type GlobalFilterState,
  type OrganizationFilters,
} from "./filters";
import type {
  Crisis,
  Need,
  Opportunity,
  Organization,
  TrustAssessment,
} from "./schemas";

const attribution = {
  sourceIds: ["src-1"],
  publishedAt: "2026-01-01T00:00:00.000Z" as const,
  retrievedAt: "2026-01-02T00:00:00.000Z" as const,
  reviewedAt: "2026-06-01T00:00:00.000Z" as const,
  confidence: "high" as const,
};

function crisis(overrides: Partial<Crisis> = {}): Crisis {
  return {
    id: "crisis-1",
    slug: "crisis-one",
    name: "Crisis One",
    category: "conflict",
    description: "A crisis",
    status: "ongoing",
    regionIds: ["africa"],
    countries: [{ code: "KE", name: "Kenya" }],
    location: null,
    startedAt: null,
    lastSignificantDevelopmentAt: null,
    severity: { level: "high", basis: "Source", confidence: "medium" },
    affectedPeople: {
      value: null,
      unit: null,
      status: "unknown",
      confidence: "low",
    },
    keyStatistics: [],
    editorialFeatured: false,
    publicationStatus: "published",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    attribution,
    ...overrides,
  };
}

function organization(overrides: Partial<Organization> = {}): Organization {
  return {
    id: "org-1",
    slug: "org-one",
    name: "Org One",
    description: "An organization",
    organizationType: "national-organization",
    registrationJurisdiction: "Kenya",
    officialWebsiteUrl: "https://example.org",
    publicContactEmail: null,
    geographicOperations: ["africa"],
    focusAreas: ["food-and-nutrition"],
    accountabilityLinks: [],
    programmes: [],
    publicationStatus: "published",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    attribution,
    ...overrides,
  };
}

function trust(
  organizationId: string,
  classification: TrustAssessment["classification"]
): TrustAssessment {
  return {
    id: `trust-${organizationId}`,
    organizationId,
    classification,
    assessedAt: "2026-01-01T00:00:00.000Z",
    reviewExpiresAt: null,
    evidenceIds: ["ev-1"],
    reviewer: "Editorial team",
    explanation: "Reviewed",
    decisionHistory: [],
    attribution,
  };
}

function need(overrides: Partial<Need> = {}): Need {
  return {
    id: "need-1",
    crisisId: "crisis-1",
    category: "healthcare",
    description: "Care",
    geographicScope: "North",
    urgencyLevel: "critical",
    responsePhase: "immediate",
    reportedQuantity: {
      value: 10,
      unit: "people",
      status: "estimated",
      confidence: "medium",
    },
    reportedUnmetRequirement: {
      value: null,
      unit: null,
      status: "unknown",
      confidence: "low",
    },
    documentedResponse: {
      coverageStatus: "unknown",
      description: "Unknown",
      organizationIds: [],
      confidence: "low",
    },
    attribution,
    ...overrides,
  };
}

function opportunity(overrides: Partial<Opportunity> = {}): Opportunity {
  return {
    id: "opp-1",
    slug: "opp-one",
    organizationId: "org-1",
    crisisId: "crisis-1",
    title: "Volunteer",
    description: "Help",
    opportunityType: "remote-volunteering",
    participationMode: "remote",
    skills: ["translation"],
    locationLabel: null,
    eligibility: "Adults",
    requiredQualifications: "None",
    timeCommitment: "2 hours/week",
    safetyAndTrainingRequirements: "Briefing provided",
    applicationUrl: "https://example.org/apply",
    verificationStatus: "verified",
    status: "open",
    closingAt: null,
    lastCheckedAt: "2026-06-01T00:00:00.000Z",
    attribution,
    ...overrides,
  };
}

describe("crisis filters", () => {
  it("draft crises are excluded by default", () => {
    const results = applyCrisisFilters(
      [crisis(), crisis({ id: "crisis-2", publicationStatus: "draft" })],
      createDefaultFilters().crises
    );
    expect(results.map((c) => c.id)).toEqual(["crisis-1"]);
  });

  it("filters by category, status, region and country", () => {
    const filters = createDefaultFilters().crises;
    expect(
      applyCrisisFilters([crisis({ category: "conflict" })], {
        ...filters,
        categories: ["natural-disaster"],
      })
    ).toHaveLength(0);
    expect(
      applyCrisisFilters([crisis()], { ...filters, statuses: ["emerging"] })
    ).toHaveLength(0);
    expect(
      applyCrisisFilters([crisis()], { ...filters, regionIds: ["europe"] })
    ).toHaveLength(0);
    expect(
      applyCrisisFilters([crisis()], { ...filters, countryCodes: ["FR"] })
    ).toHaveLength(0);
    expect(
      applyCrisisFilters([crisis()], {
        ...filters,
        categories: ["conflict"],
        statuses: ["ongoing"],
        regionIds: ["africa"],
        countryCodes: ["KE"],
      })
    ).toHaveLength(1);
  });

  it("search query matches name and description", () => {
    const filters = { ...createDefaultFilters(), searchQuery: "missing" };
    expect(
      applyCrisisFilters([crisis()], filters.crises, filters.searchQuery)
    ).toHaveLength(0);
    expect(
      applyCrisisFilters([crisis()], filters.crises, "crisis one")
    ).toHaveLength(1);
  });
});

describe("organization filters (trust is separate from relevance)", () => {
  it("filters by trust classification via assessments", () => {
    const orgs = [
      organization(),
      organization({ id: "org-2", slug: "org-two" }),
    ];
    const assessments = [
      trust("org-1", "VERIFIED"),
      trust("org-2", "UNVERIFIED"),
    ];
    const filters = createDefaultFilters().organizations;
    const results = applyOrganizationFilters(
      orgs,
      { ...filters, trustClassifications: ["VERIFIED"] },
      assessments
    );
    expect(results.map((o) => o.id)).toEqual(["org-1"]);
  });

  it("excludes an expired VERIFIED assessment from a VERIFIED trust filter", () => {
    const filters = createDefaultFilters().organizations;
    const expired = {
      ...trust("org-1", "VERIFIED"),
      reviewExpiresAt: "2026-06-01T00:00:00.000Z",
    };
    const before = new Date("2026-05-01T00:00:00.000Z");
    const after = new Date("2026-07-01T00:00:00.000Z");
    const wanted: OrganizationFilters = {
      ...filters,
      trustClassifications: ["VERIFIED"],
    };
    // Current at `before`: matches. Expired at `after`: fail closed.
    expect(
      applyOrganizationFilters([organization()], wanted, [expired], before).map(
        (o) => o.id
      )
    ).toEqual(["org-1"]);
    expect(
      applyOrganizationFilters([organization()], wanted, [expired], after)
    ).toHaveLength(0);
    // Without a trust filter the organization still lists (badge carries
    // the expiry state, exactly as TrustBadge does).
    expect(
      applyOrganizationFilters([organization()], filters, [expired], after)
    ).toHaveLength(1);
  });

  it("filters by type and focus area", () => {
    const filters = createDefaultFilters().organizations;
    expect(
      applyOrganizationFilters([organization()], {
        ...filters,
        organizationTypes: ["local-organization"],
      })
    ).toHaveLength(0);
    expect(
      applyOrganizationFilters([organization()], {
        ...filters,
        focusAreas: ["healthcare"],
      })
    ).toHaveLength(0);
    expect(applyOrganizationFilters([organization()], filters)).toHaveLength(1);
  });
});

describe("need and opportunity filters", () => {
  it("needs filter by category, urgency and phase", () => {
    const filters = createDefaultFilters().needs;
    expect(
      applyNeedFilters([need()], { ...filters, categories: ["education"] })
    ).toHaveLength(0);
    expect(
      applyNeedFilters([need()], {
        ...filters,
        categories: ["healthcare"],
        urgencyLevels: ["critical"],
        responsePhases: ["immediate"],
      })
    ).toHaveLength(1);
  });

  it("opportunities filter by type, mode, crisis, skill and exclude closed by default", () => {
    const filters = createDefaultFilters().opportunities;
    expect(
      applyOpportunityFilters([opportunity()], {
        ...filters,
        opportunityTypes: ["logistics"],
      })
    ).toHaveLength(0);
    expect(
      applyOpportunityFilters([opportunity()], {
        ...filters,
        skills: ["medicine"],
      })
    ).toHaveLength(0);
    expect(
      applyOpportunityFilters([opportunity()], {
        ...filters,
        crisisId: "crisis-9",
      })
    ).toHaveLength(0);
    expect(
      applyOpportunityFilters([opportunity({ status: "closed" })], filters)
    ).toHaveLength(0);
    expect(
      applyOpportunityFilters([opportunity()], {
        ...filters,
        opportunityTypes: ["remote-volunteering"],
        participationModes: ["remote"],
        crisisId: "crisis-1",
        skills: ["translation"],
      })
    ).toHaveLength(1);
  });
});

describe("selected crisis + default state", () => {
  it("defaults are empty selections and published-only derived filtering", () => {
    const state: GlobalFilterState = createDefaultFilters();
    expect(state.selectedCrisis.crisisId).toBeNull();
    expect(state.crises.categories).toEqual([]);
  });

  it("select, resolve and clear crisis selection", () => {
    const state = createDefaultFilters();
    const selected = selectCrisis(state.selectedCrisis, "crisis-1", "globe");
    expect(selected).toEqual({ crisisId: "crisis-1", source: "globe" });
    expect(resolveSelectedCrisis(selected, [crisis()])?.id).toBe("crisis-1");
    expect(resolveSelectedCrisis(selected, [])).toBeNull();
    expect(clearSelectedCrisis(selected)).toEqual({
      crisisId: null,
      source: null,
    });
  });

  it("reads crisis id from URL search params", () => {
    expect(
      getSelectedCrisisIdFromSearchParams(
        new URLSearchParams("crisis=crisis-1&x=1")
      )
    ).toBe("crisis-1");
    expect(
      getSelectedCrisisIdFromSearchParams(new URLSearchParams())
    ).toBeNull();
  });
});

describe("shareable crisis discovery state (ticket 31)", () => {
  it("empty params parse to the default discovery state", () => {
    expect(crisisDiscoveryStateFromSearchParams(new URLSearchParams())).toEqual(
      createDefaultCrisisDiscoveryState()
    );
  });

  it("parses keyword, category, status, region and flags from params", () => {
    const state = crisisDiscoveryStateFromSearchParams(
      new URLSearchParams(
        "q=sudan&category=conflict,natural-disaster&status=deteriorating,ongoing&region=africa,europe&open=1&under=1&crisis=sudan-conflict"
      )
    );
    expect(state.searchQuery).toBe("sudan");
    expect(state.filters.categories).toEqual(["conflict", "natural-disaster"]);
    expect(state.filters.statuses).toEqual(["ongoing", "deteriorating"]);
    expect(state.filters.regionIds).toEqual(["africa", "europe"]);
    expect(state.openOpportunitiesOnly).toBe(true);
    expect(state.underAddressedOnly).toBe(true);
  });

  it("ignores invalid values, dedupes, and orders canonically", () => {
    const state = crisisDiscoveryStateFromSearchParams(
      new URLSearchParams(
        "category=natural-disaster,bogus,conflict,conflict&status=wat,ongoing,deteriorating&region=europe,nowhere,africa&open=yes&under=0"
      )
    );
    expect(state.filters.categories).toEqual(["conflict", "natural-disaster"]);
    expect(state.filters.statuses).toEqual(["ongoing", "deteriorating"]);
    expect(state.filters.regionIds).toEqual(["africa", "europe"]);
    expect(state.openOpportunitiesOnly).toBe(false);
    expect(state.underAddressedOnly).toBe(false);
  });

  it("serializes non-default state without touching unrelated params", () => {
    const params = new URLSearchParams("crisis=sudan-conflict&other=keep");
    const next = applyCrisisDiscoveryStateToSearchParams(params, {
      filters: {
        categories: ["conflict"],
        statuses: [],
        regionIds: ["europe"],
        countryCodes: [],
      },
      searchQuery: "ukraine war",
      openOpportunitiesOnly: true,
      underAddressedOnly: false,
    });
    expect(next.get("q")).toBe("ukraine war");
    expect(next.get("category")).toBe("conflict");
    expect(next.get("status")).toBeNull();
    expect(next.get("region")).toBe("europe");
    expect(next.get("open")).toBe("1");
    expect(next.get("under")).toBeNull();
    expect(next.get("crisis")).toBe("sudan-conflict");
    expect(next.get("other")).toBe("keep");
    // Input params are not mutated.
    expect(params.get("q")).toBeNull();
  });

  it("default state removes discovery params (clean URL)", () => {
    const next = applyCrisisDiscoveryStateToSearchParams(
      new URLSearchParams("q=x&category=conflict&open=1&crisis=ukraine-war"),
      createDefaultCrisisDiscoveryState()
    );
    expect(next.get("q")).toBeNull();
    expect(next.get("category")).toBeNull();
    expect(next.get("open")).toBeNull();
    expect(next.get("crisis")).toBe("ukraine-war");
  });

  it("round-trips parse(serialize(state)) unchanged", () => {
    const state: import("./filters").CrisisDiscoveryState = {
      filters: {
        categories: ["natural-disaster"],
        statuses: ["recovery"],
        regionIds: ["asia-pacific"],
        countryCodes: [],
      },
      searchQuery: "myanmar",
      openOpportunitiesOnly: false,
      underAddressedOnly: true,
    };
    const params = applyCrisisDiscoveryStateToSearchParams(
      new URLSearchParams(),
      state
    );
    expect(crisisDiscoveryStateFromSearchParams(params)).toEqual(state);
  });
});

describe("crisis discovery hrefs (ticket 32 continuity)", () => {
  const source = () =>
    new URLSearchParams(
      "q=ukraine&category=conflict&status=ongoing&region=europe&open=1&crisis=ukraine-war&other=drop-me"
    );

  it("carries the shared discovery params and selection to another surface", () => {
    expect(crisisDiscoveryHref("/crises", source())).toBe(
      "/crises?q=ukraine&category=conflict&status=ongoing&region=europe&open=1&crisis=ukraine-war"
    );
  });

  it("overrides the selection when a specific crisis is named", () => {
    expect(
      crisisDiscoveryHref("/explore", source(), { crisisId: "sudan-conflict" })
    ).toBe(
      "/explore?q=ukraine&category=conflict&status=ongoing&region=europe&open=1&crisis=sudan-conflict"
    );
  });

  it("drops the selection when crisisId is null but keeps the filters", () => {
    expect(crisisDiscoveryHref("/crises", source(), { crisisId: null })).toBe(
      "/crises?q=ukraine&category=conflict&status=ongoing&region=europe&open=1"
    );
  });

  it("profile href names the crisis in the path and as the selection", () => {
    expect(crisisProfileHref("ukraine-war", source())).toBe(
      "/crises/ukraine-war?q=ukraine&category=conflict&status=ongoing&region=europe&open=1&crisis=ukraine-war"
    );
    expect(crisisProfileHref("sudan-conflict", source())).toContain(
      "/crises/sudan-conflict?"
    );
    expect(crisisProfileHref("sudan-conflict", source())).toContain(
      "crisis=sudan-conflict"
    );
  });

  it("invalid and unrelated params are dropped; empty source gives a clean path", () => {
    expect(
      crisisDiscoveryHref(
        "/crises",
        new URLSearchParams("category=bogus&region=nowhere&tracking=abc")
      )
    ).toBe("/crises");
    expect(crisisDiscoveryHref("/explore", new URLSearchParams())).toBe(
      "/explore"
    );
  });
});

describe("shareable organization discovery state (ticket 33)", () => {
  it("empty params parse to defaults; invalid ignored, deduped, canonical order", () => {
    expect(
      organizationDiscoveryStateFromSearchParams(new URLSearchParams())
    ).toEqual(createDefaultOrganizationDiscoveryState());
    const state = organizationDiscoveryStateFromSearchParams(
      new URLSearchParams(
        "q=world&trust=UNVERIFIED,bogus,VERIFIED,VERIFIED&type=local-organization,international-organization&focus=healthcare,bogus,food-and-nutrition&region=europe,nowhere,africa"
      )
    );
    expect(state.searchQuery).toBe("world");
    expect(state.filters.trustClassifications).toEqual([
      "VERIFIED",
      "UNVERIFIED",
    ]);
    expect(state.filters.organizationTypes).toEqual([
      "international-organization",
      "local-organization",
    ]);
    expect(state.filters.focusAreas).toEqual([
      "food-and-nutrition",
      "healthcare",
    ]);
    expect(state.filters.regionIds).toEqual(["africa", "europe"]);
  });

  it("serializes non-defaults, deletes defaults, preserves unrelated params, round-trips", () => {
    const state = createDefaultOrganizationDiscoveryState();
    state.searchQuery = "world";
    state.filters.trustClassifications = ["VERIFIED"];
    state.filters.regionIds = ["europe"];
    const params = applyOrganizationDiscoveryStateToSearchParams(
      new URLSearchParams("other=keep"),
      state
    );
    expect(params.get("q")).toBe("world");
    expect(params.get("trust")).toBe("VERIFIED");
    expect(params.get("type")).toBeNull();
    expect(params.get("region")).toBe("europe");
    expect(params.get("other")).toBe("keep");
    expect(organizationDiscoveryStateFromSearchParams(params)).toEqual(state);

    const clean = applyOrganizationDiscoveryStateToSearchParams(
      new URLSearchParams("q=x&trust=VERIFIED&region=africa"),
      createDefaultOrganizationDiscoveryState()
    );
    expect(clean.get("q")).toBeNull();
    expect(clean.get("trust")).toBeNull();
    expect(clean.get("region")).toBeNull();
  });
});

describe("shareable need discovery state (ticket 33)", () => {
  it("empty params parse to defaults; enums canonical, crisis ids deduped in order", () => {
    expect(needDiscoveryStateFromSearchParams(new URLSearchParams())).toEqual(
      createDefaultNeedDiscoveryState()
    );
    const state = needDiscoveryStateFromSearchParams(
      new URLSearchParams(
        "category=healthcare,bogus,food-and-nutrition,healthcare&urgency=low,critical&phase=recovery,immediate&crisis=crisis-2,,crisis-1,crisis-2&gap=insufficient-evidence,under-addressed,bogus"
      )
    );
    expect(state.filters.categories).toEqual([
      "food-and-nutrition",
      "healthcare",
    ]);
    expect(state.filters.urgencyLevels).toEqual(["critical", "low"]);
    expect(state.filters.responsePhases).toEqual(["immediate", "recovery"]);
    expect(state.crisisIds).toEqual(["crisis-2", "crisis-1"]);
    expect(state.gapStatuses).toEqual([
      "under-addressed",
      "insufficient-evidence",
    ]);
  });

  it("serializes non-defaults, deletes defaults, round-trips", () => {
    const state = createDefaultNeedDiscoveryState();
    state.filters.categories = ["healthcare"];
    state.crisisIds = ["crisis-2", "crisis-1"];
    state.gapStatuses = ["insufficient-evidence"];
    const params = applyNeedDiscoveryStateToSearchParams(
      new URLSearchParams("other=keep"),
      state
    );
    expect(params.get("category")).toBe("healthcare");
    expect(params.get("crisis")).toBe("crisis-2,crisis-1");
    expect(params.get("gap")).toBe("insufficient-evidence");
    expect(params.get("urgency")).toBeNull();
    expect(params.get("other")).toBe("keep");
    expect(needDiscoveryStateFromSearchParams(params)).toEqual(state);

    const clean = applyNeedDiscoveryStateToSearchParams(
      new URLSearchParams(
        "category=healthcare&crisis=crisis-1&gap=under-addressed"
      ),
      createDefaultNeedDiscoveryState()
    );
    expect(clean.toString()).toBe("");
  });
});

describe("shareable donation discovery state (ticket 33)", () => {
  it("absent params mean the non-empty defaults (all appeal types, VERIFIED+REVIEWED)", () => {
    const state = donationDiscoveryStateFromSearchParams(new URLSearchParams());
    expect(state).toEqual(createDefaultDonationDiscoveryState());
    expect(state.appealTypes).toEqual([...APPEAL_TYPES]);
    expect(state.trustClassifications).toEqual(["VERIFIED", "REVIEWED"]);
  });

  it("present-but-empty params are explicit empty selections, distinct from defaults", () => {
    const state = donationDiscoveryStateFromSearchParams(
      new URLSearchParams("appeal=&trust=")
    );
    expect(state.appealTypes).toEqual([]);
    expect(state.trustClassifications).toEqual([]);
    const params = applyDonationDiscoveryStateToSearchParams(
      new URLSearchParams(),
      state
    );
    expect(params.get("appeal")).toBe("");
    expect(params.get("trust")).toBe("");
    expect(donationDiscoveryStateFromSearchParams(params)).toEqual(state);
  });

  it("ignores invalid values, dedupes, canonicalizes; default state deletes appeal/trust", () => {
    const state = donationDiscoveryStateFromSearchParams(
      new URLSearchParams(
        "q=ukraine&crisis=crisis-ukraine-war&organization=org-unhcr&appeal=recovery,bogus,emergency-response,recovery&trust=UNVERIFIED,VERIFIED"
      )
    );
    expect(state.searchQuery).toBe("ukraine");
    expect(state.crisisId).toBe("crisis-ukraine-war");
    expect(state.organizationId).toBe("org-unhcr");
    expect(state.appealTypes).toEqual(["emergency-response", "recovery"]);
    expect(state.trustClassifications).toEqual(["VERIFIED", "UNVERIFIED"]);

    const clean = applyDonationDiscoveryStateToSearchParams(
      new URLSearchParams("q=x&appeal=emergency-response&trust=VERIFIED"),
      createDefaultDonationDiscoveryState()
    );
    expect(clean.get("q")).toBeNull();
    expect(clean.get("appeal")).toBeNull();
    expect(clean.get("trust")).toBeNull();
    expect(
      donationDiscoveryStateFromSearchParams(
        applyDonationDiscoveryStateToSearchParams(new URLSearchParams(), state)
      )
    ).toEqual(state);
  });
});

describe("shareable opportunity directory state (ticket 33)", () => {
  it("absent status means the open-only default; enums canonical with invalid ignored", () => {
    expect(
      opportunityDirectoryDiscoveryStateFromSearchParams(new URLSearchParams())
    ).toEqual(createDefaultOpportunityDirectoryDiscoveryState());
    const state = opportunityDirectoryDiscoveryStateFromSearchParams(
      new URLSearchParams(
        "q=shelter&type=logistics,bogus,remote-volunteering,logistics&mode=hybrid,remote&status=closed,open,bogus,closed&crisis=crisis-1&organization=org-1&skill=clinical&location=remote"
      )
    );
    expect(state.searchQuery).toBe("shelter");
    expect(state.opportunityTypes).toEqual([
      "remote-volunteering",
      "logistics",
    ]);
    expect(state.participationModes).toEqual(["remote", "hybrid"]);
    expect(state.statuses).toEqual(["open", "closed"]);
    expect(state.crisisId).toBe("crisis-1");
    expect(state.organizationId).toBe("org-1");
    expect(state.skillQuery).toBe("clinical");
    expect(state.locationQuery).toBe("remote");
  });

  it("present-but-empty status is an explicit no-restriction selection, kept in URL", () => {
    const state = opportunityDirectoryDiscoveryStateFromSearchParams(
      new URLSearchParams("status=")
    );
    expect(state.statuses).toEqual([]);
    const params = applyOpportunityDirectoryDiscoveryStateToSearchParams(
      new URLSearchParams(),
      state
    );
    expect(params.get("status")).toBe("");
    expect(opportunityDirectoryDiscoveryStateFromSearchParams(params)).toEqual(
      state
    );

    const clean = applyOpportunityDirectoryDiscoveryStateToSearchParams(
      new URLSearchParams("status=closed&q=x"),
      createDefaultOpportunityDirectoryDiscoveryState()
    );
    expect(clean.get("status")).toBeNull();
    expect(clean.get("q")).toBeNull();
  });
});
