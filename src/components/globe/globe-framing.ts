import { latLonToPosition } from "./marker-encoding";

/**
 * Pure globe framing math (ticket 34, ISSUE-007).
 *
 * The first-impression defects were geometric, not decorative:
 * - the fixed camera at distance 4.2 with fov 40 cropped the
 *   1.6-radius sphere (visible half-height ≈ 1.53 < 1.6);
 * - the zero initial yaw put every sample crisis (all east
 *   longitudes) on the far hemisphere, so the default view showed
 *   an empty sphere;
 * - the wireframe sphere read as a featureless triangulation,
 *   with no latitude/longitude geography cues.
 *
 * These helpers fix framing without changing any crisis data:
 * camera distance is derived from the fitted radius (sphere plus
 * atmosphere) and the live container aspect, and the initial yaw
 * centres the located crises that exist in the current list.
 */

/** Sphere radius in globe-local units. */
export const GLOBE_RADIUS = 1.6;

/** Atmosphere halo scale relative to the sphere (restrained, ticket 34). */
export const ATMOSPHERE_SCALE = 1.12;

/** Radius the camera must frame completely: sphere plus atmosphere. */
export const GLOBE_FIT_RADIUS = GLOBE_RADIUS * ATMOSPHERE_SCALE;

/**
 * Tilt limit for keyboard/button rotation (ticket 39). Matches the
 * existing pointer-drag clamp in GlobeControls so keyboard, button
 * and pointer rotation all stop at the same poles.
 */
export const GLOBE_TILT_LIMIT_RAD = 1.1;

/** One keyboard/button rotation step (15 degrees) in radians. */
export const GLOBE_ROTATE_STEP_RAD = Math.PI / 12;

export type GlobeRotateDirection = "left" | "right" | "up" | "down";

/** Directional step applied to globe spin/tilt by keyboard or button. */
export function globeRotateStep(direction: GlobeRotateDirection): {
  spinDelta: number;
  tiltDelta: number;
} {
  switch (direction) {
    case "right":
      return { spinDelta: GLOBE_ROTATE_STEP_RAD, tiltDelta: 0 };
    case "left":
      return { spinDelta: -GLOBE_ROTATE_STEP_RAD, tiltDelta: 0 };
    case "down":
      return { spinDelta: 0, tiltDelta: GLOBE_ROTATE_STEP_RAD };
    case "up":
      return { spinDelta: 0, tiltDelta: -GLOBE_ROTATE_STEP_RAD };
  }
}

/** Clamp tilt to the shared drag/keyboard limit. */
export function clampGlobeTilt(tilt: number): number {
  return Math.max(-GLOBE_TILT_LIMIT_RAD, Math.min(GLOBE_TILT_LIMIT_RAD, tilt));
}

/** Tilt after one step in `direction`, clamped to the shared limit. */
export function steppedGlobeTilt(
  current: number,
  direction: GlobeRotateDirection
): number {
  return clampGlobeTilt(current + globeRotateStep(direction).tiltDelta);
}

const DEGREES_TO_RADIANS = Math.PI / 180;

/** Normalize an angle to [-π, π]. */
function normalizeAngle(angle: number): number {
  let normalized = angle % (2 * Math.PI);
  if (normalized > Math.PI) normalized -= 2 * Math.PI;
  if (normalized < -Math.PI) normalized += 2 * Math.PI;
  return normalized;
}

/**
 * Camera distance that frames a complete sphere of `radius` inside a
 * perspective camera with vertical `fovDegrees` and the container's
 * width/height `aspect`.
 *
 * A sphere centred on the view axis fits when its angular radius
 * asin(radius / distance) does not exceed the smaller of the
 * vertical and horizontal half-fields-of-view. `padding` (>1) keeps
 * a restrained margin so the complete sphere is visible rather than
 * edge-to-edge.
 */
export function cameraDistanceForGlobe({
  radius,
  fovDegrees,
  aspect,
  padding = 1.12,
}: {
  radius: number;
  fovDegrees: number;
  aspect: number;
  padding?: number;
}): number {
  const halfVertical = (fovDegrees / 2) * DEGREES_TO_RADIANS;
  const halfHorizontal = Math.atan(
    Math.tan(halfVertical) * Math.max(aspect, 0.1)
  );
  const limitingHalfFov = Math.min(halfVertical, halfHorizontal);
  return (radius / Math.sin(limitingHalfFov)) * padding;
}

/**
 * Initial spin-group yaw that faces the requested geography toward
 * the camera (+Z).
 *
 * `latLonToPosition` places a longitude at azimuth −longitude in the
 * XZ plane, and a three.js Y rotation by R moves an azimuth θ to
 * θ − R, so facing a longitude means R = −longitude − π/2.
 *
 * With `preferredLongitude` (the selected crisis, ticket 32
 * continuity) that longitude is centred. Otherwise the midpoint of
 * the smallest arc covering all given longitudes is centred, which
 * handles the dateline wrap. An empty list keeps yaw 0.
 */
