import { describe, expect, it } from "vitest";
import {
  crisisSchema,
  crisisUpdateSchema,
  domainDatasetSchema,
  donationAppealSchema,
  evidenceRecordSchema,
  impactRecordSchema,
  needSchema,
  organizationCrisisRelationshipSchema,
  sampleDataset,
  sourceSchema,
  storySchema,
  trustAssessmentSchema,
  type DomainDataset,
} from "../src/domain";
import { handleApiRequest, type DatasetRepository } from "./handler";

function repoFrom(dataset: DomainDataset): DatasetRepository {
  return { loadDataset: async () => dataset };
}

async function get(
  path: string,
  repo: DatasetRepository = repoFrom(sampleDataset),
  init?: RequestInit
) {
  return handleApiRequest(
    new Request(`https://api.example.test${path}`, init),
    repo
  );
}

describe("GET /v1/crises (tracer)", () => {
  it("returns domain-valid published crises in a pagination envelope", async () => {
    const res = await get("/v1/crises");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 4,
      totalPages: 1,
    });
    expect(body.data).toHaveLength(4);
    for (const crisis of body.data) {
      expect(crisisSchema.parse(crisis)).toEqual(crisis);
      expect(crisis.publicationStatus).toBe("published");
    }
    expect(new Set(body.data.map((c: { id: string }) => c.id))).toEqual(
      new Set(sampleDataset.crises.map((c) => c.id))
    );
  });

  it("sets JSON, cache, ETag and CORS headers", async () => {
    const res = await get("/v1/crises");
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toContain("public");
    expect(res.headers.get("cache-control")).toContain("max-age=60");
    expect(res.headers.get("etag")).toBeTruthy();
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("answers If-None-Match with 304 and an empty body", async () => {
    const first = await get("/v1/crises");
    const etag = first.headers.get("etag");
    const second = await get("/v1/crises", repoFrom(sampleDataset), {
      headers: { "if-none-match": etag as string },
    });
    expect(second.status).toBe(304);
    expect(await second.text()).toBe("");
    expect(second.headers.get("etag")).toBe(etag);
  });
});

describe("GET /v1/crises/:slug", () => {
  it("returns the crisis by slug", async () => {
    const res = await get("/v1/crises/sudan-conflict");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(crisisSchema.parse(body.data)).toEqual(body.data);
    expect(body.data.slug).toBe("sudan-conflict");
  });

  it("returns the stable 404 envelope for an unknown slug", async () => {
    const res = await get("/v1/crises/no-such-crisis");
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("not_found");
    expect(body.error.message).toContain("no-such-crisis");
    expect(res.headers.get("content-type")).toContain("application/json");
  });
});

describe("error envelope", () => {
  it("returns 404 not_found for unknown routes", async () => {
    const res = await get("/v1/nope");
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("not_found");
  });

  it("returns 405 method_not_allowed for non-read methods", async () => {
    const res = await get("/v1/crises", repoFrom(sampleDataset), {
      method: "POST",
    });
    expect(res.status).toBe(405);
    const body = await res.json();
    expect(body.error.code).toBe("method_not_allowed");
    expect(res.headers.get("allow")).toContain("GET");
  });

  it("returns 400 invalid_request for an invalid enum filter", async () => {
    const res = await get("/v1/crises?status=bogus");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("invalid_request");
    expect(body.error.details.status).toBeTruthy();
  });

  it("never leaks internal exception text on repository failure", async () => {
    const broken: DatasetRepository = {
      loadDataset: async () => {
        throw new Error("secret-connection-string-details");
      },
    };
    const res = await get("/v1/crises", broken);
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain("secret-connection-string");
    expect(JSON.parse(text).error.code).toBe("internal_error");
  });
});

