import { DatasetGate } from "../data/useDataset";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CRISIS_SEARCH_PARAM,
  applyCrisisFilters,
  createDefaultFilters,
  resolveSelectedCrisis,
  selectCrisis,
  selectedCrisisFromSearchParams,
  type Crisis,
  type DomainDataset,
} from "../domain/index";
import CrisisList from "../components/globe/CrisisList";
import CrisisPreview from "../components/globe/CrisisPreview";
import GlobeSection from "../components/globe/GlobeSection";
import { EmptyState } from "../components/states/States";

type SelectionSource = "globe" | "directory";

/**
 * Operational crisis explorer (spec §4.4B/§4.5): a lazily-loaded cinematic
 * globe plus an always-available equivalent crisis list and preview.
 * Selection is shared state in the `crisis` URL search param (domain
 * filters.ts): marker clicks, list activation and deep links all read
 * and write the same param, so globe, directory and later map stay in
 * sync without an account. Sample seed data is labelled as sample and
 * freshness is assessed at dataset capture time — stale stays stale.
 */
export default function ExplorePage({
  dataset,
}: { dataset?: DomainDataset } = {}) {
  if (dataset) {
    return <ExploreContent dataset={dataset} />;
  }
  return (
    <DatasetGate>{(data) => <ExploreContent dataset={data} />}</DatasetGate>
  );
}

function ExploreContent({ dataset }: { dataset: DomainDataset }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const crises = useMemo(
    () => applyCrisisFilters(dataset.crises, createDefaultFilters().crises),
    [dataset]
  );
  const sourcesById = useMemo(
    () => new Map(dataset.sources.map((source) => [source.id, source])),
    [dataset]
  );
  const referenceDate = dataset.capturedAt;

  const selectedState = selectedCrisisFromSearchParams(searchParams);
  const selectedCrisis = resolveSelectedCrisis(selectedState, crises) ?? null;
  const crisesWithLocation = crises.filter((crisis) => crisis.location);

  const handleSelect = (crisis: Crisis, source: SelectionSource) => {
    const next = selectCrisis(selectedState, crisis.id, source);
    const nextParams = new URLSearchParams(searchParams);
    if (next.crisisId) {
      // Shareable slug in the URL; resolveSelectedCrisis matches id or slug.
      nextParams.set(CRISIS_SEARCH_PARAM, crisis.slug);
    } else {
      nextParams.delete(CRISIS_SEARCH_PARAM);
    }
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Explore
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        Rotate the globe or use the crisis list to explore current crises. The
        globe is a storytelling surface with approximate positions — the{" "}
        <Link className="underline" to="/crises">
          crisis directory
        </Link>{" "}
        and operational map are the source for geographic detail.
      </p>
      <p
        role="note"
        className="mt-3 max-w-prose border border-amber-600 bg-amber-50 px-3 py-2 text-sm text-amber-950"
      >
        {dataset.label} Freshness below is assessed at sample capture (
        {new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(referenceDate))}
        ).
      </p>

      {crises.length === 0 ? (
        <EmptyState
          title="No crises listed yet"
          description="No published crises are available to explore right now. This does not mean there is no humanitarian need."
        />
      ) : (
        <>
          <div className="mt-6">
            <GlobeSection
              crises={crisesWithLocation}
              selectedCrisisId={selectedCrisis?.id ?? null}
              onSelect={(crisis) => handleSelect(crisis, "globe")}
            />
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold text-slate-950">
                Crisis list
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                Keyboard and screen-reader equivalent of the globe markers.
                Activate a crisis to preview it and update the shareable link.
              </p>
              <div className="mt-3">
                <CrisisList
                  crises={crises}
                  selectedCrisisId={selectedCrisis?.id ?? null}
                  referenceDate={referenceDate}
                  onSelect={(crisis) => handleSelect(crisis, "directory")}
                />
              </div>
            </div>
            <CrisisPreview
              crisis={selectedCrisis}
              sourcesById={sourcesById}
              referenceDate={referenceDate}
            />
          </div>
        </>
      )}
    </div>
  );
}
