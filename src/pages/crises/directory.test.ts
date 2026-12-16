import { describe, expect, it } from "vitest";
import { createDefaultFilters, sampleDataset } from "../../domain/index";
import {
  crisisHasOpenOpportunity,
  filterCrisesForDirectory,
  getCrisisGapStatus,
} from "./directory";

const slugs = (crises: { slug: string }[]) => crises.map((c) => c.slug);

describe("crisis directory derivation (ticket 04 extension over domain contract)", () => {
  it("lists all four published seed crises with no filters", () => {
    const result = filterCrisesForDirectory(sampleDataset, {
      crisisFilters: createDefaultFilters().crises,
    });
    expect(slugs(result)).toEqual([
      "sudan-conflict",
      "ukraine-war",
      "gaza-humanitarian-emergency",
      "myanmar-earthquake-2025",
    ]);
  });

  it("filters by category, status and region via the shared domain filter model", () => {
    const base = createDefaultFilters().crises;
    expect(
      slugs(
        filterCrisesForDirectory(sampleDataset, {
          crisisFilters: { ...base, categories: ["natural-disaster"] },
        })
      )
    ).toEqual(["myanmar-earthquake-2025"]);
    expect(
      slugs(
        filterCrisesForDirectory(sampleDataset, {
          crisisFilters: { ...base, statuses: ["deteriorating"] },
        })
      )
    ).toEqual(["sudan-conflict", "gaza-humanitarian-emergency"]);
    expect(
      slugs(
        filterCrisesForDirectory(sampleDataset, {
          crisisFilters: { ...base, regionIds: ["europe"] },
        })
      )
    ).toEqual(["ukraine-war"]);
  });

  it("searches by name text through the shared filter model", () => {
    const result = filterCrisesForDirectory(sampleDataset, {
      crisisFilters: createDefaultFilters().crises,
      searchQuery: "myanmar",
    });
    expect(slugs(result)).toEqual(["myanmar-earthquake-2025"]);
  });

  it("opportunity availability is derived from open opportunities linked to the crisis", () => {
    // Seed: Sudan, Ukraine and Gaza have open sample opportunities; Myanmar has none.
    expect(
      crisisHasOpenOpportunity(
        "crisis-myanmar-earthquake",
        sampleDataset.opportunities
      )
    ).toBe(false);
    expect(
      crisisHasOpenOpportunity(
        "crisis-sudan-conflict",
        sampleDataset.opportunities
      )
    ).toBe(true);

    const result = filterCrisesForDirectory(sampleDataset, {
      crisisFilters: createDefaultFilters().crises,
      openOpportunitiesOnly: true,
    });
    expect(slugs(result)).toEqual([
      "sudan-conflict",
      "ukraine-war",
      "gaza-humanitarian-emergency",
    ]);
  });

  it("under-addressed requires documented unmet need evidence; unknown evidence stays insufficient-evidence", () => {
    // Every seed need has unknown unmet requirement, so no crisis may be
    // claimed under-addressed from this sample data.
    for (const crisis of sampleDataset.crises) {
      expect(getCrisisGapStatus(crisis.id, sampleDataset.needs)).toBe(
        "insufficient-evidence"
      );
    }
    const result = filterCrisesForDirectory(sampleDataset, {
      crisisFilters: createDefaultFilters().crises,
      underAddressedOnly: true,
    });
    expect(result).toEqual([]);
  });
});
