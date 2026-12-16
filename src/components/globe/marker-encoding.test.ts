import { describe, expect, it } from "vitest";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
  latLonToPosition,
  severityMarkerScale,
} from "./marker-encoding";

describe("marker encoding (non-colour cues)", () => {
  it("every category has distinct glyph, geometry and colour", () => {
    const encodings = Object.values(CATEGORY_MARKER_ENCODING);
    expect(encodings).toHaveLength(7);
    expect(new Set(encodings.map((e) => e.glyph)).size).toBe(7);
    expect(new Set(encodings.map((e) => e.geometry)).size).toBe(7);
    expect(new Set(encodings.map((e) => e.color)).size).toBe(7);
    expect(CATEGORY_MARKER_ENCODING.conflict.geometry).toBe("octahedron");
    expect(CATEGORY_MARKER_ENCODING["natural-disaster"].geometry).toBe("cone");
  });

  it("every status has distinct cue kind and text label", () => {
    const cues = Object.values(STATUS_MARKER_CUES);
    expect(cues).toHaveLength(4);
    expect(new Set(cues.map((c) => c.kind)).size).toBe(4);
    expect(STATUS_MARKER_CUES.deteriorating.kind).toBe("ring");
    expect(STATUS_MARKER_CUES.emerging.kind).toBe("spike");
    expect(STATUS_MARKER_CUES.ongoing.kind).toBe("none");
    expect(STATUS_MARKER_CUES.recovery.kind).toBe("flat-ring");
  });

  it("severity scale is monotonic with exact relative sizes", () => {
    expect(severityMarkerScale("critical")).toBe(1.5);
    expect(severityMarkerScale("high")).toBe(1.25);
    expect(severityMarkerScale("moderate")).toBe(1);
    expect(severityMarkerScale("low")).toBe(0.8);
    expect(severityMarkerScale("unknown")).toBe(0.9);
  });

  it("lat/lon conversion places equator/prime meridian and poles correctly", () => {
    const [x, y, z] = latLonToPosition(0, 0, 2);
    expect(x).toBeCloseTo(2, 5);
    expect(y).toBeCloseTo(0, 5);
    expect(z).toBeCloseTo(0, 5);

    const [px, py, pz] = latLonToPosition(90, 0, 3);
    expect(px).toBeCloseTo(0, 5);
    expect(py).toBeCloseTo(3, 5);
    expect(pz).toBeCloseTo(0, 5);
  });

  it("seed Sudan location lies on the sphere surface in northern hemisphere", () => {
    const [x, y, z] = latLonToPosition(15.5, 30.5, 1.64);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1.64, 5);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeCloseTo(0.44, 1);
  });
});
