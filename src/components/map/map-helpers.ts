import type { Crisis } from "../../domain/index";

/**
 * Pure helpers for the operational map (ticket 04).
 *
 * Map data is scoped to the visible area by filtering the already-loaded
 * directory crises to the current map bounds (see `crisesInBounds`); with
 * the seed dataset there is no network payload per crisis, so nothing
 * heavier than the directory records is requested for the map.
 */

/**
 * Public basemap style used by default. This is the CARTO Positron GL
 * style (OpenStreetMap data, no API key required) served over HTTPS.
 * It can be overridden with the `VITE_MAP_STYLE_URL` environment
 * variable (for example the MapLibre demo style at
 * `https://demotiles.maplibre.org/style.json`, or a self-hosted style).
 * Never put a secret or API key in this value: it ships in the client
 * bundle. Attribution for the configured style is rendered by
 * MapLibre's attribution control.
 */
export const DEFAULT_MAP_STYLE_URL =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export function resolveMapStyleUrl(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : DEFAULT_MAP_STYLE_URL;
}

export interface MapBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export type MappableCrisis = Crisis & {
  location: NonNullable<Crisis["location"]>;
};

export function getMappableCrises(crises: readonly Crisis[]): MappableCrisis[] {
  return crises.filter(
    (crisis): crisis is MappableCrisis => crisis.location !== null
  );
}

/**
 * Scope crises to the visible map area. `null` bounds means no
 * geographic filtering has been applied yet, so every crisis is in
 * scope. Bounds that cross the antimeridian (west > east) wrap.
 */
export function crisesInBounds<T extends Pick<Crisis, "location">>(
  crises: readonly T[],
  bounds: MapBounds | null
): T[] {
  if (bounds === null) return [...crises];
  return crises.filter((crisis) => {
    if (crisis.location === null) return false;
    const { latitude, longitude } = crisis.location;
    if (latitude < bounds.south || latitude > bounds.north) return false;
    if (bounds.west <= bounds.east) {
      return longitude >= bounds.west && longitude <= bounds.east;
    }
    return longitude >= bounds.west || longitude <= bounds.east;
  });
}

const PAD_DEGREES = 8;

/** Padded bounds covering every mappable crisis, or null when none have locations. */
export function boundsForCrises(crises: readonly Crisis[]): MapBounds | null {
  const mappable = getMappableCrises(crises);
  if (mappable.length === 0) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const crisis of mappable) {
    const { latitude, longitude } = crisis.location;
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return {
    west: Math.max(-180, west - PAD_DEGREES),
    south: Math.max(-90, south - PAD_DEGREES),
    east: Math.min(180, east + PAD_DEGREES),
    north: Math.min(90, north + PAD_DEGREES),
  };
}

export interface CrisisAreaFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    id: string;
    slug: string;
    name: string;
    status: string;
    precision: string;
    label: string;
  };
}

export interface CrisisAreaFeatureCollection {
  type: "FeatureCollection";
  features: CrisisAreaFeature[];
}

/**
 * GeoJSON areas for the toggleable "approximate location areas" layer.
 * Seed locations are approximate, so the layer is presented as an area
 * around the point, never as an exact incident location.
 */
export function featureCollectionForAreas(
  crises: readonly Crisis[]
): CrisisAreaFeatureCollection {
  return {
    type: "FeatureCollection",
    features: getMappableCrises(crises).map((crisis) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [crisis.location.longitude, crisis.location.latitude],
      },
      properties: {
        id: crisis.id,
        slug: crisis.slug,
        name: crisis.name,
        status: crisis.status,
        precision: crisis.location.precision,
        label: crisis.location.label,
      },
    })),
  };
}
