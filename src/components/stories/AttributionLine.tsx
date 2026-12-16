import {
  getAttributionFreshnessAtReferenceInstant,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "../../domain";
import type { Attribution, Source } from "../../domain";
import { formatDate, freshnessLabel } from "./story-labels";

/**
 * Named editorial/source attribution with publication, retrieval and
 * review dates, confidence and derived freshness (spec §§4.6–4.7).
 * Freshness is computed as of the unified reference instant (`now`,
 * resolved once; real clock by default when omitted).
 */
export default function AttributionLine({
  attribution,
  sourcesById,
  now,
  sourceLabel = "Source",
}: {
  attribution: Attribution;
  sourcesById: ReadonlyMap<string, Source>;
  now?: ReferenceInstantInput;
  sourceLabel?: string;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  const sourceNames = attribution.sourceIds
    .map((id) => sourcesById.get(id)?.name ?? id)
    .join(", ");
  const freshness = getAttributionFreshnessAtReferenceInstant(
    attribution,
    referenceInstant
  );
  return (
    <p className="text-sm text-slate-600">
      {sourceLabel}: {sourceNames} · Published{" "}
      {formatDate(attribution.publishedAt)} · Retrieved{" "}
      {formatDate(attribution.retrievedAt)} · Last reviewed{" "}
      {formatDate(attribution.reviewedAt)} · Confidence:{" "}
      {attribution.confidence} · Freshness: {freshnessLabel(freshness)}
    </p>
  );
}
