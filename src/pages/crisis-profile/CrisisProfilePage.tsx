import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { assessOpportunityAccess } from "../../components/opportunities/opportunity-access";
import {
  GAP_EVIDENCE_KIND_LABELS,
  gapEvidenceKind,
} from "../../components/opportunity-gap/gap-labels";
import { hasSpecificDestination } from "../../components/external-destination";
import {
  assessOpportunityGap,
  crisisDiscoveryHref,
  getAttributionFreshness,
  getTrustClassification,
  isEligibleDonationDestination,
  isTrustedDonationOrganization,
  resolveReferenceInstant,
  resolveSelectedCrisis,
  sampleDataset,
  selectedCrisisFromSearchParams,
  type Attribution,
  type DomainDataset,
  type MoneyAmount,
  type Organization,
  type ReferenceInstantInput,
  type ReportedQuantity,
  type Source,
} from "../../domain";
import {
  cautionClass,
  dataTextClass,
  eyebrowClass,
  inlineLinkClass,
  metaTextClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  sectionTitleClass,
  subsectionTitleClass,
} from "../../components/primitives/typography";

/**
 * Crisis profile (ticket 05, spec §§4.4D/4.5/4.7/4.9/5).
 *
 * Consumes the ticket-02 domain contract only. Freshness is computed
 * from each record's last-reviewed date at the unified reference
 * instant (injectable via `now` for tests; the dataset capture date
 * is provenance only); trust is displayed on its
 * own axis, separately from documented crisis involvement, and a
 * donation call-to-action is rendered only for appeals that satisfy
 * `isEligibleDonationDestination`. Unknown quantities stay unknown —
 * never zero, never absence of need.
 */

const REGION_LABELS: Record<string, string> = {
  africa: "Africa",
  "asia-pacific": "Asia–Pacific",
  europe: "Europe",
  "middle-east": "Middle East",
  americas: "Americas",
  global: "Global",
};

const PHASE_HEADINGS = [
  ["immediate", "Immediate emergency needs"],
  ["ongoing", "Ongoing needs"],
  ["recovery", "Recovery needs"],
] as const;

