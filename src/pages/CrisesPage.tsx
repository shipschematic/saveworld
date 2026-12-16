import { Suspense, lazy, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  crisisDiscoveryHref,
  crisisProfileHref,
  getAttributionFreshness,
  resolveReferenceInstant,
  resolveSelectedCrisis,
  sampleDataset,
} from "../domain/index";
import type { Crisis } from "../domain/index";
import { EmptyState, LoadingState } from "../components/states/States";
import {
  crisesInBounds,
  getMappableCrises,
} from "../components/map/map-helpers";
import type { MapBounds } from "../components/map/map-helpers";
import type { CrisisMapLayers } from "../components/map/CrisisMap";
import CrisisCard, {
  affectedPeopleText,
  freshnessText,
} from "./crises/CrisisCard";
import CrisisFilters from "./crises/CrisisFilters";
import { useCrisisDiscoveryState } from "./crises/useCrisisDiscoveryState";
import MapErrorBoundary from "./crises/MapErrorBoundary";
import {
  crisisHasOpenOpportunity,
  filterCrisesForDirectory,
} from "./crises/directory";
import {
  CATEGORY_LABELS,
  REGION_LABELS,
  STATUS_LABELS,
  capitalize,
  formatDate,
} from "./crises/labels";

/**
 * Operational map + crisis directory (ticket 04, spec §4.4C/§4.5).
 *
 * One shared filter model drives both surfaces: the directory list
 * below is the text alternative to the map and works with no globe,
 * no WebGL, and no tiles. Since ticket 31 the whole discovery state —
 * keyword, category/status/region filters, open/under-addressed
 * narrowing, and selection in the `crisis` URL parameter (holding a
 * crisis slug) — is URL-backed via `useCrisisDiscoveryState`, shared
 * identically with the explore surface, so refresh, shared links and
 * Back/Forward restore the same view. The MapLibre chunk is
 * lazy-loaded for this route only and failure of the map never takes
 * the directory down.
 */

// Lazy so maplibre-gl ships only in this route's chunk, never in the
// initial bundle for visitors who only need the directory list.
const CrisisMap = lazy(() => import("../components/map/CrisisMap"));

