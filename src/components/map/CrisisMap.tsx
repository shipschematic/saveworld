import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { getAttributionFreshnessAtReferenceInstant } from "../../domain/index";
import type { Crisis, ReferenceInstantInput } from "../../domain/index";
import {
  boundsForCrises,
  crisesInBounds,
  featureCollectionForAreas,
  getMappableCrises,
  resolveMapStyleUrl,
} from "./map-helpers";
import type { MapBounds } from "./map-helpers";

/**
 * Operational map (ticket 04, spec §4.4C): MapLibre GL JS with crisis
 * markers, zoom/pan (MapLibre controls + pointer/touch), and named
 * toggleable layers owned by the parent page.
 *
 * Failure contract: any WebGL, style, or tile failure degrades to an
 * inline notice rendered here; the crisis directory on the same page
 * is independent of this component and stays fully usable. This
 * component must never throw into the page.
 *
 * Markers are real <button> elements (MapLibre Marker elements), so
 * they are keyboard focusable and operable without a pointer. Map
 * data is scoped to the visible area: markers are re-derived from the
 * directory-filtered crises intersected with the current map bounds.
 */

export interface CrisisMapLayers {
  /** Crisis location markers. */
  locations: boolean;
  /** Approximate location areas around crisis points. */
  areas: boolean;
}

export interface CrisisMapProps {
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  activeLayers: CrisisMapLayers;
  onSelectCrisis: (crisis: Crisis) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
  /** Unified reference instant for stale-marker encoding; defaults to the real current instant. */
  now?: ReferenceInstantInput;
}

const AREAS_SOURCE_ID = "crisis-areas";
const AREAS_LAYER_ID = "crisis-areas-layer";

const markerStyle = (selected: boolean, stale: boolean): string => {
  const background = selected ? "#134e4a" : stale ? "#fef3c7" : "#0f766e";
  const color = selected || !stale ? "#ffffff" : "#92400e";
  const border = stale && !selected ? "3px solid #b45309" : "3px solid #ffffff";
  const shadow = selected
    ? "0 0 0 3px #0f172a"
    : "0 1px 4px rgba(15, 23, 42, 0.45)";
  return [
    "width:28px",
    "height:28px",
    "border-radius:9999px",
    `border:${border}`,
    `background:${background}`,
    `color:${color}`,
    `box-shadow:${shadow}`,
    "font-size:15px",
    "line-height:1",
    "cursor:pointer",
    "padding:0",
  ].join(";");
};

