import {
  getAttributionFreshnessAtReferenceInstant,
  type Crisis,
  type ReferenceInstantInput,
} from "../../domain/index";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
} from "./marker-encoding";

interface CrisisListProps {
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  /** Unified reference instant freshness is assessed against; defaults to the real current instant. */
  now?: ReferenceInstantInput;
  onSelect: (crisis: Crisis, source: "directory") => void;
}

/**
 * Keyboard/screen-reader equivalent of the globe markers (spec §4.17):
 * every marker dimension is present as text — category (word + glyph +
 * shape), status (word + cue), severity (word), freshness (word).
 * Native buttons give Enter/Space activation and visible focus for free.
 */
export default function CrisisList({
  crises,
  selectedCrisisId,
  now,
  onSelect,
}: CrisisListProps) {
  return (
    <ul className="flex list-none flex-col gap-2 p-0">
      {crises.map((crisis) => {
        const category = CATEGORY_MARKER_ENCODING[crisis.category];
        const statusCue = STATUS_MARKER_CUES[crisis.status];
        const freshness = getAttributionFreshnessAtReferenceInstant(
          crisis.attribution,
          now
        );
        const isSelected = crisis.id === selectedCrisisId;
        return (
          <li key={crisis.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(crisis, "directory")}
              className={
                isSelected
                  ? "w-full border-2 border-teal-800 bg-teal-50 px-4 py-3 text-left text-slate-950"
                  : "w-full border border-slate-300 bg-white px-4 py-3 text-left text-slate-900 hover:border-teal-700"
              }
            >
              <span className="block font-semibold">
                <span aria-hidden="true">{category.glyph} </span>
                {crisis.name}
              </span>
              <span className="mt-1 block text-sm text-slate-700">
                Category: {crisis.category} ({category.shapeLabel}) · Status:{" "}
                {crisis.status} ({statusCue.label} cue) · Severity:{" "}
                {crisis.severity.level} · Freshness: {freshness}
              </span>
              {crisis.location ? (
                <span className="mt-1 block text-sm text-slate-600">
                  {crisis.location.label}
                </span>
              ) : (
                <span className="mt-1 block text-sm text-slate-600">
                  No approximate location given — listed here without a globe
                  marker.
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