function prettify(value: string): string {
  const spaced = value.replaceAll("-", " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function formatQuantity(quantity: ReportedQuantity): string {
  if (quantity.status === "unknown" || quantity.value === null) {
    return "Unknown — not reliably reported. Unknown does not mean zero or no need.";
  }
  const amount = quantity.value.toLocaleString("en-GB");
  return `${quantity.unit ? `${amount} ${quantity.unit}` : amount} (${quantity.status}, confidence: ${quantity.confidence})`;
}

function formatMoney(amount: MoneyAmount | null): string {
  if (amount === null) return "Not recorded";
  if (amount.status === "unknown" || amount.amount === null) {
    return `Unknown (${amount.status}, confidence: ${amount.confidence})`;
  }
  return `${amount.amount.toLocaleString("en-GB")} ${amount.currency} (${amount.status}, confidence: ${amount.confidence})`;
}

function freshnessLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function AttributionLine({
  attribution,
  sourcesById,
  now,
}: {
  attribution: Attribution;
  sourcesById: ReadonlyMap<string, Source>;
  now: Date | string;
}) {
  const sourceNames = attribution.sourceIds
    .map((id) => sourcesById.get(id)?.name ?? id)
    .join(", ");
  const freshness = getAttributionFreshness(attribution, now);
  return (
    <p className="text-xs leading-relaxed text-muted">
      Source: {sourceNames} · Published {formatDate(attribution.publishedAt)} ·
      Retrieved {formatDate(attribution.retrievedAt)} · Last reviewed{" "}
      {formatDate(attribution.reviewedAt)} · Confidence:{" "}
      {attribution.confidence} · Freshness: {freshnessLabel(freshness)}
    </p>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mt-14 scroll-mt-28 border-t border-line pt-8"
    >
      <h2 id={id} tabIndex={-1} className={sectionTitleClass}>
        {title}
      </h2>
      {children}
    </section>
  );
}

// Ticket 26: in-page navigation to the profile's sections, following the
// organization profile's "On this page" precedent. Native anchors keep it
// operable by pointer and keyboard alike; headings carry tabIndex={-1} so
// keyboard focus lands on the section.
const PROFILE_SECTIONS = [
  { id: "summary-heading", label: "Situation summary" },
  { id: "updates-heading", label: "Latest developments" },
  { id: "needs-heading", label: "Humanitarian needs" },
  { id: "organizations-heading", label: "Responding organizations" },
  { id: "appeals-heading", label: "Donation appeals" },
  { id: "opportunities-heading", label: "Opportunities to help" },
  { id: "response-heading", label: "Documented response and impact" },
  { id: "sources-heading", label: "Sources" },
  { id: "limitations-heading", label: "Limitations and unknowns" },
] as const;

const badgeClass =
  "inline-flex items-center rounded-full border border-line bg-surface-sunken px-3 py-1 text-xs font-medium tracking-wide text-ink-soft";
const staleBadgeClass =
  "inline-flex items-center rounded-full border border-attention-border bg-attention-bg px-3 py-1 text-xs font-medium tracking-wide text-attention-text";

export default function CrisisProfilePage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const referenceNow = useMemo(() => resolveReferenceInstant(now), [now]);
  // One reference instant drives freshness and trust/donation
  // eligibility on this profile (injectable via `now` for tests):
  // expired assessments withdraw CTAs in production. The dataset
  // capture date remains provenance only, shown in the sample note.
  const eligibilityDate = referenceNow;

  const sourcesById = useMemo(
    () => new Map(dataset.sources.map((s) => [s.id, s])),
    [dataset]
  );
  const organizationsById = useMemo(
    () => new Map(dataset.organizations.map((o) => [o.id, o])),
    [dataset]
  );
  const evidenceById = useMemo(
    () => new Map(dataset.evidenceRecords.map((e) => [e.id, e])),
    [dataset]
  );

  const crisis = dataset.crises.find(
    (c) => c.slug === slug && c.publicationStatus === "published"
  );

  // Selected-crisis state (tickets 03/04): honour a `crisis` search
  // parameter naming this crisis; the slug in the URL
  // stays the canonical, shareable identifier.
  const selectedFromUrl = resolveSelectedCrisis(
    selectedCrisisFromSearchParams(searchParams),
    dataset.crises
  );
  const selected = selectedFromUrl?.slug === slug ? selectedFromUrl : null;

  if (!crisis) {
    return (
      <div className="pb-16">
        <p className={eyebrowClass}>Crises</p>
        <h1 className={`${pageTitleClass} mt-3`}>Crisis not found</h1>
        <p className="mt-4 max-w-prose text-base text-body">
          No published crisis profile matches “{slug ?? ""}”. It may not exist,
          may not be published yet, or the link may be incorrect. Missing data
          must not be read as absence of need.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={crisisDiscoveryHref("/crises", searchParams)}
            className={primaryButtonClass}
          >
            Browse crises
          </Link>
          <Link to="/" className={secondaryButtonClass}>
            Return to home
          </Link>
        </div>
      </div>
    );
  }

  const freshness = getAttributionFreshness(crisis.attribution, referenceNow);
  const isStale = freshness === "stale";

  const crisisNeeds = dataset.needs.filter((n) => n.crisisId === crisis.id);
  const relationships = dataset.organizationCrisisRelationships.filter(
    (r) =>
      r.crisisId === crisis.id &&
      r.status === "active" &&
      organizationsById.get(r.organizationId)?.publicationStatus === "published"
  );
  const appeals = dataset.donationAppeals.filter(
    (a) => a.crisisId === crisis.id
  );
  const opportunities = dataset.opportunities.filter(
    (o) => o.crisisId === crisis.id && o.status === "open"
  );
  const updates = dataset.crisisUpdates
    .filter(
      (u) => u.crisisId === crisis.id && u.publicationStatus === "published"
    )
    .sort((a, b) => Date.parse(b.developmentAt) - Date.parse(a.developmentAt));
  // Ticket 26: the recorded significant-development date wins; otherwise
  // the latest dated published development stands in for it, labelled as
  // such. Neither existing means an explicit unknown below, never silence.
  const lastSignificantDevelopment = crisis.lastSignificantDevelopmentAt
    ? { at: crisis.lastSignificantDevelopmentAt, fromUpdate: false }
    : updates[0]
      ? { at: updates[0].developmentAt, fromUpdate: true }
      : null;
  const impacts = dataset.impactRecords.filter((i) => i.crisisId === crisis.id);

  const sourceIds = new Set<string>();
  const collect = (attribution: Attribution) =>
    attribution.sourceIds.forEach((id) => sourceIds.add(id));
  collect(crisis.attribution);
  crisis.keyStatistics.forEach((s) => collect(s.attribution));
  crisisNeeds.forEach((n) => collect(n.attribution));
  relationships.forEach((r) => collect(r.attribution));
  appeals.forEach((a) => collect(a.attribution));
  opportunities.forEach((o) => collect(o.attribution));
  updates.forEach((u) => collect(u.attribution));
  impacts.forEach((i) => collect(i.attribution));
  const crisisSources = [...sourceIds]
    .map((id) => sourcesById.get(id))
    .filter((s): s is Source => s !== undefined);

  // Ticket 26: this crisis's own unknowns and absent records, collected
  // where a reader can find them. Documented records are never listed.
  const limitations: string[] = [];
  if (dataset.kind === "sample") {
    limitations.push(
      "Sample labelling: this profile uses sample data — not live crisis information."
    );
  }
  if (isStale) {
    limitations.push(
      `Freshness: stale — last reviewed ${formatDate(crisis.attribution.reviewedAt)}; verify current status at the named sources.`
    );
  }
  if (
    crisis.affectedPeople.status === "unknown" ||
    crisis.affectedPeople.value === null
  ) {
    limitations.push(
      "Affected people: unknown — not reliably reported. Unknown does not mean zero or no need."
    );
  }
  if (!lastSignificantDevelopment) {
    limitations.push(
      "Last significant development: unknown — no dated development is documented for this crisis in this dataset."
    );
  }
  if (crisis.keyStatistics.length === 0) {
    limitations.push(
      "Key statistics: none published for this crisis in this dataset. Absence of a statistic is unknown, not evidence of no need."
    );
  }
  if (updates.length === 0) {
    limitations.push("Developments: none documented in this dataset.");
  }
  if (crisisNeeds.length === 0) {
    limitations.push(
      "Humanitarian needs: none documented in this dataset. This does not mean there is no need."
    );
  }
  if (relationships.length === 0) {
    limitations.push(
      "Responding organizations: none documented in this dataset. This does not mean no organization is responding."
    );
  }
  if (appeals.length === 0) {
    limitations.push("Donation appeals: none documented in this dataset.");
  }
  if (opportunities.length === 0) {
    limitations.push("Opportunities: none documented in this dataset.");
  }
  if (impacts.length === 0) {
    limitations.push(
      "Documented response and impact: none documented in this dataset. Absence of a record is unknown, not evidence that nothing has been accomplished."
    );
  }
  if (crisisSources.length === 0) {
    limitations.push("Sources: none recorded for this crisis in this dataset.");
  }

  function trustLine(organization: Organization): string {
    const classification = getTrustClassification(
      organization,
      dataset.trustAssessments
    );
    if (classification === null) {
      return "Trust: not assessed — not presented as a trusted donation destination";
    }
    if (
      !isTrustedDonationOrganization(
        organization,
        dataset.trustAssessments,
        eligibilityDate
      )
    ) {
      return `Trust: ${classification} — not a trusted donation destination`;
    }
    return `Trust: ${classification}`;
  }

  return (
    <article className="pb-16">
      <nav aria-label="Breadcrumb" className={metaTextClass}>
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              to={crisisDiscoveryHref("/crises", searchParams, {
                crisisId: crisis.slug,
              })}
              className="transition-colors hover:text-ink"
            >
              Crises
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {crisis.name}
          </li>
        </ol>
      </nav>

      <header className="mt-6">
        <p className={eyebrowClass}>
          Crisis profile
          <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
          {prettify(crisis.category)}
        </p>
        <h1 className={`${pageTitleClass} mt-3 text-balance`}>{crisis.name}</h1>

        <ul
          className="mt-5 flex flex-wrap gap-2"
          aria-label="Crisis classification"
        >
          <li className={badgeClass}>Status: {prettify(crisis.status)}</li>
          <li className={badgeClass}>Category: {prettify(crisis.category)}</li>
          <li className={badgeClass}>
            Severity: {prettify(crisis.severity.level)} (confidence:{" "}
            {crisis.severity.confidence})
          </li>
          {crisis.regionIds.map((region) => (
            <li key={region} className={badgeClass}>
              Region: {REGION_LABELS[region] ?? prettify(region)}
            </li>
          ))}
          {crisis.countries.map((country) => (
            <li key={country.code} className={badgeClass}>
              {country.name} ({country.code})
            </li>
          ))}
          <li className={isStale ? staleBadgeClass : badgeClass}>
            Freshness: {freshnessLabel(freshness)}
          </li>
        </ul>

        {isStale ? (
          <p
            role="note"
            className="mt-4 max-w-prose text-sm font-medium text-attention-text"
          >
            This profile is stale: the information was last reviewed{" "}
            {formatDate(crisis.attribution.reviewedAt)} and may be outdated.
            Verify current status at the named sources before acting.
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={crisisDiscoveryHref("/crises", searchParams, {
              crisisId: crisis.slug,
            })}
            className={secondaryButtonClass}
          >
            View on the operational map
          </Link>
          <Link
            to={crisisDiscoveryHref("/explore", searchParams, {
              crisisId: crisis.slug,
            })}
            className={secondaryButtonClass}
          >
            Explore on the globe
          </Link>
        </div>

        {dataset.kind === "sample" ? (
          <p role="note" className={`${cautionClass} mt-6`}>
            {dataset.label} This is sample data captured{" "}
            {formatDate(dataset.capturedAt)} — not live crisis information. The
            capture date is provenance only, not the freshness reference;
            freshness is assessed at the current reference instant. Verify
            current status at each named source.
          </p>
        ) : null}

        {selected && selected.id === crisis.id ? (
          <p className="mt-4 rounded-card border border-primary/20 bg-primary-soft px-4 py-3 text-sm text-primary-deep">
            Selected crisis: {crisis.name}
            {selectedFromUrl?.id === crisis.id
              ? " (arrived via a shared selected-crisis link)"
              : ""}
            . This profile is reachable by direct link and refresh without the
            globe.
          </p>
        ) : null}

        <dl className="mt-8 divide-y divide-line border-y border-line">
          <div className="grid gap-1 py-4 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
            <dt className={`${eyebrowClass} pt-0.5 text-muted`}>
              Last reviewed
            </dt>
            <dd className={dataTextClass}>
              {formatDate(crisis.attribution.reviewedAt)}
            </dd>
          </div>
          <div className="grid gap-1 py-4 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
            <dt className={`${eyebrowClass} pt-0.5 text-muted`}>
              Severity basis
            </dt>
            <dd className="text-sm leading-relaxed text-body-strong">
              {crisis.severity.basis}
            </dd>
          </div>
        </dl>
        <div className="mt-4">
          <AttributionLine
            attribution={crisis.attribution}
            sourcesById={sourcesById}
            now={referenceNow}
          />
        </div>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-16">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="On this page">
            <p className={`${eyebrowClass} text-muted`}>On this page</p>
            <ol className="mt-4 border-l border-line">
              {PROFILE_SECTIONS.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="-ml-px flex min-h-11 items-center gap-3 border-l border-transparent pl-4 text-sm text-muted transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span className="data-num text-xs text-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {section.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 max-w-[68ch]">
          <Section id="summary-heading" title="Situation summary">
            <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-body-strong">
              {crisis.description}
            </p>
            <dl className="mt-6 divide-y divide-line border-y border-line">
              <div className="grid gap-1 py-4 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
                <dt className={`${eyebrowClass} pt-0.5 text-muted`}>
                  Affected areas
                </dt>
                <dd className="text-sm leading-relaxed text-body-strong">
                  {crisis.location
                    ? `${crisis.location.label} (${crisis.location.precision} location)`
                    : crisis.countries.map((c) => c.name).join(", ")}
                  {crisis.startedAt
                    ? ` · Crisis began ${formatDate(crisis.startedAt)}`
                    : ""}
                </dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
                <dt className={`${eyebrowClass} pt-0.5 text-muted`}>
                  Affected people
                </dt>
                <dd className="text-sm leading-relaxed text-body-strong">
                  {formatQuantity(crisis.affectedPeople)}
                </dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
                <dt className={`${eyebrowClass} pt-0.5 text-muted`}>
                  Last significant development
                </dt>
                <dd className="text-sm leading-relaxed text-body-strong">
                  {lastSignificantDevelopment
                    ? lastSignificantDevelopment.fromUpdate
                      ? `${formatDate(lastSignificantDevelopment.at)} (latest dated development documented in “Latest developments” below)`
                      : formatDate(lastSignificantDevelopment.at)
                    : "Unknown — no dated development is documented for this crisis in this dataset. Unknown does not mean nothing has happened."}
                </dd>
              </div>
            </dl>
            {crisis.keyStatistics.length > 0 ? (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {crisis.keyStatistics.map((stat) => (
                  <li key={stat.label} className="py-5">
                    <p className="text-sm font-medium text-ink">{stat.label}</p>
                    <p className="data-num mt-1 text-sm text-ink">
                      {formatQuantity(stat.quantity)}
                    </p>
                    <AttributionLine
                      attribution={stat.attribution}
                      sourcesById={sourcesById}
                      now={referenceNow}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
                No key statistics are published for this crisis in this dataset.
                Absence of a statistic is unknown, not evidence of no need.
              </p>
            )}
          </Section>

          <Section id="updates-heading" title="Latest developments">
            {updates.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No developments are documented for this crisis in this dataset.
                Absence of a dated development is unknown, not evidence that
                nothing has happened.
              </p>
            ) : (
              <ol className="mt-5 divide-y divide-line border-y border-line">
                {updates.map((update) => (
                  <li key={update.id} className="py-5">
                    <h3 className={subsectionTitleClass}>{update.headline}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-body">
                      {update.description}
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      Development date: {formatDate(update.developmentAt)} ·
                      Verification: {prettify(update.verificationStatus)}
                    </p>
                    <AttributionLine
                      attribution={update.attribution}
                      sourcesById={sourcesById}
                      now={referenceNow}
                    />
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <Section id="needs-heading" title="Humanitarian needs">
            {crisisNeeds.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No humanitarian needs are documented for this crisis in this
                dataset. This does not mean there is no need.
              </p>
            ) : (
              PHASE_HEADINGS.map(([phase, heading]) => {
                const inPhase = crisisNeeds.filter(
                  (n) => n.responsePhase === phase
                );
                if (inPhase.length === 0) return null;
                return (
                  <div key={phase} className="mt-6">
                    <h3 className={subsectionTitleClass}>{heading}</h3>
                    <ul className="mt-3 divide-y divide-line border-y border-line">
                      {inPhase.map((need) => {
                        const gap = assessOpportunityGap(need);
                        return (
                          <li key={need.id} className="py-5">
                            <p className="text-sm font-medium text-ink">
                              {prettify(need.category)} — {need.description}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                              Category: {prettify(need.category)} · Phase:{" "}
                              {prettify(need.responsePhase)} · Urgency:{" "}
                              {prettify(need.urgencyLevel)} · Scope:{" "}
                              {need.geographicScope}
                            </p>
                            <dl className="mt-3 divide-y divide-line border-y border-line">
                              <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                                <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                                  Quantity:
                                </dt>
                                <dd className="text-sm text-body-strong">
                                  {formatQuantity(need.reportedQuantity)}
                                </dd>
                              </div>
                              <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                                <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                                  Unmet requirement:
                                </dt>
                                <dd className="text-sm text-body-strong">
                                  {formatQuantity(
                                    need.reportedUnmetRequirement
                                  )}
                                </dd>
                              </div>
                              <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                                <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                                  Documented response:
                                </dt>
                                <dd className="text-sm text-body-strong">
                                  {prettify(
                                    need.documentedResponse.coverageStatus
                                  )}{" "}
                                  — {need.documentedResponse.description}{" "}
                                  (confidence:{" "}
                                  {need.documentedResponse.confidence})
                                </dd>
                              </div>
                            </dl>
                            <p className="mt-2 text-sm leading-relaxed text-body">
                              {GAP_EVIDENCE_KIND_LABELS[gapEvidenceKind(gap)]}.{" "}
                              {gap.status === "insufficient-evidence"
                                ? "Opportunity gap: cannot be confidently assessed from the available evidence (insufficient evidence)."
                                : gap.status === "under-addressed"
                                  ? "Opportunity gap: documented as under-addressed on the evidence shown."
                                  : "Opportunity gap: evidence is sufficient; no under-addressed gap is documented on the evidence shown."}
                            </p>
                            <AttributionLine
                              attribution={need.attribution}
                              sourcesById={sourcesById}
                              now={referenceNow}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })
            )}
          </Section>

          <Section id="organizations-heading" title="Responding organizations">
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
              Listed only from documented Organization–Crisis relationships with
              supporting evidence. Trust is shown separately from involvement in
              this crisis.
            </p>
            {relationships.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                None documented in this dataset: no responding organizations are
                documented for this crisis in this dataset. This does not mean
                no organization is responding.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {relationships.map((relationship) => {
                  const organization = organizationsById.get(
                    relationship.organizationId
                  );
                  if (!organization) return null;
                  const classification = getTrustClassification(
                    organization,
                    dataset.trustAssessments
                  );
                  return (
                    <li key={relationship.id} className="py-5">
                      <h3 className={subsectionTitleClass}>
                        <Link
                          to={`/organizations/${organization.slug}`}
                          className={inlineLinkClass}
                        >
                          {organization.name}
                        </Link>
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-body">
                        {organization.description}
                      </p>
                      <dl className="mt-3 divide-y divide-line border-y border-line">
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Role:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {prettify(relationship.role)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Area:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {relationship.geographicArea}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Focus:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {relationship.focusAreas.map(prettify).join(", ") ||
                              "Not specified"}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Last confirmed:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {formatDate(relationship.lastConfirmedAt)}
                          </dd>
                        </div>
                      </dl>
                      <p className="text-sm font-medium text-ink">
                        {trustLine(organization)}
                      </p>
                      {classification !== null &&
                      !isTrustedDonationOrganization(
                        organization,
                        dataset.trustAssessments,
                        eligibilityDate
                      ) ? (
                        <p className="text-xs leading-relaxed text-muted">
                          This organization is not presented as a trusted
                          donation destination.
                        </p>
                      ) : null}
                      {relationship.evidenceIds.length > 0 ? (
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted">
                          {relationship.evidenceIds.map((evidenceId) => {
                            const evidence = evidenceById.get(evidenceId);
                            return evidence ? (
                              <li key={evidenceId}>
                                Supporting evidence: {evidence.claim} (source:{" "}
                                {sourcesById.get(evidence.sourceId)?.name ??
                                  evidence.sourceId}
                                , confidence: {evidence.confidence})
                              </li>
                            ) : null;
                          })}
                        </ul>
                      ) : null}
                      <AttributionLine
                        attribution={relationship.attribution}
                        sourcesById={sourcesById}
                        now={referenceNow}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section id="appeals-heading" title="Donation appeals">
            <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
              SAVE THE WORLD never collects donations. Eligible appeals link to
              the organization’s official destination, where any contribution is
              processed by the organization.
            </p>
            {appeals.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No donation appeals are documented for this crisis in this
                dataset.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {appeals.map((appeal) => {
                  const organization = organizationsById.get(
                    appeal.organizationId
                  );
                  const eligible =
                    organization !== undefined &&
                    isEligibleDonationDestination(
                      organization,
                      dataset.trustAssessments,
                      appeal,
                      eligibilityDate
                    ) &&
                    hasSpecificDestination(
                      appeal.officialDestinationUrl,
                      organization.officialWebsiteUrl
                    );
                  const reasons: string[] = [];
                  if (appeal.status !== "active")
                    reasons.push(`appeal status is ${appeal.status}`);
                  if (
                    organization !== undefined &&
                    !hasSpecificDestination(
                      appeal.officialDestinationUrl,
                      organization.officialWebsiteUrl
                    )
                  )
                    reasons.push(
                      "recorded destination is the organization's generic homepage, not a specific verified donation destination"
                    );
                  if (appeal.destinationVerificationStatus !== "verified")
                    reasons.push("destination is not verified");
                  if (appeal.destinationLastCheckedAt === null)
                    reasons.push("destination has no last-checked date");
                  if (organization === undefined)
                    reasons.push("organization is not recorded");
                  else if (
                    !isTrustedDonationOrganization(
                      organization,
                      dataset.trustAssessments,
                      eligibilityDate
                    )
                  )
                    reasons.push(
                      `organization trust is ${getTrustClassification(organization, dataset.trustAssessments) ?? "not assessed"}`
                    );
                  return (
                    <li key={appeal.id} className="py-5">
                      <h3 className={subsectionTitleClass}>{appeal.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-body">
                        {appeal.description}
                      </p>
                      <p className="text-sm leading-relaxed text-body">
                        Organization:{" "}
                        {organization?.name ?? appeal.organizationId} · Purpose:{" "}
                        {appeal.purpose}
                      </p>
                      <dl className="mt-4 divide-y divide-line border-y border-line">
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Funds requested:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {formatMoney(appeal.funding.requested)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Funds pledged:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {formatMoney(appeal.funding.pledged)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Funds received:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {formatMoney(appeal.funding.received)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Assistance delivered:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {appeal.funding.assistanceDelivered ? (
                              <>
                                {appeal.funding.assistanceDelivered.description}{" "}
                                —{" "}
                                {formatQuantity(
                                  appeal.funding.assistanceDelivered.quantity
                                )}
                              </>
                            ) : (
                              "Unknown — not recorded"
                            )}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Destination last checked:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {appeal.destinationLastCheckedAt
                              ? formatDate(appeal.destinationLastCheckedAt)
                              : "Never checked in this dataset"}
                          </dd>
                        </div>
                      </dl>
                      {eligible ? (
                        <p className="mt-3">
                          <a
                            href={appeal.officialDestinationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={primaryButtonClass}
                          >
                            Donate through {organization?.name} (external)
                          </a>
                          <span className="mt-2 block text-xs text-muted">
                            External official destination, last checked{" "}
                            {appeal.destinationLastCheckedAt
                              ? formatDate(appeal.destinationLastCheckedAt)
                              : "unknown"}
                            . Payment is processed by the organization, not by
                            SAVE THE WORLD.
                          </span>
                        </p>
                      ) : (
                        <div className="mt-3 rounded-card border border-line-strong bg-surface-sunken px-4 py-3">
                          <p className="text-sm font-medium text-ink">
                            Not presented as a trusted donation destination
                            {organization
                              ? ` — organization trust: ${getTrustClassification(organization, dataset.trustAssessments) ?? "not assessed"}`
                              : ""}
                            .
                          </p>
                          <p className="text-xs leading-relaxed text-muted">
                            Reasons: {reasons.join("; ") || "not eligible"}. No
                            donation link is shown for this appeal.
                          </p>
                        </div>
                      )}
                      <AttributionLine
                        attribution={appeal.attribution}
                        sourcesById={sourcesById}
                        now={referenceNow}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section id="opportunities-heading" title="Opportunities to help">
            {opportunities.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No open opportunities are documented for this crisis in this
                dataset.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {opportunities.map((opportunity) => {
                  const organization = organizationsById.get(
                    opportunity.organizationId
                  );
                  const access = assessOpportunityAccess({
                    opportunity,
                    organization,
                    assessments: dataset.trustAssessments,
                    now: eligibilityDate,
                  });
                  return (
                    <li key={opportunity.id} className="py-5">
                      <h3 className={subsectionTitleClass}>
                        {opportunity.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-body">
                        {opportunity.description}
                      </p>
                      <dl className="mt-3 divide-y divide-line border-y border-line">
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Organization:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {organization?.name ?? opportunity.organizationId}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Type:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {prettify(opportunity.opportunityType)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Mode:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {prettify(opportunity.participationMode)}
                            {opportunity.locationLabel
                              ? ` · ${opportunity.locationLabel}`
                              : ""}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Skills:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {opportunity.skills.join(", ") || "Not specified"}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Eligibility:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {opportunity.eligibility}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Last checked:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {opportunity.lastCheckedAt
                              ? formatDate(opportunity.lastCheckedAt)
                              : "Unknown"}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-3">
                        <Link
                          to={`/opportunities/${opportunity.slug}`}
                          className={secondaryButtonClass}
                        >
                          View opportunity details for {opportunity.title}{" "}
                          through{" "}
                          {organization?.name ?? opportunity.organizationId}
                        </Link>
                        <span className="mt-2 block text-xs text-muted">
                          The opportunity detail page shows eligibility, time
                          commitment and safety requirements before any external
                          application step.
                        </span>
                      </p>
                      {access.reasons.length > 0 ? (
                        <p className="mt-3 text-sm leading-relaxed text-attention-text">
                          Applications are not currently open through this
                          listing: {access.reasons.join(" ")}
                        </p>
                      ) : null}
                      <AttributionLine
                        attribution={opportunity.attribution}
                        sourcesById={sourcesById}
                        now={referenceNow}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section id="response-heading" title="Documented response and impact">
            {impacts.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No accomplished response is documented for this crisis in this
                dataset. Absence of a record is unknown, not evidence that
                nothing has been accomplished.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {impacts.map((impact) => {
                  const organization = organizationsById.get(
                    impact.organizationId
                  );
                  return (
                    <li key={impact.id} className="py-5">
                      <h3 className={subsectionTitleClass}>
                        {impact.programmeName}
                      </h3>
                      <dl className="mt-3 divide-y divide-line border-y border-line">
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Organization:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {organization?.name ?? impact.organizationId}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Category:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {prettify(impact.category)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Verification:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {prettify(impact.verificationStatus)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Reported result:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {formatQuantity(impact.result)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Reporting period:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {formatDate(impact.reportingPeriod.startsAt)} –{" "}
                            {formatDate(impact.reportingPeriod.endsAt)}
                          </dd>
                        </div>
                        <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-6">
                          <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                            Remaining challenges:
                          </dt>
                          <dd className="text-sm text-body-strong">
                            {impact.remainingChallenges}
                          </dd>
                        </div>
                      </dl>
                      <AttributionLine
                        attribution={impact.attribution}
                        sourcesById={sourcesById}
                        now={referenceNow}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section id="sources-heading" title="Sources">
            {crisisSources.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No sources are recorded for this crisis in this dataset.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {crisisSources.map((source) => (
                  <li key={source.id} className="py-5">
                    <h3 className={subsectionTitleClass}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={inlineLinkClass}
                      >
                        {source.name} (external)
                      </a>
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-body">
                      {source.description}
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      Publisher: {source.publisher} · Type:{" "}
                      {prettify(source.sourceType)} · Scope:{" "}
                      {source.applicableGeographicScope} · Reliability:{" "}
                      {source.reliabilityClassification}
                      {source.isOfficialSource ? " · Official source" : ""}
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      Published {formatDate(source.attribution.publishedAt)} ·
                      Retrieved {formatDate(source.attribution.retrievedAt)} ·
                      Last reviewed {formatDate(source.attribution.reviewedAt)}{" "}
                      · Confidence: {source.attribution.confidence}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="limitations-heading" title="Limitations and unknowns">
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
              Only records documented for this crisis in this dataset are shown
              above. Absence of a record means none documented in this dataset —
              it is not evidence of no need, no response, or no development.
              Unknown figures stay unknown; they are never shown as zero.
            </p>
            {limitations.length === 0 ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                No further limitations are recorded for this crisis in this
                dataset.
              </p>
            ) : (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-body">
                {limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </article>
  );
}
