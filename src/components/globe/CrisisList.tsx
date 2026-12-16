import { useEffect, useRef } from "react";
import {
  getAttributionFreshness,
  type Crisis,
  type ReferenceInstantInput,
} from "../../domain/index";
import {
  CATEGORY_MARKER_ENCODING,
  STATUS_MARKER_CUES,
} from "./marker-encoding";

/**
 * Reveal request from a globe/canvas selection: scroll the matching row
 * into view and focus it (tabIndex -1). The nonce re-triggers the effect
 * when the same crisis is selected again.
 */
export interface CrisisRevealRequest {
  crisisId: string;
  nonce: number;
}

interface CrisisListProps {
  crises: readonly Crisis[];
  selectedCrisisId: string | null;
  /** Unified reference instant freshness is assessed against; defaults to the real current instant. */
  now?: ReferenceInstantInput;
  onSelect: (crisis: Crisis, source: "directory") => void;
  revealRequest?: CrisisRevealRequest | null;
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
  revealRequest,
}: CrisisListProps) {
  const itemRefs = useRef(new Map<string, HTMLLIElement>());

  useEffect(() => {
    if (!revealRequest) return;
    const item = itemRefs.current.get(revealRequest.crisisId);
    if (!item) return;
    item.scrollIntoView({ block: "nearest" });
    // Focus after scrolling, without letting focus scroll again.
    item.focus({ preventScroll: true });
  }, [revealRequest]);

  return (
    <ul className="flex list-none flex-col gap-2 p-0">
      {crises.map((crisis) => {
        const category = CATEGORY_MARKER_ENCODING[crisis.category];
        const statusCue = STATUS_MARKER_CUES[crisis.status];
        const freshness = getAttributionFreshness(crisis.attribution, now);
        const isSelected = crisis.id === selectedCrisisId;
        return (
          <li
            key={crisis.id}
            tabIndex={-1}
            ref={(item) => {
              if (item) itemRefs.current.set(crisis.id, item);
              else itemRefs.current.delete(crisis.id);
            }}
          >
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
