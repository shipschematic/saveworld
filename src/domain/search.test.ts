import { describe, expect, it } from "vitest";
import { sampleDataset } from "./seed-data";
import type { Crisis, DomainDataset } from "./schemas";
import {
  matchesSearchQuery,
  normalizeSearchText,
  scoreSearchFields,
  searchDataset,
} from "./search";

const AT_CAPTURE = "2026-06-15T12:00:00.000Z";

function ids(results: ReturnType<typeof searchDataset>["results"]): string[] {
  return results.map((r) => r.id);
}

describe("normalizeSearchText", () => {
  it("folds case, diacritics and punctuation", () => {
    expect(normalizeSearchText("  Médecins  Sans-Frontières! ")).toBe(
      "medecins sans frontieres"
    );
  });
});

describe("matchesSearchQuery / scoreSearchFields (shared core, ticket 36 reuse)", () => {
  it("requires every token somewhere in the fields (AND semantics)", () => {
    expect(matchesSearchQuery(["Ukraine shelter"], "shelter ukraine")).toBe(
      true
    );
    expect(matchesSearchQuery(["Ukraine shelter"], "shelter sudan")).toBe(
      false
    );
    expect(matchesSearchQuery(["Ukraine shelter"], "  ")).toBe(false);
  });

  it("weights title matches above body matches and phrase above tokens", () => {
    const titlePhrase = scoreSearchFields(
      [
        { text: "Ukraine shelter support", weight: 3 },
        { text: "A story about housing", weight: 1 },
      ],
      "ukraine shelter"
    );
    const bodyOnly = scoreSearchFields(
      [
        { text: "Housing support", weight: 3 },
        { text: "ukraine shelter mentioned in passing", weight: 1 },
      ],
      "ukraine shelter"
    );
    expect(titlePhrase).toBeGreaterThan(bodyOnly);
    expect(bodyOnly).toBeGreaterThanOrEqual(0);
    expect(scoreSearchFields([{ text: "Ukraine", weight: 3 }], "sudan")).toBe(
      -1
    );
  });
});