describe("GET /v1/dataset", () => {
  it("returns a domain-valid public dataset identical in shape to the seed contract", async () => {
    const res = await get("/v1/dataset");
    expect(res.status).toBe(200);
    const body = await res.json();
    const parsed = domainDatasetSchema.parse(body);
    expect(parsed.kind).toBe(sampleDataset.kind);
    expect(parsed.capturedAt).toBe(sampleDataset.capturedAt);
    expect(parsed.crises).toHaveLength(4);
    // Only the two active appeals of trusted organizations are public.
    expect(parsed.donationAppeals.map((a) => a.id).sort()).toEqual([
      "appeal-unhcr-ukraine",
      "appeal-wfp-sudan",
    ]);
    expect(parsed.stories).toHaveLength(2);
    expect(parsed.opportunities).toHaveLength(3);
  });
});

function must<T>(value: T | undefined): T {
  if (!value) throw new Error("fixture missing");
  return value;
}

describe("public visibility with unpublished/unapproved test data", () => {
  const draftCrisis = {
    ...must(sampleDataset.crises[0]),
    id: "crisis-draft-test",
    slug: "draft-test",
    publicationStatus: "draft" as const,
  };
  const fixture = {
    ...sampleDataset,
    crises: [...sampleDataset.crises, draftCrisis],
    crisisUpdates: [
      ...sampleDataset.crisisUpdates,
      {
        ...must(sampleDataset.crisisUpdates[0]),
        id: "update-draft-test",
        crisisId: "crisis-draft-test",
        publicationStatus: "draft" as const,
      },
    ],
    needs: [
      ...sampleDataset.needs,
      {
        ...must(sampleDataset.needs[0]),
        id: "need-draft-test",
        crisisId: "crisis-draft-test",
      },
    ],
    organizations: [
      ...sampleDataset.organizations,
      {
        ...must(sampleDataset.organizations[0]),
        id: "org-draft-test",
        slug: "draft-org-test",
        publicationStatus: "draft" as const,
      },
    ],
    trustAssessments: [
      ...sampleDataset.trustAssessments,
      {
        ...must(sampleDataset.trustAssessments[0]),
        id: "trust-draft-test",
        organizationId: "org-draft-test",
      },
    ],
    organizationCrisisRelationships: [
      ...sampleDataset.organizationCrisisRelationships,
      {
        ...must(sampleDataset.organizationCrisisRelationships[0]),
        id: "rel-inactive-test",
        status: "inactive" as const,
      },
    ],
    donationAppeals: [
      ...sampleDataset.donationAppeals,
      {
        ...must(sampleDataset.donationAppeals[0]),
        id: "appeal-closed-test",
        status: "closed" as const,
      },
      {
        ...must(sampleDataset.donationAppeals[2]),
        id: "appeal-unverified-test",
        status: "active" as const,
        destinationStatus: "verified" as const,
        destinationLastCheckedAt: must(sampleDataset.donationAppeals[0])
          .destinationLastCheckedAt,
      },
    ],
    opportunities: [
      ...sampleDataset.opportunities,
      {
        ...must(sampleDataset.opportunities[0]),
        id: "opp-closed-test",
        slug: "closed-test",
        status: "closed" as const,
      },
    ],
    evidenceRecords: [
      ...sampleDataset.evidenceRecords,
      {
        ...must(sampleDataset.evidenceRecords[0]),
        id: "evidence-draft-parent-test",
        relatedEntityType: "crisis" as const,
        relatedEntityId: "crisis-draft-test",
      },
    ],
    stories: [
      ...sampleDataset.stories,
      {
        ...must(sampleDataset.stories[0]),
        id: "story-draft-test",
        slug: "story-draft-test",
        publicationStatus: "draft" as const,
      },
    ],
  };
  const fixtureRepo = repoFrom(fixture);

  it("never returns draft crises, updates, needs, organizations, or stories", async () => {
    const ids = async (path: string) => {
      const res = await get(path, fixtureRepo);
      expect(res.status).toBe(200);
      const body = await res.json();
      return body.data.map((item: { id: string }) => item.id);
    };
    expect(await ids("/v1/crises")).not.toContain("crisis-draft-test");
    expect(await ids("/v1/crisis-updates")).not.toContain("update-draft-test");
    expect(await ids("/v1/needs")).not.toContain("need-draft-test");
    expect(await ids("/v1/organizations")).not.toContain("org-draft-test");
    expect(await ids("/v1/trust-assessments")).not.toContain(
      "trust-draft-test"
    );
    expect(await ids("/v1/stories")).not.toContain("story-draft-test");
    expect(await ids("/v1/evidence")).not.toContain(
      "evidence-draft-parent-test"
    );

    const draftDetail = await get("/v1/crises/draft-test", fixtureRepo);
    expect(draftDetail.status).toBe(404);
    const draftOrg = await get("/v1/organizations/draft-org-test", fixtureRepo);
    expect(draftOrg.status).toBe(404);
  });

  it("never returns inactive relationships, closed/unverified appeals, or closed opportunities", async () => {
    const ids = async (path: string) => {
      const res = await get(path, fixtureRepo);
      const body = await res.json();
      return body.data.map((item: { id: string }) => item.id);
    };
    expect(await ids("/v1/organization-crisis-relationships")).not.toContain(
      "rel-inactive-test"
    );
    expect(await ids("/v1/appeals")).not.toContain("appeal-closed-test");
    expect(await ids("/v1/appeals")).not.toContain("appeal-unverified-test");
    expect(await ids("/v1/opportunities")).not.toContain("opp-closed-test");
  });

  it("excludes the same records from /v1/dataset", async () => {
    const res = await get("/v1/dataset", fixtureRepo);
    const parsed = domainDatasetSchema.parse(await res.json());
    expect(parsed.crises.map((c) => c.id)).not.toContain("crisis-draft-test");
    expect(parsed.donationAppeals.map((a) => a.id)).not.toContain(
      "appeal-unverified-test"
    );
    expect(parsed.opportunities.map((o) => o.id)).not.toContain(
      "opp-closed-test"
    );
  });
});