export default function CrisesPage({ now }: { now?: Date | string }) {
  const nowValue = useMemo(() => resolveReferenceInstant(now), [now]);
  const {
    discoveryState,
    selectedState,
    currentSearchParams,
    setSearchQuery,
    toggleCategory,
    toggleStatus,
    toggleRegion,
    setOpenOpportunitiesOnly,
    setUnderAddressedOnly,
    clearFilters,
    writeSelectedCrisisId,
  } = useCrisisDiscoveryState();
  const {
    filters: crisisFilters,
    searchQuery,
    openOpportunitiesOnly,
    underAddressedOnly,
  } = discoveryState;
  const [activeLayers, setActiveLayers] = useState<CrisisMapLayers>({
    locations: true,
    areas: true,
  });
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);

  const selectedCrisis = resolveSelectedCrisis(
    selectedState,
    sampleDataset.crises
  );
  const unresolvedSelection =
    selectedState.crisisId !== null && selectedCrisis === null;

  const filteredCrises = useMemo(
    () =>
      filterCrisesForDirectory(sampleDataset, {
        crisisFilters,
        searchQuery,
        openOpportunitiesOnly,
        underAddressedOnly,
      }),
    [crisisFilters, searchQuery, openOpportunitiesOnly, underAddressedOnly]
  );

  const visibleMarkerCount = useMemo(
    () =>
      activeLayers.locations
        ? crisesInBounds(getMappableCrises(filteredCrises), mapBounds).length
        : 0,
    [filteredCrises, mapBounds, activeLayers.locations]
  );

  const sourceNameById = useMemo(
    () => new Map(sampleDataset.sources.map((s) => [s.id, s.name])),
    []
  );
  const sourceNamesFor = useCallback(
    (crisis: Crisis) =>
      crisis.attribution.sourceIds.map((id) => sourceNameById.get(id) ?? id),
    [sourceNameById]
  );

  const handleSelectCrisis = useCallback(
    (crisis: Crisis) => {
      writeSelectedCrisisId(crisis.slug);
    },
    [writeSelectedCrisisId]
  );

  const handleToggleSelectedFromList = useCallback(
    (crisis: Crisis) => {
      if (selectedCrisis !== null && selectedCrisis.id === crisis.id) {
        writeSelectedCrisisId(null);
      } else {
        writeSelectedCrisisId(crisis.slug);
      }
    },
    [selectedCrisis, writeSelectedCrisisId]
  );

  const handleClearSelection = useCallback(() => {
    writeSelectedCrisisId(null);
  }, [writeSelectedCrisisId]);

  const handleBoundsChange = useCallback((bounds: MapBounds) => {
    setMapBounds(bounds);
  }, []);

  const activeLayerNames = [
    activeLayers.locations ? "Crisis locations" : null,
    activeLayers.areas ? "Approximate location areas" : null,
  ].filter((name): name is string => name !== null);

  const selectedFreshness = selectedCrisis
    ? getAttributionFreshness(selectedCrisis.attribution, nowValue)
    : null;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Crises
        </h1>
        <p className="mt-3 max-w-prose text-lg text-slate-700">
          Explore crises on the operational map or through the searchable crisis
          directory below. Both surfaces share the same filters and selection;
          the directory works without the map, globe, or WebGL.
        </p>
        {sampleDataset.kind === "sample" ? (
          <p
            role="note"
            className="mt-4 max-w-prose rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-slate-800"
          >
            {sampleDataset.label} Dataset captured{" "}
            {formatDate(sampleDataset.capturedAt)} — the capture date is
            provenance only, not the freshness reference. Freshness is assessed
            at the current reference instant.
          </p>
        ) : null}
      </header>

      <section aria-label="Operational map" className="space-y-3">
        <h2 className="text-2xl font-bold text-slate-950">Operational map</h2>
        <p className="max-w-prose text-base text-slate-700">
          Zoom and pan the map, or activate a crisis marker for a preview. Text
          alternative: the crisis directory below lists the same crises with the
          same filters and needs no map at all.
        </p>

        <fieldset className="rounded-md border border-slate-300 bg-slate-50 p-4">
          <legend className="px-1 text-base font-semibold text-slate-900">
            Map layers
          </legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <label className="flex items-center gap-2 text-base text-slate-800">
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-slate-400 accent-teal-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                checked={activeLayers.locations}
                onChange={(event) =>
                  setActiveLayers((prev) => ({
                    ...prev,
                    locations: event.target.checked,
                  }))
                }
              />
              Crisis locations
            </label>
            <label className="flex items-center gap-2 text-base text-slate-800">
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-slate-400 accent-teal-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                checked={activeLayers.areas}
                onChange={(event) =>
                  setActiveLayers((prev) => ({
                    ...prev,
                    areas: event.target.checked,
                  }))
                }
              />
              Approximate location areas
            </label>
          </div>
          <p aria-live="polite" className="mt-2 text-sm text-slate-700">
            Active layers:{" "}
            {activeLayerNames.length > 0 ? activeLayerNames.join(", ") : "none"}
            {mapBounds !== null
              ? ` · ${visibleMarkerCount} crisis marker(s) in the visible map area`
              : ""}
          </p>
        </fieldset>

        <MapErrorBoundary>
          <Suspense fallback={<LoadingState label="Loading operational map" />}>
            <CrisisMap
              crises={filteredCrises}
              selectedCrisisId={selectedCrisis?.id ?? null}
              activeLayers={activeLayers}
              onSelectCrisis={handleSelectCrisis}
              onBoundsChange={handleBoundsChange}
              now={nowValue}
            />
          </Suspense>
        </MapErrorBoundary>
      </section>

      {unresolvedSelection ? (
        <p
          role="status"
          className="max-w-prose rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-slate-800"
        >
          The selected crisis in this link (“{selectedState.crisisId}”) was not
          found in the current dataset.{" "}
          <button
            type="button"
            onClick={handleClearSelection}
            className="font-semibold text-teal-900 underline decoration-2 underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Clear the selection
          </button>{" "}
          to continue browsing.
        </p>
      ) : null}

      {selectedCrisis && selectedFreshness ? (
        <section
          aria-label="Selected crisis preview"
          aria-live="polite"
          className="rounded-lg border border-teal-800 bg-teal-50 p-5"
        >
          <h2 className="text-2xl font-bold text-slate-950">
            {selectedCrisis.name}
          </h2>
          <p className="mt-2 max-w-prose text-base text-slate-700">
            {selectedCrisis.description}
          </p>
          <dl className="mt-3 space-y-1 text-sm text-slate-800">
            <div>
              <dt className="inline font-semibold">Status: </dt>
              <dd className="inline">
                {STATUS_LABELS[selectedCrisis.status]} ·{" "}
                {CATEGORY_LABELS[selectedCrisis.category]} ·{" "}
                {selectedCrisis.regionIds
                  .map((r) => REGION_LABELS[r])
                  .join(", ")}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Freshness: </dt>
              <dd className="inline">
                {freshnessText(
                  selectedFreshness,
                  selectedCrisis.attribution.reviewedAt
                )}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Sources: </dt>
              <dd className="inline">
                {sourceNamesFor(selectedCrisis).join(", ")}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Confidence: </dt>
              <dd className="inline">
                {capitalize(selectedCrisis.attribution.confidence)} confidence
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Affected people: </dt>
              <dd className="inline">
                {affectedPeopleText(selectedCrisis).replace(
                  "Affected people: ",
                  ""
                )}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Record updated: </dt>
              <dd className="inline">{formatDate(selectedCrisis.updatedAt)}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={crisisProfileHref(selectedCrisis.slug, currentSearchParams)}
              className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-4 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              View crisis profile
            </Link>
            <Link
              to={crisisDiscoveryHref("/explore", currentSearchParams)}
              className="inline-flex min-h-11 items-center rounded-md bg-white px-4 py-2 font-semibold text-teal-900 ring-1 ring-teal-800 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Explore on the globe
            </Link>
            <button
              type="button"
              onClick={handleClearSelection}
              className="inline-flex min-h-11 items-center rounded-md bg-white px-4 py-2 font-semibold text-teal-900 ring-1 ring-teal-800 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Clear selection
            </button>
          </div>
        </section>
      ) : null}

      <section aria-label="Crisis directory" className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-950">Crisis directory</h2>
        <p className="max-w-prose text-base text-slate-700">
          Text alternative to the map: every crisis available on the map is
          listed here with its status, sources, and freshness. Search and filter
          without using geographic visualisation.
        </p>

        <CrisisFilters
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          crisisFilters={crisisFilters}
          onToggleCategory={toggleCategory}
          onToggleStatus={toggleStatus}
          onToggleRegion={toggleRegion}
          openOpportunitiesOnly={openOpportunitiesOnly}
          onOpenOpportunitiesOnlyChange={setOpenOpportunitiesOnly}
          underAddressedOnly={underAddressedOnly}
          onUnderAddressedOnlyChange={setUnderAddressedOnly}
          onClear={clearFilters}
        />

        <p aria-live="polite" className="text-base text-slate-800">
          Showing {filteredCrises.length} of {sampleDataset.crises.length}{" "}
          crises
        </p>

        {filteredCrises.length === 0 ? (
          <EmptyState
            title="No crises match the current filters"
            description="Try clearing or loosening the filters. An empty result here does not mean no humanitarian need exists — it only means no listed crisis matches these filters."
          >
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Clear filters
            </button>
          </EmptyState>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {filteredCrises.map((crisis) => (
              <li key={crisis.id}>
                <CrisisCard
                  crisis={crisis}
                  sourceNames={sourceNamesFor(crisis)}
                  now={nowValue}
                  discoveryParams={currentSearchParams}
                  selected={selectedCrisis?.id === crisis.id}
                  hasOpenOpportunity={crisisHasOpenOpportunity(
                    crisis.id,
                    sampleDataset.opportunities
                  )}
                  onToggleSelected={handleToggleSelectedFromList}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
