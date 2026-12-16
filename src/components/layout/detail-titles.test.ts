import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain";
import { DETAIL_TITLE_NAMES } from "./detail-titles";

// Ticket 38 drift guard: the AppShell title map must name exactly the
// records the detail pages render (published crises/organizations/
// stories; opportunities by slug), with their real names. If the
// dataset changes, this fails instead of a title silently going stale.
describe("detail title map", () => {
  it("crises match published crisis names exactly", () => {
    expect(DETAIL_TITLE_NAMES["/crises/"]).toEqual(
      Object.fromEntries(
        sampleDataset.crises
          .filter((c) => c.publicationStatus === "published")
          .map((c) => [c.slug, c.name])
      )
    );
  });

  it("organizations match published organization names exactly", () => {
    expect(DETAIL_TITLE_NAMES["/organizations/"]).toEqual(
      Object.fromEntries(
        sampleDataset.organizations
          .filter((o) => o.publicationStatus === "published")
          .map((o) => [o.slug, o.name])
      )
    );
  });

  it("stories match published story titles exactly", () => {
    expect(DETAIL_TITLE_NAMES["/stories/"]).toEqual(
      Object.fromEntries(
        sampleDataset.stories
          .filter((s) => s.publicationStatus === "published")
          .map((s) => [s.slug, s.title])
      )
    );
  });

  it("opportunities match opportunity titles exactly", () => {
    expect(DETAIL_TITLE_NAMES["/opportunities/"]).toEqual(
      Object.fromEntries(
        sampleDataset.opportunities.map((o) => [o.slug, o.title])
      )
    );
  });
});