describe("filters, sorting, pagination, and bounding box", () => {
  it("filters crises by status and region", async () => {
    const byStatus = await (
      await get("/v1/crises?status=deteriorating")
    ).json();
    expect(byStatus.data.map((c: { slug: string }) => c.slug).sort()).toEqual([
      "gaza-humanitarian-emergency",
      "sudan-conflict",
    ]);
    const byRegion = await (await get("/v1/crises?region=africa")).json();
    expect(byRegion.data.map((c: { slug: string }) => c.slug)).toEqual([
      "sudan-conflict",
    ]);
  });

  it("filters opportunities by skill and organizations by search text", async () => {
    const bySkill = await (
      await get("/v1/opportunities?skill=clinical%20care")
    ).json();
    expect(bySkill.data.map((o: { slug: string }) => o.slug)).toEqual([
      "msf-healthcare-expertise-sample",
    ]);
    const bySearch = await (await get("/v1/organizations?q=food")).json();
    expect(bySearch.data.map((o: { slug: string }) => o.slug)).toEqual([
      "world-food-programme",
    ]);
  });

  it("paginates deterministically and allows out-of-range pages", async () => {
    const page1 = await (await get("/v1/crises?page=1&pageSize=2")).json();
    const page2 = await (await get("/v1/crises?page=2&pageSize=2")).json();
    expect(page1.pagination).toEqual({
      page: 1,
      pageSize: 2,
      total: 4,
      totalPages: 2,
    });
    const ids1 = page1.data.map((c: { id: string }) => c.id);
    const ids2 = page2.data.map((c: { id: string }) => c.id);
    expect(ids1).toHaveLength(2);
    expect([...ids1, ...ids2].sort()).toEqual(
      sampleDataset.crises.map((c) => c.id).sort()
    );
    const page99 = await (await get("/v1/crises?page=99&pageSize=2")).json();
    expect(page99.data).toEqual([]);
    expect(page99.pagination.total).toBe(4);
  });

  it("sorts explicitly in descending name order", async () => {
    const body = await (await get("/v1/crises?sort=-name")).json();
    const names = body.data.map((c: { name: string }) => c.name);
    expect(names).toEqual(
      [...names].sort((a: string, b: string) => b.localeCompare(a))
    );
  });

  it("rejects invalid pagination, unknown params, and unsupported sorts with details", async () => {
    for (const [path, key] of [
      ["/v1/crises?pageSize=0", "pageSize"],
      ["/v1/crises?page=abc", "page"],
      ["/v1/crises?pageSize=101", "pageSize"],
      ["/v1/crises?bogus=1", "bogus"],
      ["/v1/crises?status=deteriorating&bogus=1", "bogus"],
    ] as const) {
      const res = await get(path);
      expect(res.status, path).toBe(400);
      const body = await res.json();
      expect(body.error.code).toBe("invalid_request");
      expect(body.error.details[key], path).toBeTruthy();
    }
    const badSort = await get("/v1/crises?sort=bogus");
    expect(badSort.status).toBe(400);
    expect((await badSort.json()).error.details.sort).toBeTruthy();
  });

  it("returns lighter map items inside a bounding box", async () => {
    const res = await get("/v1/crises?bbox=30,15,31,16");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.map((c: { slug: string }) => c.slug)).toEqual([
      "sudan-conflict",
    ]);
    // Lighter than a crisis profile: no narrative/profile fields.
    expect(body.data[0]).not.toHaveProperty("description");
    expect(body.data[0]).not.toHaveProperty("summary");
    expect(body.data[0].location.latitude).toBe(15.5);
    expect(body.data[0].location.longitude).toBe(30.5);
    expect(body.data[0].severity.level).toBeTruthy();
  });

  it("rejects malformed or inverted bounding boxes", async () => {
    for (const path of [
      "/v1/crises?bbox=30",
      "/v1/crises?bbox=31,15,30,16",
      "/v1/crises?bbox=abc,15,31,16",
      "/v1/crises?bbox=30,15,31",
      "/v1/crises?bbox=30,95,31,96",
    ]) {
      const res = await get(path);
      expect(res.status, path).toBe(400);
      expect((await res.json()).error.details.bbox, path).toBeTruthy();
    }
  });
});