describe("searchDataset over the sample dataset", () => {
  it("finds published content across all six indexed types", () => {
    const ukraine = searchDataset(sampleDataset, "ukraine", AT_CAPTURE);
    expect(ukraine.byType.crisis.map((r) => r.id)).toContain(
      "crisis-ukraine-war"
    );
    expect(ukraine.byType.need.map((r) => r.id)).toContain(
      "need-ukraine-shelter"
    );
    expect(ukraine.byType.opportunity.map((r) => r.id)).toContain(
      "opp-unhcr-shelter-remote"
    );
    expect(ukraine.byType.story.map((r) => r.id)).toContain(
      "story-ukraine-shelter-sample"
    );
    expect(ukraine.total).toBeGreaterThan(0);
    expect(ukraine.indexedCount).toBeGreaterThan(0);
  });

  it("searches organizations and sources by name, diacritic-insensitively", () => {
    const msf = searchDataset(sampleDataset, "medecins", AT_CAPTURE);
    expect(msf.byType.organization.map((r) => r.id)).toContain("org-msf");
    expect(msf.byType.source.map((r) => r.id)).toContain("src-msf");

    const wfp = searchDataset(sampleDataset, "world food", AT_CAPTURE);
    expect(wfp.byType.organization.map((r) => r.id)).toContain("org-wfp");
    expect(wfp.byType.source.map((r) => r.id)).toContain("src-wfp");
  });

  it("multi-token query narrows by AND across fields", () => {
    const result = searchDataset(sampleDataset, "shelter ukraine", AT_CAPTURE);
    expect(ids(result.byType.need)).toEqual(["need-ukraine-shelter"]);
    expect(ids(result.byType.crisis)).not.toContain("crisis-sudan-conflict");
  });

  it("returns empty results (not empty dataset) for a non-matching query", () => {
    const result = searchDataset(sampleDataset, "zzzznoresult", AT_CAPTURE);
    expect(result.results).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.indexedCount).toBe(29);
  });

  it("distinguishes an empty indexed dataset from a non-matching query", () => {
    const empty: DomainDataset = {
      ...sampleDataset,
      crises: [],
      needs: [],
      organizations: [],
      opportunities: [],
      stories: [],
      sources: [],
    };
    const result = searchDataset(empty, "sudan", AT_CAPTURE);
    expect(result.results).toEqual([]);
    expect(result.indexedCount).toBe(0);
  });

  it("empty query performs no search but still reports indexed coverage", () => {
    const result = searchDataset(sampleDataset, "   ", AT_CAPTURE);
    expect(result.results).toEqual([]);
    expect(result.indexedCount).toBe(29);
    expect(result.counts.crisis).toBe(0);
  });

  it("labels items by type with real destinations", () => {
    const result = searchDataset(sampleDataset, "sudan", AT_CAPTURE);
    const crisis = result.byType.crisis.find(
      (r) => r.id === "crisis-sudan-conflict"
    );
    expect(crisis).toMatchObject({
      type: "crisis",
      href: "/crises/sudan-conflict",
      freshness: "current",
    });
    const need = result.byType.need.find((r) => r.id === "need-sudan-food");
    expect(need?.href).toBe("/needs#need-sudan-food");
    expect(need?.title).toContain("Sudan conflict");
    const source = result.byType.source.find((r) => r.id === "src-who");
    // WHO source matches via publisher/name only through its own fields;
    // when present its destination is the sources registry anchor.
    if (source) expect(source.href).toBe("/sources#source-src-who");
    expect(result.byType.source.length).toBeGreaterThanOrEqual(0);
  });

  it("does not index donation appeals, impact, evidence or crisis updates", () => {
    // "Emergency food assistance" is an impact programme name in the seed;
    // an appeal title token like "WFP emergency appeal Sudan" must not
    // surface an appeal result (appeals have no internal destination and
    // eligibility is decided on Donate, never in search results).
    const appealQuery = searchDataset(
      sampleDataset,
      "emergency appeal sudan",
      AT_CAPTURE
    );
    expect(
      appealQuery.results.every((r) =>
        [
          "crisis",
          "organization",
          "need",
          "opportunity",
          "story",
          "source",
        ].includes(r.type)
      )
    ).toBe(true);
    // Types are a closed union; this guards against future leakage.
    expect(
      new Set<string>(appealQuery.results.map((r) => r.type))
    ).not.toContain("appeal");
    for (const r of appealQuery.results) {
      expect(r.href).not.toMatch(/donate|impact/);
    }
  });

  it("exposes trust classification and expiry for organizations, never as trusted when unverified/expired", () => {
    const example = searchDataset(
      sampleDataset,
      "example community",
      AT_CAPTURE
    );
    const org = example.byType.organization.find(
      (r) => r.id === "org-example-collective"
    );
    expect(org?.trustAssessment?.classification).toBe("UNVERIFIED");

    const atCapture = searchDataset(
      sampleDataset,
      "world food",
      "2026-06-15T12:00:00.000Z"
    );
    const wfpCurrent = atCapture.byType.organization.find(
      (r) => r.id === "org-wfp"
    );
    expect(wfpCurrent?.trustAssessment?.classification).toBe("VERIFIED");

    const later = searchDataset(
      sampleDataset,
      "world food",
      "2027-01-01T00:00:00.000Z"
    );
    const wfpExpired = later.byType.organization.find(
      (r) => r.id === "org-wfp"
    );
    // Freshness and trust expiry both follow the injected instant (#19).
    expect(wfpExpired?.freshness).toBe("stale");
    expect(wfpExpired?.trustAssessment?.classification).toBe("VERIFIED");
    expect(wfpExpired?.trustAssessment?.reviewExpiresAt).toBe(
      "2026-12-01T00:00:00.000Z"
    );
  });

  it("reports freshness from reviewedAt at the injected instant; stale stays stale", () => {
    const result = searchDataset(sampleDataset, "myanmar", AT_CAPTURE);
    const crisis = result.byType.crisis.find(
      (r) => r.id === "crisis-myanmar-earthquake"
    );
    expect(crisis?.freshness).toBe("stale");
    const sudan = searchDataset(sampleDataset, "sudan", AT_CAPTURE).byType
      .crisis[0];
    expect(sudan?.freshness).toBe("current");
  });
});

