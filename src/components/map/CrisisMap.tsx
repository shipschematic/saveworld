import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { getAttributionFreshness } from "../../domain/index";
import type { Crisis, ReferenceInstantInput } from "../../domain/index";
import {
  boundsForCrises,
  crisesInBounds,
  getMappableCrises,
  resolveMapStyleUrl,
} from "./map-helpers";
import type { MapBounds } from "./map-helpers";
import { CATEGORY_MARKER_ENCODING } from "../globe/marker-encoding";
import {
  MAP_MARKER_MIN_TOUCH_TARGET_PX,
  mapMarkerAccessibleName,
  mapMarkerStyle,
} from "./map-marker-encoding";
import { usePrefersReducedMotion } from "../globe/webgl";

/**
 * Operational map (ticket 04, spec §4.4C; encoding per ticket 35):
 * MapLibre GL JS with crisis markers using the same category glyph and
 * colour, status cue kind, and severity scale as the globe (see
 * `map-marker-encoding`), a scale control, and a legend explaining
 * every encoding. Marker positions are the crises' approximate
 * locations; no geographic area is drawn around them, because the
 * data carries no geographic radius (the earlier fixed screen-pixel
 * "area" circles were removed rather than given an invented radius).
 *
 * Failure contract: any WebGL, style, or tile failure degrades to an
 * inline notice rendered here; the crisis directory on the same page
 * is independent of this component and stays fully usable. This
 * component must never throw into the page.
 *
 * Markers are real <button> elements (MapLibre Marker elements), so
 * they are keyboard focusable and operable without a pointer. Map
 * data is scoped to the visible area: markers are re-derived from the
 * directory-filtered crises intersected with the current map bounds,
 * and updated in place — a marker instance survives pan/zoom/filter
 * changes while its crisis stays in scope.
 */

export interface CrisisMapLayers {
  /** Crisis location markers. */
  locations: boolean;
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

interface MarkerRecord {
  marker: maplibregl.Marker;
  element: HTMLButtonElement;
  crisis: Crisis;
  /** Encoding last written to the element, so unchanged markers are skipped. */
  label: string;
  title: string;
  selected: boolean;
  longitude: number;
  latitude: number;
}

const containerClassName = (expanded: boolean): string =>
  expanded
    ? "h-full w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100"
    : "h-[420px] w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100";

const mapControlButtonClassName =
  "inline-flex min-h-11 items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-teal-900 shadow ring-1 ring-slate-300 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800";

/**
 * Marker styles owned by this component (ticket 39): the focus ring
 * lives on the hit-area button (so it never fights the visual span's
 * inline status outline), and vendor MapLibre control buttons are
 * enlarged from their 29px default to 44px touch targets.
 */
const CRISIS_MAP_STYLE = [
  ".crisis-map-marker:focus-visible{outline:3px solid #0f766e;outline-offset:2px}",
  ".crisis-map-marker:focus:not(:focus-visible){outline:none}",
  ".maplibregl-ctrl button{min-width:44px;min-height:44px}",
].join("\n");

/**
 * Write one crisis's encoding (name, pressed state, glyph, style, title)
 * onto a marker element.
 *
 * The element is a >=44px transparent hit-area button (ticket 39);
 * the severity-sized visual circle is an `aria-hidden` span inside it,
 * so marker size keeps encoding severity while the touch target meets
 * 44px. Accessible-name fields are unchanged from ticket 35.
 */
function applyMarkerEncoding(
  element: HTMLButtonElement,
  crisis: Crisis,
  label: string,
  title: string,
  selected: boolean,
  stale: boolean
): void {
  element.setAttribute("aria-label", label);
  element.setAttribute("aria-pressed", selected ? "true" : "false");
  element.classList.add("crisis-map-marker");
  const min = MAP_MARKER_MIN_TOUCH_TARGET_PX;
  element.style.cssText = [
    `min-width:${min}px`,
    `min-height:${min}px`,
    "display:inline-flex",
    "align-items:center",
    "justify-content:center",
    "background:transparent",
    "border:0",
    "padding:0",
    "cursor:pointer",
  ].join(";");
  let visual = element.querySelector<HTMLElement>("[data-map-marker-visual]");
  if (!visual) {
    visual = document.createElement("span");
    visual.dataset.mapMarkerVisual = "";
    visual.setAttribute("aria-hidden", "true");
    element.appendChild(visual);
  }
  visual.style.cssText = mapMarkerStyle(crisis, { selected, stale });
  visual.textContent = CATEGORY_MARKER_ENCODING[crisis.category].glyph;
  element.title = title;
}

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
  const markersRef = useRef<Map<string, MarkerRecord>>(new Map());
  const loadedRef = useRef(false);
  const crisesRef = useRef(crises);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const onSelectCrisisRef = useRef(onSelectCrisis);
  const [failed, setFailed] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(false);
  const expandedWrapperRef = useRef<HTMLDivElement | null>(null);
  const expandButtonRef = useRef<HTMLButtonElement | null>(null);
  const shrinkButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasExpandedRef = useRef(false);

