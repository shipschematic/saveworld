import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain/index";
import {
  boundsForCrises,
  crisesInBounds,
  featureCollectionForAreas,
  getMappableCrises,
  resolveMapStyleUrl,
  DEFAULT_MAP_STYLE_URL,
} from "./map-helpers";

describe("map helpers", () => {
  it("all four seed crises have approximate locations usable as markers", () => {
    const mappable = getMappableCrises(sampleDataset.crises);
    expect(mappable.map((c) => c.slug)).toEqual([
      "sudan-conflict",
      "ukraine-war",
      "gaza-humanitarian-emergency",
      "myanmar-earthquake-2025",
    ]);
    for (const crisis of mappable) {
      expect(crisis.location?.precision).toBe("approximate");
    }
  });

  it("geographic filtering scopes crises to the visible bounds", () => {
    const inAfricaEurope = crisesInBounds(sampleDataset.crises, {
      west: -20,
      south: 0,
      east: 45,
      north: 55,
    });
    expect(inAfricaEurope.map((c) => c.slug)).toEqual([
      "sudan-conflict",
      "ukraine-war",
      "gaza-humanitarian-emergency",
    ]);
  });

  it("null bounds means the whole world (no geographic filtering yet)", () => {
    expect(crisesInBounds(sampleDataset.crises, null)).toHaveLength(4);
  });

  it("crises without a location are excluded from the map but stay in the directory data", () => {
    const withoutLocation = sampleDataset.crises.map((c) =>
      c.slug === "sudan-conflict" ? { ...c, location: null } : c
    );
    expect(getMappableCrises(withoutLocation)).toHaveLength(3);
    expect(boundsForCrises(withoutLocation)).not.toBeNull();
  });

  it("bounds cover every mappable crisis and are padded", () => {
    const bounds = boundsForCrises(sampleDataset.crises);
    expect(bounds).not.toBeNull();
    const mappable = getMappableCrises(sampleDataset.crises);
    for (const crisis of mappable) {
      expect(crisis.location!.longitude).toBeGreaterThanOrEqual(bounds!.west);
      expect(crisis.location!.longitude).toBeLessThanOrEqual(bounds!.east);
      expect(crisis.location!.latitude).toBeGreaterThanOrEqual(bounds!.south);
      expect(crisis.location!.latitude).toBeLessThanOrEqual(bounds!.north);
    }
  });

  it("area features carry approximate precision, never an invented exact point claim", () => {
    const fc = featureCollectionForAreas(sampleDataset.crises);
    expect(fc.features).toHaveLength(4);
    for (const feature of fc.features) {
      expect(feature.properties?.precision).toBe("approximate");
      expect(feature.properties?.slug).toBeTruthy();
    }
  });

  it("map style URL falls back to a safe public default when env is unset or blank", () => {
    expect(resolveMapStyleUrl(undefined)).toBe(DEFAULT_MAP_STYLE_URL);
    expect(resolveMapStyleUrl("")).toBe(DEFAULT_MAP_STYLE_URL);
    expect(resolveMapStyleUrl("  ")).toBe(DEFAULT_MAP_STYLE_URL);
    expect(resolveMapStyleUrl(null)).toBe(DEFAULT_MAP_STYLE_URL);
    expect(DEFAULT_MAP_STYLE_URL.startsWith("https://")).toBe(true);
  });

  it("map style URL honours an explicit configured override", () => {
    expect(resolveMapStyleUrl("https://example.org/style.json")).toBe(
      "https://example.org/style.json"
    );
  });
});
