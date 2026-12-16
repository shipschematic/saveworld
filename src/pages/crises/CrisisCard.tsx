import { Link } from "react-router-dom";
import { crisisProfileHref, getAttributionFreshness } from "../../domain/index";
import type { Crisis, FreshnessStatus } from "../../domain/index";
import { StatusBadge } from "../../components/primitives/Primitives";
import type { StatusTone } from "../../components/primitives/status-styles";
import {
  inlineLinkClass,
  primaryButtonClass,
  secondaryButtonClass,
  subsectionTitleClass,
} from "../../components/primitives/typography";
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

function freshnessTone(freshness: FreshnessStatus): StatusTone {
  switch (freshness) {
    case "current":
      return "verified";
    case "aging":
      return "attention";
    case "stale":
      return "stale";
    case "unknown":
      return "neutral";
  }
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

const termClass = "inline font-medium text-muted";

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
  return (
    <article
      data-crisis-id={crisis.id}
      tabIndex={-1}
      className={`flex h-full flex-col rounded-card border bg-surface-raised p-5 transition-colors focus:outline-2 focus:outline-offset-2 focus:outline-focus ${
        selected
          ? "border-primary ring-1 ring-primary"
          : "border-line hover:border-line-strong"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="eyebrow">
          {CATEGORY_LABELS[crisis.category]} · {STATUS_LABELS[crisis.status]}
        </p>
        <StatusBadge
          tone={freshnessTone(freshness)}
          variant="soft"
          size="xs"
          className="max-w-full text-left"
        >
          {freshnessText(freshness, crisis.attribution.reviewedAt)}
        </StatusBadge>
      </div>

      <h3 className={`${subsectionTitleClass} mt-2`}>{crisis.name}</h3>
      <p className="data-num mt-1 text-meta uppercase tracking-wide text-muted">
        {crisis.regionIds.map((r) => REGION_LABELS[r]).join(", ")} ·{" "}
        {crisis.countries.map((c) => c.name).join(", ")}
      </p>

      <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
        {crisis.description}
      </p>
      <p className="mt-3 text-sm font-medium text-ink-soft">
        {affectedPeopleText(crisis)}
      </p>

      <dl className="mt-3 space-y-1 border-t border-line pt-3 text-meta text-body">
        <div>
          <dt className={termClass}>Sources: </dt>
          <dd className="inline">
            {sourceNames.length > 0
              ? sourceNames.join(", ")
              : "See source registry"}
          </dd>
        </div>
        <div>
          <dt className={termClass}>Confidence: </dt>
          <dd className="inline">
            {capitalize(crisis.attribution.confidence)} confidence
          </dd>
        </div>
        <div>
          <dt className={termClass}>Record updated: </dt>
          <dd className="inline">{formatDate(crisis.updatedAt)}</dd>
        </div>
        {crisis.location ? (
          <div>
            <dt className={termClass}>Location: </dt>
            <dd className="inline">
              {crisis.location.label} ({crisis.location.precision})
            </dd>
          </div>
        ) : null}
      </dl>

      {hasOpenOpportunity ? (
        <p className="mt-3">
          <StatusBadge tone="verified" variant="soft" size="xs">
            Open opportunities available
          </StatusBadge>
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <button
          type="button"
          aria-pressed={selected}
          aria-label={
            selected
              ? `Selected on map: ${crisis.name}. Activate to clear selection`
              : `Show on map: ${crisis.name}`
          }
          onClick={() => onToggleSelected(crisis)}
          className={selected ? primaryButtonClass : secondaryButtonClass}
        >
          {selected ? "Selected" : "Show on map"}
        </button>
        <Link
          to={crisisProfileHref(
            crisis.slug,
            discoveryParams ?? new URLSearchParams()
          )}
          aria-label={`View crisis profile: ${crisis.name}`}
          className={`${inlineLinkClass} inline-flex min-h-11 items-center px-1`}
        >
          View crisis profile
        </Link>
      </div>
    </article>
  );
}