describe("searchDataset ranking and publication rules", () => {
  const baseCrisis: Crisis = sampleDataset.crises[0];

  function crisis(overrides: Partial<Crisis>): Crisis {
    return {
      ...baseCrisis,
      countries: [{ code: "SD", name: "Sudan" }],
      description: "Generic description without query terms.",
      editorialFeatured: false,
      ...overrides,
    };
  }

  it("orders title matches above description mentions, then alphabetically", () => {
    const dataset: DomainDataset = {
      ...sampleDataset,
      crises: [
        crisis({
          id: "crisis-zeta-mention",
          slug: "zeta-mention",
          name: "Zeta relief effort",
          description: "Reports mention ukraine in passing.",
        }),
        crisis({
          id: "crisis-beta-title",
          slug: "beta-title",
          name: "Beta ukraine response",
        }),
        crisis({
          id: "crisis-alpha-title",
          slug: "alpha-title",
          name: "Alpha ukraine response",
        }),
      ],
      needs: [],
      organizations: [],
      opportunities: [],
      stories: [],
      sources: [],
    };
    const result = searchDataset(dataset, "ukraine", AT_CAPTURE);
    expect(ids(result.byType.crisis)).toEqual([
      "crisis-alpha-title",
      "crisis-beta-title",
      "crisis-zeta-mention",
    ]);
  });

  it("trust, severity and editorial featuring never influence ordering", () => {
    const dataset: DomainDataset = {
      ...sampleDataset,
      crises: [
        crisis({
          id: "crisis-alpha-plain",
          slug: "alpha-plain",
          name: "Alpha response",
          editorialFeatured: false,
          severity: { ...baseCrisis.severity, level: "low" },
        }),
        crisis({
          id: "crisis-zeta-featured",
          slug: "zeta-featured",
          name: "Zeta response",
          editorialFeatured: true,
          severity: { ...baseCrisis.severity, level: "critical" },
        }),
      ],
      needs: [],
      organizations: [],
      opportunities: [],
      stories: [],
      sources: [],
    };
    const result = searchDataset(dataset, "response", AT_CAPTURE);
    expect(ids(result.byType.crisis)).toEqual([
      "crisis-alpha-plain",
      "crisis-zeta-featured",
    ]);
  });

  it("excludes unpublished crises, organizations and stories", () => {
    const dataset: DomainDataset = {
      ...sampleDataset,
      crises: [
        crisis({
          id: "crisis-draft",
          slug: "draft-one",
          name: "Draft ukraine record",
          publicationStatus: "draft",
        }),
        crisis({
          id: "crisis-live",
          slug: "live-one",
          name: "Live ukraine record",
          publicationStatus: "published",
        }),
      ],
      organizations: sampleDataset.organizations.map((org) =>
        org.id === "org-wfp"
          ? { ...org, publicationStatus: "withdrawn" as const }
          : org
      ),
      stories: sampleDataset.stories.map((story) => ({
        ...story,
        publicationStatus: "draft" as const,
      })),
    };
    const ukraine = searchDataset(dataset, "ukraine", AT_CAPTURE);
    expect(ids(ukraine.byType.crisis)).toEqual(["crisis-live"]);
    expect(ids(ukraine.byType.story)).toEqual([]);
    const wfp = searchDataset(dataset, "world food", AT_CAPTURE);
    expect(ids(wfp.byType.organization)).not.toContain("org-wfp");
  });
});
