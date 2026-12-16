import type {
  CrisisCategory,
  CrisisStatus,
  RegionId,
} from "../../domain/index";

/** Human-readable labels for directory enums. Values stay verbatim in data. */

export const CATEGORY_LABELS: Record<CrisisCategory, string> = {
  conflict: "Conflict",
  "natural-disaster": "Natural disaster",
  "health-emergency": "Health emergency",
  "food-security": "Food security",
  displacement: "Displacement",
  "climate-related": "Climate-related",
  other: "Other",
};

export const STATUS_LABELS: Record<CrisisStatus, string> = {
  emerging: "Emerging",
  ongoing: "Ongoing",
  deteriorating: "Deteriorating",
  recovery: "Recovery",
};

export const REGION_LABELS: Record<RegionId, string> = {
  africa: "Africa",
  "asia-pacific": "Asia-Pacific",
  europe: "Europe",
  "middle-east": "Middle East",
  americas: "Americas",
  global: "Global",
};

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