  reducedMotionRef.current = reducedMotion;
  crisesRef.current = crises;
  onBoundsChangeRef.current = onBoundsChange;
  onSelectCrisisRef.current = onSelectCrisis;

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
      setLoading(false);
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
    try {
      map.addControl(
        new maplibregl.ScaleControl({ unit: "imperial" }),
        "bottom-left"
      );
    } catch {
      // Scale control is an enhancement; markers still work.
    }
    map.on("error", () => {
      if (!loadedRef.current) {
        setFailed(true);
        setLoading(false);
      } else {
        setDegraded(true);
      }
    });
    map.on("load", () => {
      loadedRef.current = true;
      setLoading(false);
      const initial = boundsForCrises(crisesRef.current);
      if (initial) {
        try {
          map.fitBounds(
            [
              [initial.west, initial.south],
              [initial.east, initial.north],
            ],
            {
              padding: 24,
              // Instant under reduced motion (ticket 39, ISSUE-024).
              duration: reducedMotionRef.current ? 0 : undefined,
            }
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
      for (const record of markersRef.current.values()) record.marker.remove();
      markersRef.current.clear();
      loadedRef.current = false;
      map.remove();
      if (mapRef.current === map) mapRef.current = null;
    };
    // MapLibre owns its own lifecycle; prop changes flow through the
    // dedicated effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Markers: updated in place when the filtered set, selection, layer
  // toggle, or visible bounds change. Existing marker instances are
  // reused (encoding refreshed on the same element); only markers for
  // crises leaving scope are removed and new ones created.
  useEffect(() => {
    const map = mapRef.current;
    const desired =
      !map || failed || !activeLayers.locations
        ? []
        : crisesInBounds(getMappableCrises(crises), bounds);
    const desiredIds = new Set(desired.map((crisis) => crisis.id));
    for (const [id, record] of [...markersRef.current]) {
      if (!desiredIds.has(id)) {
        record.marker.remove();
        markersRef.current.delete(id);
      }
    }
    if (!map || failed || !activeLayers.locations) return;
    for (const crisis of desired) {
      const selected = crisis.id === selectedCrisisId;
      const freshness = getAttributionFreshness(crisis.attribution, now);
      const stale = freshness === "stale";
      const label = mapMarkerAccessibleName(crisis, freshness, selected);
      const title = `${crisis.location.label}${stale ? " — stale record" : ""}`;
      const { longitude, latitude } = crisis.location;
      const existing = markersRef.current.get(crisis.id);
      if (existing) {
        existing.crisis = crisis;
        // Re-encode only when something the encoding reads has changed.
        // Selection changes touch the previous and next selected marker,
        // not every marker in scope.
        if (
          existing.selected !== selected ||
          existing.label !== label ||
          existing.title !== title
        ) {
          applyMarkerEncoding(
            existing.element,
            crisis,
            label,
            title,
            selected,
            stale
          );
          existing.label = label;
          existing.title = title;
          existing.selected = selected;
        }
        if (
          existing.longitude !== longitude ||
          existing.latitude !== latitude
        ) {
          existing.marker.setLngLat([longitude, latitude]);
          existing.longitude = longitude;
          existing.latitude = latitude;
        }
      } else {
        const element = document.createElement("button");
        element.type = "button";
        applyMarkerEncoding(element, crisis, label, title, selected, stale);
        const marker = new maplibregl.Marker({ element })
          .setLngLat([longitude, latitude])
          .addTo(map);
        const record: MarkerRecord = {
          marker,
          element,
          crisis,
          label,
          title,
          selected,
          longitude,
          latitude,
        };
        element.addEventListener("click", () =>
          onSelectCrisisRef.current(record.crisis)
        );
        markersRef.current.set(crisis.id, record);
      }
    }
  }, [crises, selectedCrisisId, activeLayers.locations, bounds, failed, now]);

  // Centre the selected crisis when the selection comes from elsewhere
  // (directory, globe deep link). The directory preview remains the
  // accessible source of truth if the map cannot move. Crises are read
  // through the ref: a filter change that refreshes `crises` must not
  // restart the flight animation, and selecting must not re-filter.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedCrisisId) return;
    const crisis = getMappableCrises(crisesRef.current).find(
      (c) => c.id === selectedCrisisId
    );
    if (!crisis) return;
    try {
      const center: [number, number] = [
        crisis.location.longitude,
        crisis.location.latitude,
      ];
      if (reducedMotionRef.current) {
        // Instant move under reduced motion (ticket 39, ISSUE-024):
        // no flyTo animation for users who requested reduced motion.
        map.jumpTo({ center, zoom: 3 });
      } else {
        map.flyTo({ center, zoom: 3 });
      }
    } catch {
      // Preview panel still shows the selection.
    }
  }, [selectedCrisisId]);

  // Keep the canvas matched to the container when expanded/shrunk.
  useEffect(() => {
    try {
      mapRef.current?.resize();
    } catch {
      // Directory remains available.
    }
  }, [expanded]);

  // Expand mode focus/scroll management (ticket 39, deferred from #35):
  // lock body scroll, move focus into the expanded map, restore scroll
  // on exit, and return focus to the (collapsed) toggle after exit.
  useEffect(() => {
    if (!expanded) {
      // Return focus after the toggle re-renders in collapsed form.
      if (wasExpandedRef.current) {
        expandButtonRef.current?.focus();
      }
      wasExpandedRef.current = false;
      return;
    }
    wasExpandedRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    shrinkButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [expanded]);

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
        { padding: 24, duration: reducedMotion ? 0 : undefined }
      );
    } catch {
      // No-op: the directory remains available.
    }
  };