export function initialGlobeRotationY(
  longitudes: readonly number[],
  preferredLongitude?: number
): number {
  if (preferredLongitude !== undefined && Number.isFinite(preferredLongitude)) {
    return normalizeAngle(
      -preferredLongitude * DEGREES_TO_RADIANS - Math.PI / 2
    );
  }
  const located = longitudes.filter((longitude) => Number.isFinite(longitude));
  if (located.length === 0) {
    return 0;
  }
  const azimuths = located
    .map((longitude) => normalizeAngle(-longitude * DEGREES_TO_RADIANS))
    .sort((a, b) => a - b);

  // Largest empty gap on the circle; the covering arc is its complement.
  let largestGapStart = 0;
  let largestGap = -Infinity;
  for (let i = 0; i < azimuths.length; i += 1) {
    const current = azimuths[i]!;
    const next =
      i + 1 < azimuths.length ? azimuths[i + 1]! : azimuths[0]! + 2 * Math.PI;
    const gap = next - current;
    if (gap > largestGap) {
      largestGap = gap;
      largestGapStart = i;
    }
  }
  const arcStart =
    largestGapStart + 1 < azimuths.length
      ? azimuths[largestGapStart + 1]!
      : azimuths[0]! + 2 * Math.PI;
  const arcLength = 2 * Math.PI - largestGap;
  const midpoint = normalizeAngle(arcStart + arcLength / 2);
  return normalizeAngle(midpoint - Math.PI / 2);
}

/**
 * One graticule line family segment. `valueDegrees` is the fixed
 * coordinate of the line: latitude for parallels, longitude for
 * meridians.
 */
type GraticuleVisit = (
  from: [number, number, number],
  to: [number, number, number],
  valueDegrees: number
) => void;

/**
 * Shared graticule traversal: parallels every `stepDegrees` of
 * latitude and meridians every `stepDegrees` of longitude, each
 * approximated by short segments. Callers decide how to collect the
 * segments (flat buffer or hierarchical layers).
 */
function visitGraticuleSegments(
  radius: number,
  stepDegrees: number,
  visit: GraticuleVisit
): void {
  // Parallels (constant latitude), poles excluded as degenerate points.
  for (let latitude = -80; latitude <= 80; latitude += stepDegrees) {
    const segmentDegrees = 5;
    for (let longitude = -180; longitude < 180; longitude += segmentDegrees) {
      visit(
        latLonToPosition(latitude, longitude, radius),
        latLonToPosition(latitude, longitude + segmentDegrees, radius),
        latitude
      );
    }
  }

  // Meridians (constant longitude).
  for (let longitude = -180; longitude < 180; longitude += stepDegrees) {
    const segmentDegrees = 5;
    for (let latitude = -90; latitude < 90; latitude += segmentDegrees) {
      visit(
        latLonToPosition(latitude, longitude, radius),
        latLonToPosition(latitude + segmentDegrees, longitude, radius),
        longitude
      );
    }
  }
}

/**
 * Line-segment positions for a latitude/longitude graticule on the
 * sphere surface: parallels every `stepDegrees` of latitude and
 * meridians every `stepDegrees` of longitude. These are the
 * geography cues (ticket 34) — no coastline is invented, and no
 * crisis data is encoded by the grid itself.
 */
export function graticulePositions(radius: number, stepDegrees = 20): number[] {
  const positions: number[] = [];
  visitGraticuleSegments(radius, stepDegrees, (from, to) => {
    positions.push(...from, ...to);
  });
  return positions;
}

/** Major lines repeat every 60°: equator, prime meridian and sextants. */
const GRATICULE_MAJOR_EVERY_DEGREES = 60;

export interface GraticuleLayers {
  /** Equator, prime meridian and every 60° line: the visual hierarchy. */
  major: number[];
  /** All remaining lines at the configured step. */
  minor: number[];
}

/**
 * The same graticule as `graticulePositions`, split into a major/minor
 * hierarchy so the grid reads as geography (equator and sextants
 * brighter) instead of a uniform mesh. The union of both buffers is
 * exactly the `graticulePositions` output.
 */
export function graticuleLayers(
  radius: number,
  stepDegrees = 20
): GraticuleLayers {
  const layers: GraticuleLayers = { major: [], minor: [] };
  visitGraticuleSegments(radius, stepDegrees, (from, to, valueDegrees) => {
    const target =
      Math.abs(valueDegrees) % GRATICULE_MAJOR_EVERY_DEGREES === 0
        ? layers.major
        : layers.minor;
    target.push(...from, ...to);
  });
  return layers;
}