export default function CrisisMap({
  crises,
  selectedCrisisId,
  activeLayers,
  onSelectCrisis,
  onBoundsChange,
  now,
}: CrisisMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const loadedRef = useRef(false);
  const crisesRef = useRef(crises);
  const layersRef = useRef(activeLayers);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const [failed, setFailed] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [bounds, setBounds] = useState<MapBounds | null>(null);

  crisesRef.current = crises;
  layersRef.current = activeLayers;
  onBoundsChangeRef.current = onBoundsChange;

  // Create the map once. Construction or early style errors fail closed
  // to the notice below; errors after a successful load only degrade.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: resolveMapStyleUrl(import.meta.env["VITE_MAP_STYLE_URL"]),
        center: [16, 28],
        zoom: 1.4,
        attributionControl: { compact: true },
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    try {
      map.addControl(
        new maplibregl.NavigationControl({ visualizePitch: false }),
        "top-right"
      );
    } catch {
      // Navigation control is an enhancement; markers still work.
    }
    map.on("error", () => {
      if (!loadedRef.current) {
        setFailed(true);
      } else {
        setDegraded(true);
      }
    });
    map.on("load", () => {
      loadedRef.current = true;
      try {
        map.addSource(AREAS_SOURCE_ID, {
          type: "geojson",
          data: featureCollectionForAreas(crisesRef.current),
        });
        map.addLayer({
          id: AREAS_LAYER_ID,
          type: "circle",
          source: AREAS_SOURCE_ID,
          paint: {
            "circle-radius": 26,
            "circle-color": "#b45309",
            "circle-opacity": 0.18,
            "circle-stroke-color": "#b45309",
            "circle-stroke-width": 1.5,
            "circle-stroke-opacity": 0.6,
          },
          layout: {
            visibility: layersRef.current.areas ? "visible" : "none",
          },
        });
      } catch {
        setDegraded(true);
      }
      const initial = boundsForCrises(crisesRef.current);
      if (initial) {
        try {
          map.fitBounds(
            [
              [initial.west, initial.south],
              [initial.east, initial.north],
            ],
            { padding: 24 }
          );
        } catch {
          // Keep the default world view.
        }
      }
    });
    map.on("moveend", () => {
      const visible = map.getBounds();
      const next: MapBounds = {
        west: visible.getWest(),
        south: visible.getSouth(),
        east: visible.getEast(),
        north: visible.getNorth(),
      };
      setBounds(next);
      onBoundsChangeRef.current?.(next);
    });
    return () => {
      for (const marker of markersRef.current) marker.remove();
      markersRef.current = [];
      loadedRef.current = false;
      map.remove();
      if (mapRef.current === map) mapRef.current = null;
    };
    // MapLibre owns its own lifecycle; prop changes flow through the
    // dedicated effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Markers: rebuilt when the filtered set, selection, layer toggle, or
  // visible bounds change.
  useEffect(() => {
    const map = mapRef.current;
    for (const marker of markersRef.current) marker.remove();
    markersRef.current = [];
    if (!map || failed || !activeLayers.locations) return;
    const visibleCrises = crisesInBounds(getMappableCrises(crises), bounds);
    for (const crisis of visibleCrises) {
      const selected = crisis.id === selectedCrisisId;
      const stale =
        getAttributionFreshnessAtReferenceInstant(crisis.attribution, now) ===
        "stale";
      const element = document.createElement("button");
      element.type = "button";
      element.setAttribute("aria-label", `Show ${crisis.name} on map`);
      element.setAttribute("aria-pressed", selected ? "true" : "false");
      element.style.cssText = markerStyle(selected, stale);
      element.textContent = "●";
      element.title = `${crisis.location.label}${stale ? " — stale record" : ""}`;
      element.addEventListener("click", () => onSelectCrisis(crisis));
      const marker = new maplibregl.Marker({ element })
        .setLngLat([crisis.location.longitude, crisis.location.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [
    crises,
    selectedCrisisId,
    activeLayers.locations,
    bounds,
    failed,
    onSelectCrisis,
    now,
  ]);

  // Approximate-areas layer: keep its data and visibility in sync.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    try {
      const source = map.getSource(AREAS_SOURCE_ID) as
        maplibregl.GeoJSONSource | undefined;
      source?.setData(
        featureCollectionForAreas(crises) as unknown as Parameters<
          maplibregl.GeoJSONSource["setData"]
        >[0]
      );
      map.setLayoutProperty(
        AREAS_LAYER_ID,
        "visibility",
        activeLayers.areas ? "visible" : "none"
      );
    } catch {
      setDegraded(true);
    }
  }, [crises, activeLayers.areas]);

  // Centre the selected crisis when the selection comes from elsewhere
  // (directory, globe deep link). The directory preview remains the
  // accessible source of truth if the map cannot move.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedCrisisId) return;
    const crisis = getMappableCrises(crises).find(
      (c) => c.id === selectedCrisisId
    );
    if (!crisis) return;
    try {
      map.flyTo({
        center: [crisis.location.longitude, crisis.location.latitude],
        zoom: 3,
      });
    } catch {
      // Preview panel still shows the selection.
    }
  }, [selectedCrisisId, crises]);

  if (failed) {
    return (
      <div
        role="alert"
        className="rounded-md border border-amber-300 bg-amber-50 p-4 text-slate-800"
      >
        <p className="font-semibold">Operational map unavailable.</p>
        <p className="mt-1 max-w-prose text-sm">
          The map could not be loaded (WebGL, style, or tile failure). The
          crisis directory below is complete and remains usable without the map
          — every crisis on the map is listed there.
        </p>
      </div>
    );
  }

  const resetView = () => {
    const map = mapRef.current;
    const initial = boundsForCrises(crisesRef.current);
    if (!map || !initial) return;
    try {
      map.fitBounds(
        [
          [initial.west, initial.south],
          [initial.east, initial.north],
        ],
        { padding: 24 }
      );
    } catch {
      // No-op: the directory remains available.
    }
  };

  return (
    <div className="relative">
      {degraded ? (
        <p
          role="status"
          className="mb-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-slate-800"
        >
          Some map data failed to load. Crisis markers may be incomplete — the
          crisis directory below lists every crisis regardless.
        </p>
      ) : null}
      <div
        ref={containerRef}
        role="group"
        aria-label="Operational map of crises. Pan and zoom with pointer, touch, or mouse. Crisis markers are buttons; the crisis directory below provides a full text alternative."
        className="h-[420px] w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100"
      />
      <button
        type="button"
        onClick={resetView}
        className="absolute left-3 top-3 z-10 inline-flex min-h-11 items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-teal-900 shadow ring-1 ring-slate-300 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
      >
        Reset map view
      </button>
      <p className="mt-2 text-sm text-slate-600">
        Amber markers are stale records. Basemap attribution is shown in the map
        corner.{" "}
        <span className="font-medium text-slate-800">
          Text alternative: use the crisis directory below.
        </span>
      </p>
    </div>
  );
}
