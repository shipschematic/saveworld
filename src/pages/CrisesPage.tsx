import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import { CautionNote } from "../components/primitives/Primitives";
import {
  eyebrowClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  sectionTitleClass,
} from "../components/primitives/typography";
import {
  crisesInBounds,
  getMappableCrises,
} from "../components/map/map-helpers";
import { usePrefersReducedMotion } from "../components/globe/webgl";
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

interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

const checkboxClass =
  "size-5 shrink-0 rounded border-line-strong accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const labelClass = "flex min-h-11 items-center gap-2 text-sm text-body-strong";

function ActiveFilterChips({ filters }: { filters: ActiveFilterChip[] }) {
  if (filters.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-2"
    >
      <span className={eyebrowClass}>Active</span>
      {filters.map((filter) => (
        <button
          key={filter.key}
          type="button"
          onClick={filter.onRemove}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface-raised px-3 py-1.5 text-sm text-body-strong transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span className="sr-only">Remove filter: </span>
          {filter.label}
          <span aria-hidden="true" className="text-muted">
            ×
          </span>
        </button>
      ))}
    </div>
  );
}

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
  });
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const reducedMotion = usePrefersReducedMotion();
  const previewRef = useRef<HTMLElement | null>(null);
  const directoryResultsRef = useRef<HTMLDivElement | null>(null);
  // Set only by a map-marker activation; never by URL restore (deep link,
  // Back/Forward) or the directory, so those never force a scroll.
  const pendingMapSelectionRef = useRef<string | null>(null);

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

  /**
   * Reveal a selection made on the map: scroll the preview (or the
   * matching directory card when no preview is rendered) into view with
   * the least movement, then move focus there. The target is focusable
   * with tabIndex -1, not added to the tab order.
   */
  const revealCrisisSelection = useCallback(
    (crisisId: string) => {
      const preview = previewRef.current;
      const directoryCard =
        directoryResultsRef.current?.querySelector<HTMLElement>(
          `[data-crisis-id="${crisisId}"]`
        );
      const target = preview ?? directoryCard;
      if (!target) return;
      // Browsers always provide scrollIntoView; guard so non-visual
      // renderers (jsdom) still get the focus move.
      if (typeof target.scrollIntoView === "function") {
        target.scrollIntoView({
          block: "nearest",
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
      target.focus({ preventScroll: true });
    },
    [reducedMotion]
  );

  const handleSelectCrisis = useCallback(
    (crisis: Crisis) => {
      if (selectedCrisis?.id === crisis.id) {
        // Already selected: the URL write below is a no-op, so the
        // post-render effect would not run; reveal immediately.
        revealCrisisSelection(crisis.id);
      } else {
        pendingMapSelectionRef.current = crisis.id;
      }
      writeSelectedCrisisId(crisis.slug);
    },
    [revealCrisisSelection, selectedCrisis, writeSelectedCrisisId]
  );

  useEffect(() => {
    const pending = pendingMapSelectionRef.current;
    if (pending === null || selectedCrisis?.id !== pending) return;
    pendingMapSelectionRef.current = null;
    revealCrisisSelection(pending);
  }, [revealCrisisSelection, selectedCrisis]);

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
  ].filter((name): name is string => name !== null);

  const selectedFreshness = selectedCrisis
    ? getAttributionFreshness(selectedCrisis.attribution, nowValue)
    : null;

  const activeFilterChips: ActiveFilterChip[] = [
    ...(searchQuery.trim().length > 0
      ? [
          {
            key: "search",
            label: `Search: ${searchQuery.trim()}`,
            onRemove: () => setSearchQuery(""),
          },
        ]
      : []),
    ...crisisFilters.categories.map((category) => ({
      key: `category-${category}`,
      label: CATEGORY_LABELS[category],
      onRemove: () => toggleCategory(category),
    })),
    ...crisisFilters.statuses.map((status) => ({
      key: `status-${status}`,
      label: STATUS_LABELS[status],
      onRemove: () => toggleStatus(status),
    })),
    ...crisisFilters.regionIds.map((region) => ({
      key: `region-${region}`,
      label: REGION_LABELS[region],
      onRemove: () => toggleRegion(region),
    })),
    ...(openOpportunitiesOnly
      ? [
          {
            key: "open-opportunities",
            label: "Open opportunities only",
            onRemove: () => setOpenOpportunitiesOnly(false),
          },
        ]
      : []),
    ...(underAddressedOnly
      ? [
          {
            key: "under-addressed",
            label: "Under-addressed only",
            onRemove: () => setUnderAddressedOnly(false),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-10">
      <header className="border-b border-line pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <p className={eyebrowClass}>Crisis directory</p>
            <h1 className={`${pageTitleClass} mt-3`}>Crises</h1>
          </div>
          <p aria-live="polite" className="data-num text-sm text-body-strong">
            Showing {filteredCrises.length} of {sampleDataset.crises.length}{" "}
            crises
          </p>
        </div>
        <p className="mt-5 max-w-[64ch] text-lg leading-relaxed text-body">
          Explore crises on the operational map or through the searchable crisis
          directory below. Both surfaces share the same filters and selection;
          the directory works without the map, globe, or WebGL.
        </p>
        {sampleDataset.kind === "sample" ? (
          <CautionNote className="mt-5">
            {sampleDataset.label} Dataset captured{" "}
            {formatDate(sampleDataset.capturedAt)} — the capture date is
            provenance only, not the freshness reference. Freshness is assessed
            at the current reference instant.
          </CautionNote>
        ) : null}
      </header>

      <section
        aria-label="Operational map"
        className="rounded-card border border-line bg-surface-raised p-5 shadow-card sm:p-6"
      >
        <h2 className={sectionTitleClass}>Operational map</h2>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
          Zoom and pan the map, or activate a crisis marker for a preview. Text
          alternative: the crisis directory below lists the same crises with the
          same filters and needs no map at all.
        </p>

        <fieldset className="mt-4 rounded-md border border-line bg-surface-sunken p-4">
          <legend className="eyebrow px-1">Map layers</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <label className={labelClass}>
              <input
                type="checkbox"
                className={checkboxClass}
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
          </div>
          <p aria-live="polite" className="mt-2 text-meta text-body">
            Active layers:{" "}
            {activeLayerNames.length > 0 ? activeLayerNames.join(", ") : "none"}
            {mapBounds !== null
              ? ` · ${visibleMarkerCount} crisis marker(s) in the visible map area`
              : ""}
          </p>
        </fieldset>

        <div className="mt-4">
          <MapErrorBoundary>
            <Suspense
              fallback={<LoadingState label="Loading operational map" />}
            >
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
        </div>
      </section>

      {unresolvedSelection ? (
        <p
          role="status"
          className="max-w-prose rounded-md border border-caution-border bg-caution-bg p-4 text-sm text-body-strong"
        >
          The selected crisis in this link (“{selectedState.crisisId}”) was not
          found in the current dataset.{" "}
          <button
            type="button"
            onClick={handleClearSelection}
            className="font-semibold text-primary-deep underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Clear the selection
          </button>{" "}
          to continue browsing.
        </p>
      ) : null}

      {selectedCrisis && selectedFreshness ? (
        <section
          ref={previewRef}
          tabIndex={-1}
          aria-label="Selected crisis preview"
          aria-live="polite"
          className="rounded-card border border-primary bg-primary-soft p-5 focus:outline-2 focus:outline-offset-2 focus:outline-focus sm:p-6"
        >
          <p className={eyebrowClass}>Selected crisis</p>
          <h2 className={`${sectionTitleClass} mt-2`}>{selectedCrisis.name}</h2>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
            {selectedCrisis.description}
          </p>
          <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm text-body-strong sm:grid-cols-2">
            <div>
              <dt className="eyebrow">Status</dt>
              <dd className="mt-1">
                {STATUS_LABELS[selectedCrisis.status]} ·{" "}
                {CATEGORY_LABELS[selectedCrisis.category]} ·{" "}
                {selectedCrisis.regionIds
                  .map((r) => REGION_LABELS[r])
                  .join(", ")}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Freshness</dt>
              <dd className="mt-1">
                {freshnessText(
                  selectedFreshness,
                  selectedCrisis.attribution.reviewedAt
                )}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Sources</dt>
              <dd className="mt-1">
                {sourceNamesFor(selectedCrisis).join(", ")}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Confidence</dt>
              <dd className="mt-1">
                {capitalize(selectedCrisis.attribution.confidence)} confidence
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Affected people</dt>
              <dd className="mt-1">
                {affectedPeopleText(selectedCrisis).replace(
                  "Affected people: ",
                  ""
                )}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Record updated</dt>
              <dd className="mt-1">{formatDate(selectedCrisis.updatedAt)}</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to={crisisProfileHref(selectedCrisis.slug, currentSearchParams)}
              className={primaryButtonClass}
            >
              View crisis profile
            </Link>
            <Link
              to={crisisDiscoveryHref("/explore", currentSearchParams)}
              className={secondaryButtonClass}
            >
              Explore on the globe
            </Link>
            <button
              type="button"
              onClick={handleClearSelection}
              className={secondaryButtonClass}
            >
              Clear selection
            </button>
          </div>
        </section>
      ) : null}

      <section aria-label="Crisis directory" className="space-y-5">
        <div className="border-b border-line pb-4">
          <h2 className={sectionTitleClass}>Crisis directory</h2>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
            Text alternative to the map: every crisis available on the map is
            listed here with its status, sources, and freshness. Search and
            filter without using geographic visualisation.
          </p>
        </div>

        <ActiveFilterChips filters={activeFilterChips} />

        <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
          <aside aria-label="Crisis filters" className="lg:sticky lg:top-24">
            <div className="rounded-card border border-line bg-surface-raised">
              <button
                type="button"
                aria-expanded={filtersOpen}
                aria-controls="crisis-filter-controls"
                onClick={() => setFiltersOpen((open) => !open)}
                className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-line px-4 text-left lg:hidden"
              >
                <span className={eyebrowClass}>Filters</span>
                <span className="text-sm text-body-strong">
                  {filtersOpen ? "Hide" : "Show"}
                </span>
              </button>
              <div
                id="crisis-filter-controls"
                className={filtersOpen ? "block" : "hidden lg:block"}
              >
                <div className="p-4 sm:p-5">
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
                </div>
              </div>
            </div>
          </aside>

          <div ref={directoryResultsRef}>
            {filteredCrises.length === 0 ? (
              <EmptyState
                title="No crises match the current filters"
                description="Try clearing or loosening the filters. An empty result here does not mean no humanitarian need exists — it only means no listed crisis matches these filters."
                actions={
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={primaryButtonClass}
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <ul className="grid gap-4 xl:grid-cols-2">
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
          </div>
        </div>
      </section>
    </div>
  );
}
