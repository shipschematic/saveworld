import { describe, expect, it } from "vitest";
import { sampleDataset } from "../../domain/index";
import { latLonToPosition } from "./marker-encoding";
import {
  ATMOSPHERE_SCALE,
  GLOBE_FIT_RADIUS,
  GLOBE_RADIUS,
  GLOBE_ROTATE_STEP_RAD,
  GLOBE_TILT_LIMIT_RAD,
  cameraDistanceForGlobe,
  clampGlobeTilt,
  globeRotateStep,
  graticuleLayers,
  graticulePositions,
  initialGlobeRotationY,
  steppedGlobeTilt,
} from "./globe-framing";

/** Apply the same Y rotation three.js applies to the spin group. */
function rotatedZ(
  latitude: number,
  longitude: number,
  rotationY: number
): number {
  const [x, , z] = latLonToPosition(latitude, longitude, GLOBE_RADIUS);
  return -x * Math.sin(rotationY) + z * Math.cos(rotationY);
}

describe("globe framing (ticket 34, ISSUE-007)", () => {
  it("fit radius includes the atmosphere halo, not just the sphere", () => {
    expect(GLOBE_FIT_RADIUS).toBeCloseTo(GLOBE_RADIUS * ATMOSPHERE_SCALE);
    expect(GLOBE_FIT_RADIUS).toBeGreaterThan(GLOBE_RADIUS);
  });

  it("camera distance frames the complete sphere at desktop aspect", () => {
    const distance = cameraDistanceForGlobe({
      radius: GLOBE_FIT_RADIUS,
      fovDegrees: 40,
      aspect: 1440 / 448,
    });
    // The old fixed distance (4.2) cropped the 1.6-radius sphere:
    // visible half-height was 4.2*tan(20°) ≈ 1.53 < 1.6.
    expect(distance).toBeGreaterThan(4.2);
    expect(distance * Math.tan((20 * Math.PI) / 180)).toBeGreaterThan(
      GLOBE_FIT_RADIUS
    );
    // Angular radius of the fitted sphere must fit inside the fov.
    expect(Math.asin(GLOBE_FIT_RADIUS / distance)).toBeLessThanOrEqual(
      (20 * Math.PI) / 180
    );
  });

  it("camera distance frames the complete sphere at mobile aspect", () => {
    const distance = cameraDistanceForGlobe({
      radius: GLOBE_FIT_RADIUS,
      fovDegrees: 40,
      aspect: 390 / 320,
    });
    expect(Math.asin(GLOBE_FIT_RADIUS / distance)).toBeLessThanOrEqual(
      (20 * Math.PI) / 180
    );
  });

  it("camera distance widens for narrow (portrait) containers", () => {
    const portrait = cameraDistanceForGlobe({
      radius: GLOBE_FIT_RADIUS,
      fovDegrees: 40,
      aspect: 0.6,
    });
    const landscape = cameraDistanceForGlobe({
      radius: GLOBE_FIT_RADIUS,
      fovDegrees: 40,
      aspect: 2.5,
    });
    expect(portrait).toBeGreaterThan(landscape);
  });

  it("default rotation puts every located sample crisis on the front hemisphere", () => {
    const located = sampleDataset.crises.filter((crisis) => crisis.location);
    expect(located.length).toBeGreaterThan(1);
    const rotationY = initialGlobeRotationY(
      located.map((crisis) => crisis.location!.longitude)
    );
    for (const crisis of located) {
      const { latitude, longitude } = crisis.location!;
      // Front hemisphere, with margin: z comfortably positive, not at limb.
      expect(rotatedZ(latitude, longitude, rotationY)).toBeGreaterThan(
        GLOBE_RADIUS * 0.35
      );
    }
  });

  it("preferred (selected-crisis) longitude faces the camera centred", () => {
    const rotationY = initialGlobeRotationY([30.5, 96.0], 96.0);
    expect(rotatedZ(21.9, 96.0, rotationY)).toBeGreaterThan(GLOBE_RADIUS * 0.9);
  });

  it("rotation handles the dateline wrap without pointing at the far side", () => {
    const rotationY = initialGlobeRotationY([179, -179, 175]);
    for (const longitude of [179, -179, 175]) {
      expect(rotatedZ(10, longitude, rotationY)).toBeGreaterThan(
        GLOBE_RADIUS * 0.35
      );
    }
  });

  it("rotation is unchanged for an empty longitude list", () => {
    expect(initialGlobeRotationY([])).toBe(0);
  });
});

