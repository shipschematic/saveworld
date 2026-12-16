import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  crisisDiscoveryHref,
  resolveReferenceInstant,
  resolveSelectedCrisis,
  sampleDataset,
  type Crisis,
  type ReferenceInstantInput,
} from "../domain/index";
import CrisisList, {
  type CrisisRevealRequest,
} from "../components/globe/CrisisList";
import CrisisPreview from "../components/globe/CrisisPreview";
import GlobeSection from "../components/globe/GlobeSection";
import { EmptyState } from "../components/states/States";
import { pageTitleClass } from "../components/primitives/typography";
import CrisisFilters from "./crises/CrisisFilters";
import { filterCrisesForDirectory } from "./crises/directory";
import { useCrisisDiscoveryState } from "./crises/useCrisisDiscoveryState";

/**
 * Operational crisis explorer (spec §4.4B/§4.5): a lazily-loaded cinematic
 * globe plus an always-available equivalent crisis list and preview.
 * Since ticket 31 the full discovery state — keyword, category/status/
 * region filters, open/under-addressed narrowing, and selection in the
 * `crisis` URL param — is the same URL-backed model as the crisis
 * directory (`useCrisisDiscoveryState`): marker clicks, list activation,
 * filter changes and deep links all read/write the same params, so
 * globe, directory and map stay in sync without an account, and
 * refresh/share/Back/Forward restore the same view. Sample seed data is
 * labelled as sample; the dataset capture date is provenance only, and
 * freshness is assessed at the unified reference instant (real current
 * instant by default).
 */
export default function ExplorePage({ now }: { now?: ReferenceInstantInput }) {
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

  const crises = useMemo(
    () =>
      filterCrisesForDirectory(sampleDataset, {
        crisisFilters,
        searchQuery,
        openOpportunitiesOnly,
        underAddressedOnly,
      }),
    [crisisFilters, searchQuery, openOpportunitiesOnly, underAddressedOnly]
  );
  const sourcesById = useMemo(
    () => new Map(sampleDataset.sources.map((source) => [source.id, source])),
    []
  );
  const referenceInstant = useMemo(() => resolveReferenceInstant(now), [now]);

  // Resolve selection against the full published set (as the directory
  // does) so narrowing never silently drops the selected crisis.
  const selectedCrisis =
    resolveSelectedCrisis(selectedState, sampleDataset.crises) ?? null;
  const crisesWithLocation = useMemo(
    () => crises.filter((crisis) => crisis.location),
    [crises]
  );

  // A selection made on the globe also reveals its row in the list: the
  // canvas gives no visible feedback on its own, especially when the list
  // is below the fold. List clicks keep the list where the user left it.
  const [revealRequest, setRevealRequest] =
    useState<CrisisRevealRequest | null>(null);
  const revealNonceRef = useRef(0);
  // The URL writer changes identity on every navigation; keep the latest in
  // a ref so the selection callbacks stay stable and markers can bail out
  // of re-rendering when their own props did not change.
  const writeSelectedCrisisIdRef = useRef(writeSelectedCrisisId);
  useEffect(() => {
    writeSelectedCrisisIdRef.current = writeSelectedCrisisId;
  }, [writeSelectedCrisisId]);

  const handleSelect = useCallback(
    (crisis: Crisis, source: "globe" | "directory") => {
      // Shareable slug in the URL; resolveSelectedCrisis matches id or slug.
      writeSelectedCrisisIdRef.current(crisis.slug);
      if (source === "globe") {
        revealNonceRef.current += 1;
        setRevealRequest({
          crisisId: crisis.id,
          nonce: revealNonceRef.current,
        });
      } else {
        setRevealRequest(null);
      }
    },
    []
  );

  const handleGlobeSelect = useCallback(
    (crisis: Crisis) => handleSelect(crisis, "globe"),
    [handleSelect]
  );
  const handleListSelect = useCallback(
    (crisis: Crisis) => handleSelect(crisis, "directory"),
    [handleSelect]
  );

  return (
    <div>
      <h1 className={pageTitleClass}>Explore</h1>
      <p className="mt-4 max-w-prose text-lg text-body">
        Rotate the globe or use the crisis list to explore current crises. The
        globe is a storytelling surface with approximate positions — the{" "}
        <Link
          className="underline"
          to={crisisDiscoveryHref("/crises", currentSearchParams)}
        >
          crisis directory
        </Link>{" "}
        and operational map are the source for geographic detail.
      </p>
      <p
        role="note"
        className="mt-3 max-w-prose border border-caution-border bg-caution-bg px-3 py-2 text-sm text-caution-text"
      >
        {sampleDataset.label} Sample data captured{" "}
        {new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(sampleDataset.capturedAt))}{" "}
        — the capture date is provenance only, not the freshness reference.
        Freshness below is assessed at the current reference instant.
      </p>

      <div className="mt-6">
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

      <p aria-live="polite" className="mt-4 text-base text-body-strong">
        Showing {crises.length} of {sampleDataset.crises.length} crises
      </p>

      {sampleDataset.crises.length === 0 ? (
        <EmptyState
          title="No crises listed yet"
          description="No published crises are available to explore right now. This does not mean there is no humanitarian need."
        />
      ) : crises.length === 0 ? (
        <EmptyState
          title="No crises match the current filters"
          description="Try clearing or loosening the filters. An empty result here does not mean no humanitarian need exists — it only means no listed crisis matches these filters."
        >
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-5 py-2 font-semibold text-on-primary hover:bg-primary-deep focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="mt-6">
            <GlobeSection
              crises={crisesWithLocation}
              selectedCrisisId={selectedCrisis?.id ?? null}
              onSelect={handleGlobeSelect}
            />
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold text-ink">Crisis list</h2>
              <p className="mt-1 text-sm text-body">
                Keyboard and screen-reader equivalent of the globe markers.
                Activate a crisis to preview it and update the shareable link.
              </p>
              <div className="mt-3">
                <CrisisList
                  crises={crises}
                  selectedCrisisId={selectedCrisis?.id ?? null}
                  now={referenceInstant}
                  onSelect={handleListSelect}
                  revealRequest={revealRequest}
                />
              </div>
            </div>
            <CrisisPreview
              crisis={selectedCrisis}
              sourcesById={sourcesById}
              now={referenceInstant}
              discoveryParams={currentSearchParams}
            />
          </div>
        </>
      )}
    </div>
  );
}