  /** Close expand mode and return focus to its toggle (ticket 39). */
  const closeExpanded = () => {
    // Focus returns to the toggle in the effect above, after the
    // collapsed form (and its ref) has rendered.
    setExpanded(false);
  };

  /**
   * Expanded-mode keyboard handling (ticket 39): Escape closes and
   * returns focus; Tab is trapped inside the expanded map.
   */
  const handleExpandedKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!expanded) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeExpanded();
      return;
    }
    if (event.key !== "Tab") return;
    const wrapper = expandedWrapperRef.current;
    if (!wrapper) return;
    const focusable = Array.from(
      wrapper.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => element.tabIndex >= 0);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const categoryLegend = (
    Object.entries(CATEGORY_MARKER_ENCODING) as Array<
      [string, { glyph: string; shapeLabel: string }]
    >
  )
    .map(
      ([category, encoding]) =>
        `${encoding.glyph} ${category} (${encoding.shapeLabel})`
    )
    .join(", ");

  return (
    <>
      <style>{CRISIS_MAP_STYLE}</style>
      <div
        ref={expandedWrapperRef}
        onKeyDown={handleExpandedKeyDown}
        className={
          expanded ? "fixed inset-0 z-40 bg-slate-100 p-3" : "relative"
        }
      >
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
          aria-busy={loading}
          className={containerClassName(expanded)}
        />
        {loading ? (
          <p
            role="status"
            className="absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow ring-1 ring-slate-300"
          >
            Loading operational map…
          </p>
        ) : null}
        <div className="absolute left-3 top-3 z-10 flex flex-col gap-2">
          <button
            type="button"
            onClick={resetView}
            className={mapControlButtonClassName}
          >
            Reset map view
          </button>
          <button
            type="button"
            ref={expanded ? shrinkButtonRef : expandButtonRef}
            aria-expanded={expanded}
            onClick={() => (expanded ? closeExpanded() : setExpanded(true))}
            className={mapControlButtonClassName}
          >
            {expanded ? "Shrink map" : "Expand map"}
          </button>
        </div>
      </div>
      <div className="mt-3 max-w-prose space-y-1 text-sm text-slate-700">
        <p>
          <span className="font-semibold text-slate-900">Map legend:</span>{" "}
          Symbol and fill colour show category — {categoryLegend}.
        </p>
        <p>
          Marker size grows with severity level (critical largest, then high,
          moderate, unknown, low).
        </p>
        <p>
          Status cue: solid outer ring = deteriorating; dashed outline =
          emerging; dotted outline = recovery; no extra outline = ongoing.
        </p>
        <p>
          Hatched amber fill shows a stale record (also stated in the marker
          name); a dark border and outer ring show the selected marker (also
          stated in its name).
        </p>
        <p>
          Marker positions are approximate locations. The scale control shows
          ground distance; basemap attribution is shown in the map corner.{" "}
          <span className="font-medium text-slate-800">
            Text alternative: use the crisis directory below.
          </span>
        </p>
      </div>
    </>
  );
}
