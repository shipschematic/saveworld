import type { Crisis, FreshnessStatus } from "../../domain/index";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
  severityMarkerScale,
} from "../globe/marker-encoding";

/**
 * Map translation of the globe marker encoding (spec §4.4B/§4.4C):
 * same glyph, category colour, status cue kind and severity scale as
 * the globe, rendered on a DOM button marker. Every dimension also
 * appears in words in the marker's accessible name, so no dimension
 * is carried by colour alone. Stale additionally uses a hatched fill.
 */

export const MAP_MARKER_BASE_SIZE_PX = 32;

/**
 * Minimum marker touch-target size in CSS pixels (ticket 39). The
 * severity-sized visual circle stays below this for lower severities;
 * the surrounding button hit area never drops under 44px.
 */
export const MAP_MARKER_MIN_TOUCH_TARGET_PX = 44;

export function mapMarkerSizePx(level: Crisis["severity"]["level"]): number {
  return Math.round(MAP_MARKER_BASE_SIZE_PX * severityMarkerScale(level));
}

export function mapMarkerAccessibleName(
  crisis: Crisis,
  freshness: FreshnessStatus,
  selected: boolean
): string {
  const category = CATEGORY_MARKER_ENCODING[crisis.category];
  const statusCue = STATUS_MARKER_CUES[crisis.status];
  const freshnessText =
    freshness === "stale" ? "stale record" : `freshness ${freshness}`;
  return [
    `Show ${crisis.name} on map: ${crisis.category} (${category.shapeLabel} marker)`,
    `${crisis.status} (${statusCue.label} cue)`,
    `severity ${crisis.severity.level}`,
    freshnessText,
    ...(selected ? ["selected"] : []),
  ].join(", ");
}

export function mapMarkerStyle(
  crisis: Crisis,
  options: { selected: boolean; stale: boolean }
): string {
  const { selected, stale } = options;
  const category = CATEGORY_MARKER_ENCODING[crisis.category];
  const size = mapMarkerSizePx(crisis.severity.level);
  const fontSize = Math.max(12, Math.round(size * 0.52));
  const background = stale ? "#fef3c7" : category.color;
  const backgroundImage = stale
    ? "repeating-linear-gradient(45deg, rgba(180,83,9,0.35) 0 4px, transparent 4px 8px)"
    : "none";
  const color = stale ? "#92400e" : "#0f172a";
  const border = selected ? "3px solid #0f172a" : "3px solid #ffffff";
  const shadows: string[] = [];
  if (selected) shadows.push("0 0 0 6px #0f172a");
  if (crisis.status === "deteriorating") shadows.push("0 0 0 3px #7f1d1d");
  shadows.push("0 1px 4px rgba(15, 23, 42, 0.45)");
  const outline =
    crisis.status === "emerging"
      ? "2px dashed #334155"
      : crisis.status === "recovery"
        ? "2px dotted #334155"
        : "none";
  return [
    `width:${size}px`,
    `height:${size}px`,
    "border-radius:9999px",
    `border:${border}`,
    `background:${background}`,
    `background-image:${backgroundImage}`,
    `color:${color}`,
    `box-shadow:${shadows.join(", ")}`,
    `outline:${outline}`,
    "outline-offset:2px",
    `font-size:${fontSize}px`,
    "font-weight:700",
    "line-height:1",
    "display:inline-flex",
    "align-items:center",
    "justify-content:center",
    "cursor:pointer",
    "padding:0",
  ].join(";");
}
