import { Link } from "react-router-dom";
import {
  crisisDiscoveryHref,
  crisisProfileHref,
  getAttributionFreshness,
  type Crisis,
  type ReferenceInstantInput,
  type Source,
} from "../../domain/index";
import { EmptyState } from "../states/States";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
} from "./marker-encoding";

interface CrisisPreviewProps {
  crisis: Crisis | null;
  sourcesById: ReadonlyMap<string, Source>;
  /** Unified reference instant freshness is assessed against; defaults to the real current instant. */
  now?: ReferenceInstantInput;
  /** Current shared discovery URL params (ticket 32 continuity): onward links carry selection and filters. */
  discoveryParams?: URLSearchParams;
}

export function formatReviewDate(isoDateTime: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(isoDateTime));
}

/**
 * Crisis preview for the selected marker/list item: summary, status,
 * category, severity, freshness + last-reviewed date, and source
 * attribution resolved from attribution.sourceIds. Links onward to the
 * crisis profile route (`/crises/:slug`, built by ticket 05).
 * Freshness is assessed at the unified reference instant — stale seed
 * data is shown as stale, never presented as live.
 */
export default function CrisisPreview({
  crisis,
  sourcesById,
  now,
  discoveryParams,
}: CrisisPreviewProps) {
  const carriedParams = discoveryParams ?? new URLSearchParams();
  if (!crisis) {
    return (
      <EmptyState
        title="No crisis selected"
        description="Select a crisis marker on the globe or from the list to see its summary, status, freshness and sources here."
      />
    );
  }

  const freshness = getAttributionFreshness(crisis.attribution, now);
  const category = CATEGORY_MARKER_ENCODING[crisis.category];
  const statusCue = STATUS_MARKER_CUES[crisis.status];
  const sources = crisis.attribution.sourceIds
    .map((sourceId) => sourcesById.get(sourceId))
    .filter((source): source is Source => source !== undefined);

  return (
    <section aria-live="polite" aria-label={`Crisis preview: ${crisis.name}`}>
      <h2 className="text-2xl font-semibold text-slate-950">{crisis.name}</h2>
      <p className="mt-2 text-slate-800">{crisis.description}</p>
      <dl className="mt-4 grid gap-2 text-sm text-slate-800">
        <div>
          <dt className="font-semibold text-slate-600">Category</dt>
          <dd>
            <span aria-hidden="true">{category.glyph} </span>
            {crisis.category} ({category.shapeLabel} marker)
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-600">Status</dt>
          <dd>
            {crisis.status} ({statusCue.label} cue on globe)
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-600">Severity</dt>
          <dd>{crisis.severity.level}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-600">Freshness</dt>
          <dd>Freshness: {freshness}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-600">Last reviewed</dt>
          <dd>{formatReviewDate(crisis.attribution.reviewedAt)}</dd>
        </div>
        {crisis.location ? (
          <div>
            <dt className="font-semibold text-slate-600">Location</dt>
            <dd>
              {crisis.location.label} ({crisis.location.precision} location —
              globe position is indicative only, not geographic truth)
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="mt-4">
        <h3 className="text-sm font-semibold text-slate-600">Sources</h3>
        {sources.length > 0 ? (
          <ul className="mt-1 list-disc pl-5 text-sm text-slate-800">
            {sources.map((source) => (
              <li key={source.id}>
                <a
                  className="inline-flex min-h-11 items-center underline decoration-teal-700 underline-offset-2"
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {source.name}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-slate-700">
            No named source recorded for this crisis summary.
          </p>
        )}
      </div>
      <p className="mt-5 flex flex-wrap gap-3">
        <Link
          className="inline-flex min-h-11 items-center bg-teal-800 px-4 py-2 font-semibold text-white hover:bg-teal-700"
          to={crisisProfileHref(crisis.slug, carriedParams)}
        >
          View {crisis.name} crisis profile
        </Link>
        <Link
          className="inline-flex min-h-11 items-center px-4 py-2 font-semibold text-teal-900 underline decoration-2 underline-offset-4 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          to={crisisDiscoveryHref("/crises", carriedParams, {
            crisisId: crisis.slug,
          })}
        >
          View {crisis.name} on the operational map
        </Link>
      </p>
    </section>
  );
}
