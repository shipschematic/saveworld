import { Link } from "react-router-dom";
import { crisisProfileHref, getAttributionFreshness } from "../../domain/index";
import type { Crisis, FreshnessStatus } from "../../domain/index";
import {
  CATEGORY_LABELS,
  REGION_LABELS,
  STATUS_LABELS,
  capitalize,
  formatDate,
} from "./labels";

/**
 * One directory card. Freshness is derived from the attribution review
 * date (domain `computeFreshness` thresholds) and stale records are
 * flagged in words, never presented as live. Unknown quantities stay
 * `unknown` — missing data is never rendered as zero.
 */

export function freshnessText(
  freshness: FreshnessStatus,
  reviewedAt: string
): string {
  const date = formatDate(reviewedAt);
  switch (freshness) {
    case "current":
      return `Last reviewed ${date} · Current`;
    case "aging":
      return `Last reviewed ${date} · Aging — verify at source`;
    case "stale":
      return `Last reviewed ${date} · Stale — not current information`;
    case "unknown":
      return "Last reviewed date unknown · Freshness unknown";
  }
}

export function affectedPeopleText(crisis: Crisis): string {
  const quantity = crisis.affectedPeople;
  if (quantity.status === "unknown" || quantity.value === null) {
    return "Affected people: unknown — not available in this sample record (unknown is not zero)";
  }
  const unit = quantity.unit ? ` ${quantity.unit}` : "";
  return `Affected people: ${quantity.value.toLocaleString("en-GB")}${unit} (${quantity.status})`;
}

export interface CrisisCardProps {
  crisis: Crisis;
  sourceNames: string[];
  now: Date | string;
  selected: boolean;
  hasOpenOpportunity: boolean;
  onToggleSelected: (crisis: Crisis) => void;
  /** Current shared discovery URL params (ticket 32 continuity): the profile link carries selection and filters. */
  discoveryParams?: URLSearchParams;
}

export default function CrisisCard({
  crisis,
  sourceNames,
  now,
  selected,
  hasOpenOpportunity,
  onToggleSelected,
  discoveryParams,
}: CrisisCardProps) {
  const freshness = getAttributionFreshness(crisis.attribution, now);
  const stale = freshness === "stale";
  return (
    <article
      className={`rounded-lg border bg-surface p-5 shadow-sm ${
        selected ? "border-primary ring-2 ring-primary" : "border-line-strong"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-xl font-bold text-ink">{crisis.name}</h3>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            stale
              ? "bg-stale-bg text-stale-text"
              : "bg-verified-bg text-verified-text"
          }`}
        >
          {freshnessText(freshness, crisis.attribution.reviewedAt)}
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-body-strong">
        {STATUS_LABELS[crisis.status]} · {CATEGORY_LABELS[crisis.category]} ·{" "}
        {crisis.regionIds.map((r) => REGION_LABELS[r]).join(", ")} ·{" "}
        {crisis.countries.map((c) => c.name).join(", ")}
      </p>
      <p className="mt-2 max-w-prose text-base text-body">
        {crisis.description}
      </p>
      <p className="mt-3 text-sm font-medium text-body-strong">
        {affectedPeopleText(crisis)}
      </p>
      <dl className="mt-2 space-y-1 text-sm text-body">
        <div>
          <dt className="inline font-semibold text-ink-soft">Sources: </dt>
          <dd className="inline">
            {sourceNames.length > 0
              ? sourceNames.join(", ")
              : "See source registry"}
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-ink-soft">Confidence: </dt>
          <dd className="inline">
            {capitalize(crisis.attribution.confidence)} confidence
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-ink-soft">
            Record updated:{" "}
          </dt>
          <dd className="inline">{formatDate(crisis.updatedAt)}</dd>
        </div>
        {crisis.location ? (
          <div>
            <dt className="inline font-semibold text-ink-soft">Location: </dt>
            <dd className="inline">
              {crisis.location.label} ({crisis.location.precision})
            </dd>
          </div>
        ) : null}
      </dl>
      {hasOpenOpportunity ? (
        <p className="mt-3 inline-block rounded-full bg-verified-bg px-2.5 py-1 text-xs font-semibold text-verified-text">
          Open opportunities available
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          aria-pressed={selected}
          aria-label={
            selected
              ? `Selected on map: ${crisis.name}. Activate to clear selection`
              : `Show on map: ${crisis.name}`
          }
          onClick={() => onToggleSelected(crisis)}
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 font-semibold text-on-primary hover:bg-primary-deep focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {selected ? "Selected" : "Show on map"}
        </button>
        <Link
          to={crisisProfileHref(
            crisis.slug,
            discoveryParams ?? new URLSearchParams()
          )}
          aria-label={`View crisis profile: ${crisis.name}`}
          className="inline-flex min-h-11 items-center rounded-md px-4 py-2 font-semibold text-primary-deep underline decoration-2 underline-offset-4 hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          View crisis profile
        </Link>
      </div>
    </article>
  );
}