describe("keyboard/button globe rotation (ticket 39)", () => {
  it("left/right step spin and up/down step tilt by the same step", () => {
    expect(globeRotateStep("right")).toEqual({
      spinDelta: GLOBE_ROTATE_STEP_RAD,
      tiltDelta: 0,
    });
    expect(globeRotateStep("left")).toEqual({
      spinDelta: -GLOBE_ROTATE_STEP_RAD,
      tiltDelta: 0,
    });
    expect(globeRotateStep("down")).toEqual({
      spinDelta: 0,
      tiltDelta: GLOBE_ROTATE_STEP_RAD,
    });
    expect(globeRotateStep("up")).toEqual({
      spinDelta: 0,
      tiltDelta: -GLOBE_ROTATE_STEP_RAD,
    });
    expect(GLOBE_ROTATE_STEP_RAD).toBeGreaterThan(0);
    expect(GLOBE_ROTATE_STEP_RAD).toBeLessThan(Math.PI / 6);
  });

  it("tilt stays clamped to the existing drag limit", () => {
    expect(GLOBE_TILT_LIMIT_RAD).toBe(1.1);
    expect(clampGlobeTilt(99)).toBe(1.1);
    expect(clampGlobeTilt(-99)).toBe(-1.1);
    expect(steppedGlobeTilt(1.1, "down")).toBe(1.1);
    expect(steppedGlobeTilt(-1.1, "up")).toBe(-1.1);
    expect(steppedGlobeTilt(0, "down")).toBeCloseTo(GLOBE_ROTATE_STEP_RAD);
    expect(steppedGlobeTilt(0.2, "left")).toBe(0.2);
  });
});

describe("graticule (legible geography cues)", () => {
  it("every graticule point lies on the sphere surface", () => {
    const positions = graticulePositions(GLOBE_RADIUS);
    expect(positions.length).toBeGreaterThan(0);
    expect(positions.length % 3).toBe(0);
    for (let i = 0; i < positions.length; i += 3) {
      const magnitude = Math.hypot(
        positions[i]!,
        positions[i + 1]!,
        positions[i + 2]!
      );
      expect(magnitude).toBeCloseTo(GLOBE_RADIUS, 5);
    }
  });

  it("graticule includes equator and meridian points (lat/lon lines, not triangulation)", () => {
    const positions = graticulePositions(GLOBE_RADIUS);
    const points: Array<[number, number, number]> = [];
    for (let i = 0; i < positions.length; i += 3) {
      points.push([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
    }
    // Equator: points with y ≈ 0.
    expect(points.some(([, y]) => Math.abs(y) < 1e-6)).toBe(true);
    // A parallel other than the equator (e.g. ±20°/±40°/±60° bands).
    const ys = new Set(points.map(([, y]) => y.toFixed(4)));
    expect(ys.size).toBeGreaterThan(3);
  });

  it("major/minor layers partition the full graticule exactly", () => {
    const all = graticulePositions(GLOBE_RADIUS);
    const { major, minor } = graticuleLayers(GLOBE_RADIUS);
    expect(major.length + minor.length).toBe(all.length);
    expect(major.length).toBeGreaterThan(0);
    expect(minor.length).toBeGreaterThan(major.length);

    // Same segments, regardless of which layer holds them.
    const segments = (positions: number[]) => {
      const result: string[] = [];
      for (let i = 0; i < positions.length; i += 6) {
        result.push(
          positions
            .slice(i, i + 6)
            .map((value) => value.toFixed(5))
            .join(",")
        );
      }
      return result.sort();
    };
    expect([...segments(major), ...segments(minor)].sort()).toEqual(
      segments(all)
    );
  });

  it("major lines are the equator, prime meridian and 60° sextants", () => {
    const { major } = graticuleLayers(GLOBE_RADIUS);
    for (let i = 0; i < major.length; i += 6) {
      const x = major[i]!;
      const y = major[i + 1]!;
      const z = major[i + 2]!;
      const y2 = major[i + 4]!;
      if (Math.abs(y - y2) < 1e-9) {
        // A parallel: recover latitude from y = r·cos(phi).
        const phi = Math.acos(Math.min(1, Math.abs(y) / GLOBE_RADIUS));
        const latitude = 90 - (phi * 180) / Math.PI;
        const remainder = Math.abs(latitude) % 60;
        expect(Math.min(remainder, 60 - remainder)).toBeCloseTo(0, 6);
      } else {
        // A meridian: recover longitude from the XZ azimuth.
        const longitude = (Math.atan2(z, -x) * 180) / Math.PI - 180;
        const remainder = Math.abs(longitude) % 60;
        expect(Math.min(remainder, 60 - remainder)).toBeCloseTo(0, 6);
      }
    }
  });
});
