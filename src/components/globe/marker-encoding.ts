import type { CrisisCategory, CrisisStatus, Crisis } from "../../domain/index";

export type CrisisSeverityLevel = Crisis["severity"]["level"];

/**
 * Non-colour marker encoding (spec §4.4B/§4.17): category selects shape +
 * glyph, status selects an additional cue shape, severity selects scale.
 * Colour is redundant encoding only — every dimension also has a text
 * label in the equivalent crisis list and preview.
 */
export type MarkerGeometryKind =
  | "octahedron"
  | "cone"
  | "box"
  | "cylinder"
  | "sphere"
  | "tetrahedron"
  | "icosahedron";

export interface CategoryMarkerEncoding {
  glyph: string;
  shapeLabel: string;
  geometry: MarkerGeometryKind;
  color: string;
}

export const CATEGORY_MARKER_ENCODING: Record<
  CrisisCategory,
  CategoryMarkerEncoding
> = {
  conflict: {
    glyph: "◆",
    shapeLabel: "diamond",
    geometry: "octahedron",
    color: "#f87171",
  },
  "natural-disaster": {
    glyph: "▲",
    shapeLabel: "triangle cone",
    geometry: "cone",
    color: "#fb923c",
  },
  "health-emergency": {
    glyph: "✚",
    shapeLabel: "cross block",
    geometry: "box",
    color: "#34d399",
  },
  "food-security": {
    glyph: "▮",
    shapeLabel: "cylinder",
    geometry: "cylinder",
    color: "#facc15",
  },
  displacement: {
    glyph: "●",
    shapeLabel: "circle",
    geometry: "sphere",
    color: "#38bdf8",
  },
  "climate-related": {
    glyph: "▼",
    shapeLabel: "inverted tetrahedron",
    geometry: "tetrahedron",
    color: "#a78bfa",
  },
  other: {
    glyph: "○",
    shapeLabel: "hollow polyhedron",
    geometry: "icosahedron",
    color: "#d4d4d8",
  },
};

export type StatusCueKind = "ring" | "spike" | "flat-ring" | "none";

export interface StatusMarkerCue {
  kind: StatusCueKind;
  /** Text cue shown in list/preview so status is never colour-only. */
  label: string;
}

export const STATUS_MARKER_CUES: Record<CrisisStatus, StatusMarkerCue> = {
  deteriorating: { kind: "ring", label: "ring" },
  emerging: { kind: "spike", label: "spike" },
  ongoing: { kind: "none", label: "no extra cue" },
  recovery: { kind: "flat-ring", label: "flat base ring" },
};

/** Relative marker scale by severity dimension only — never a composite score. */
const SEVERITY_SCALES: Record<CrisisSeverityLevel, number> = {
  critical: 1.5,
  high: 1.25,
  moderate: 1,
  low: 0.8,
  unknown: 0.9,
};

export function severityMarkerScale(level: CrisisSeverityLevel): number {
  return SEVERITY_SCALES[level];
}

/**
 * Convert lat/lon (crisis.location, coarse/approximate in seed data) to a
 * position on a sphere. Matches three.js SphereGeometry UV orientation:
 * phi from +Y, theta around Y from -Z/+X convention used by common
 * lat/lon-to-XYZ formulas.
 */
export function latLonToPosition(
  latitude: number,
  longitude: number,
  radius: number
): [number, number, number] {
  const phi = ((90 - latitude) * Math.PI) / 180;
  const theta = ((longitude + 180) * Math.PI) / 180;
  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}