describe("other public collections", () => {
  it("serves needs, sources, evidence, impacts, and trust assessments domain-valid", async () => {
    const checks: Array<[string, (item: never) => void]> = [
      ["/v1/needs", (item) => needSchema.parse(item)],
      ["/v1/sources", (item) => sourceSchema.parse(item)],
      ["/v1/evidence", (item) => evidenceRecordSchema.parse(item)],
      ["/v1/impact-records", (item) => impactRecordSchema.parse(item)],
      ["/v1/trust-assessments", (item) => trustAssessmentSchema.parse(item)],
      ["/v1/crisis-updates", (item) => crisisUpdateSchema.parse(item)],
      [
        "/v1/organization-crisis-relationships",
        (item) => organizationCrisisRelationshipSchema.parse(item),
      ],
    ];
    for (const [path, check] of checks) {
      const res = await get(path);
      expect(res.status, path).toBe(200);
      const body = await res.json();
      expect(body.data.length, path).toBeGreaterThan(0);
      body.data.forEach(check);
    }
  });

  it("serves appeal and story details by slug, 404 for paused appeal", async () => {
    const appeal = await get("/v1/appeals/appeal-wfp-sudan");
    expect(appeal.status).toBe(200);
    expect(donationAppealSchema.parse((await appeal.json()).data)).toBeTruthy();
    // Paused appeal is never public, even by direct id lookup.
    const paused = await get("/v1/appeals/appeal-example-collective");
    expect(paused.status).toBe(404);
    const storySlug = must(sampleDataset.stories[0]).slug;
    const story = await get(`/v1/stories/${storySlug}`);
    expect(story.status).toBe(200);
    expect(storySchema.parse((await story.json()).data)).toBeTruthy();
  });
});
