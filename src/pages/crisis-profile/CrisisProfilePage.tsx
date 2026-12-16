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
    <p className="text-sm text-slate-600">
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
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} tabIndex={-1} className="text-2xl font-bold text-slate-900">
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
  "inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800";
const staleBadgeClass =
  "inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900";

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
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Crisis not found
        </h1>
        <p className="mt-4 max-w-prose text-lg text-slate-700">
          No published crisis profile matches “{slug ?? ""}”. It may not exist,
          may not be published yet, or the link may be incorrect. Missing data
          must not be read as absence of need.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={crisisDiscoveryHref("/crises", searchParams)}
            className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Browse crises
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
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
    <article>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-base text-slate-700">
          <li>
            <Link
              to={crisisDiscoveryHref("/crises", searchParams, {
                crisisId: crisis.slug,
              })}
              className="font-semibold text-teal-900 underline-offset-4 hover:underline"
            >
              Crises
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-slate-950">
            {crisis.name}
          </li>
        </ol>
      </nav>

      <p className="mt-4 flex flex-wrap gap-3">
        <Link
          to={crisisDiscoveryHref("/crises", searchParams, {
            crisisId: crisis.slug,
          })}
          className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-4 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
        >
          View on the operational map
        </Link>
        <Link
          to={crisisDiscoveryHref("/explore", searchParams, {
            crisisId: crisis.slug,
          })}
          className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-4 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
        >
          Explore on the globe
        </Link>
      </p>

      {dataset.kind === "sample" ? (
        <p
          role="note"
          className="mt-6 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-base text-amber-950"
        >
          {dataset.label} This is sample data captured{" "}
          {formatDate(dataset.capturedAt)} — not live crisis information. The
          capture date is provenance only, not the freshness reference;
          freshness is assessed at the current reference instant. Verify current
          status at each named source.
        </p>
      ) : null}

      {selected && selected.id === crisis.id ? (
        <p className="mt-4 text-base text-teal-900">
          Selected crisis: {crisis.name}
          {selectedFromUrl?.id === crisis.id
            ? " (arrived via a shared selected-crisis link)"
            : ""}
          . This profile is reachable by direct link and refresh without the
          globe.
        </p>
      ) : null}

      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-950">
        {crisis.name}
      </h1>

      <ul
        className="mt-4 flex flex-wrap gap-2"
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
        <p className="mt-4 max-w-prose text-base font-semibold text-amber-900">
          This profile is stale: the information was last reviewed{" "}
          {formatDate(crisis.attribution.reviewedAt)} and may be outdated.
          Verify current status at the named sources before acting.
        </p>
      ) : null}

      <div className="mt-4 rounded-md bg-slate-50 px-4 py-3">
        <p className="text-base text-slate-800">
          Last reviewed: {formatDate(crisis.attribution.reviewedAt)}
        </p>
        <AttributionLine
          attribution={crisis.attribution}
          sourcesById={sourcesById}
          now={referenceNow}
        />
        <p className="mt-1 text-sm text-slate-600">
          Severity basis: {crisis.severity.basis}
        </p>
      </div>

      <nav
        aria-label="On this page"
        className="mt-8 max-w-prose rounded-md border border-slate-300 px-4 py-3"
      >
        <p className="font-semibold text-slate-900">On this page</p>
        <ul className="mt-2 space-y-1">
          {PROFILE_SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="inline-flex min-h-11 items-center font-semibold text-teal-900 underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-900 focus-visible:outline-offset-2"
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="summary-heading" title="Situation summary">
        <p className="mt-3 max-w-prose text-lg text-slate-800">
          {crisis.description}
        </p>
        <dl className="mt-4 space-y-2 text-base text-slate-800">
          <div>
            <dt className="font-semibold">Affected areas</dt>
            <dd>
              {crisis.location
                ? `${crisis.location.label} (${crisis.location.precision} location)`
                : crisis.countries.map((c) => c.name).join(", ")}
              {crisis.startedAt
                ? ` · Crisis began ${formatDate(crisis.startedAt)}`
                : ""}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Affected people</dt>
            <dd>
              <p>{formatQuantity(crisis.affectedPeople)}</p>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Last significant development</dt>
            <dd>
              {lastSignificantDevelopment
                ? lastSignificantDevelopment.fromUpdate
                  ? `${formatDate(lastSignificantDevelopment.at)} (latest dated development documented in “Latest developments” below)`
                  : formatDate(lastSignificantDevelopment.at)
                : "Unknown — no dated development is documented for this crisis in this dataset. Unknown does not mean nothing has happened."}
            </dd>
          </div>
        </dl>
        {crisis.keyStatistics.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {crisis.keyStatistics.map((stat) => (
              <li
                key={stat.label}
                className="rounded-md border border-slate-200 px-4 py-3"
              >
                <p className="font-semibold text-slate-900">{stat.label}</p>
                <p className="text-slate-800">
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
          <p className="mt-4 text-base text-slate-700">
            No key statistics are published for this crisis in this dataset.
            Absence of a statistic is unknown, not evidence of no need.
          </p>
        )}
      </Section>

      <Section id="updates-heading" title="Latest developments">
        {updates.length === 0 ? (
          <p className="mt-3 text-base text-slate-700">
            No developments are documented for this crisis in this dataset.
            Absence of a dated development is unknown, not evidence that nothing
            has happened.
          </p>
        ) : (
          <ol className="mt-4 space-y-4">
            {updates.map((update) => (
              <li
                key={update.id}
                className="rounded-md border border-slate-200 px-4 py-3"
              >
                <h3 className="text-lg font-bold text-slate-900">
                  {update.headline}
                </h3>
                <p className="mt-1 text-slate-800">{update.description}</p>
                <p className="text-sm text-slate-700">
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
          <p className="mt-3 text-base text-slate-700">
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
                <h3 className="text-xl font-bold text-slate-900">{heading}</h3>
                <ul className="mt-3 space-y-4">
                  {inPhase.map((need) => {
                    const gap = assessOpportunityGap(need);
                    return (
                      <li
                        key={need.id}
                        className="rounded-md border border-slate-200 px-4 py-3"
                      >
                        <p className="font-semibold text-slate-900">
                          {prettify(need.category)} — {need.description}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          Category: {prettify(need.category)} · Phase:{" "}
                          {prettify(need.responsePhase)} · Urgency:{" "}
                          {prettify(need.urgencyLevel)} · Scope:{" "}
                          {need.geographicScope}
                        </p>
                        <p className="mt-1 text-slate-800">
                          Quantity: {formatQuantity(need.reportedQuantity)}
                        </p>
                        <p className="text-slate-800">
                          Unmet requirement:{" "}
                          {formatQuantity(need.reportedUnmetRequirement)}
                        </p>
                        <p className="text-slate-800">
                          Documented response:{" "}
                          {prettify(need.documentedResponse.coverageStatus)} —{" "}
                          {need.documentedResponse.description} (confidence:{" "}
                          {need.documentedResponse.confidence})
                        </p>
                        <p className="text-slate-800">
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
        <p className="mt-2 max-w-prose text-base text-slate-700">
          Listed only from documented Organization–Crisis relationships with
          supporting evidence. Trust is shown separately from involvement in
          this crisis.
        </p>
        {relationships.length === 0 ? (
          <p className="mt-3 text-base text-slate-700">
            None documented in this dataset: no responding organizations are
            documented for this crisis in this dataset. This does not mean no
            organization is responding.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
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
                <li
                  key={relationship.id}
                  className="rounded-md border border-slate-200 px-4 py-3"
                >
                  <h3 className="text-lg font-bold text-slate-900">
                    <Link
                      to={`/organizations/${organization.slug}`}
                      className="text-teal-900 underline-offset-4 hover:underline"
                    >
                      {organization.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-slate-800">
                    {organization.description}
                  </p>
                  <p className="mt-1 text-slate-800">
                    Role: {prettify(relationship.role)} · Area:{" "}
                    {relationship.geographicArea} · Focus:{" "}
                    {relationship.focusAreas.map(prettify).join(", ") ||
                      "Not specified"}
                  </p>
                  <p className="text-slate-800">
                    Last confirmed: {formatDate(relationship.lastConfirmedAt)}
                  </p>
                  <p className="font-semibold text-slate-900">
                    {trustLine(organization)}
                  </p>
                  {classification !== null &&
                  !isTrustedDonationOrganization(
                    organization,
                    dataset.trustAssessments,
                    eligibilityDate
                  ) ? (
                    <p className="text-sm text-slate-700">
                      This organization is not presented as a trusted donation
                      destination.
                    </p>
                  ) : null}
                  {relationship.evidenceIds.length > 0 ? (
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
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
        <p className="mt-2 max-w-prose text-base text-slate-700">
          SAVE THE WORLD never collects donations. Eligible appeals link to the
          organization’s official destination, where any contribution is
          processed by the organization.
        </p>
        {appeals.length === 0 ? (
          <p className="mt-3 text-base text-slate-700">
            No donation appeals are documented for this crisis in this dataset.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {appeals.map((appeal) => {
              const organization = organizationsById.get(appeal.organizationId);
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
                <li
                  key={appeal.id}
                  className="rounded-md border border-slate-200 px-4 py-3"
                >
                  <h3 className="text-lg font-bold text-slate-900">
                    {appeal.title}
                  </h3>
                  <p className="mt-1 text-slate-800">{appeal.description}</p>
                  <p className="text-slate-800">
                    Organization: {organization?.name ?? appeal.organizationId}{" "}
                    · Purpose: {appeal.purpose}
                  </p>
                  <p className="text-slate-800">
                    Funds requested: {formatMoney(appeal.funding.requested)}
                  </p>
                  <p className="text-slate-800">
                    Funds pledged: {formatMoney(appeal.funding.pledged)}
                  </p>
                  <p className="text-slate-800">
                    Funds received: {formatMoney(appeal.funding.received)}
                  </p>
                  {appeal.funding.assistanceDelivered ? (
                    <p className="text-slate-800">
                      Assistance delivered:{" "}
                      {appeal.funding.assistanceDelivered.description} —{" "}
                      {formatQuantity(
                        appeal.funding.assistanceDelivered.quantity
                      )}
                    </p>
                  ) : (
                    <p className="text-slate-800">
                      Assistance delivered: Unknown — not recorded
                    </p>
                  )}
                  <p className="text-slate-800">
                    Destination last checked:{" "}
                    {appeal.destinationLastCheckedAt
                      ? formatDate(appeal.destinationLastCheckedAt)
                      : "Never checked in this dataset"}
                  </p>
                  {eligible ? (
                    <p className="mt-3">
                      <a
                        href={appeal.officialDestinationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                      >
                        Donate through {organization?.name} (external)
                      </a>
                      <span className="mt-2 block text-sm text-slate-600">
                        External official destination, last checked{" "}
                        {appeal.destinationLastCheckedAt
                          ? formatDate(appeal.destinationLastCheckedAt)
                          : "unknown"}
                        . Payment is processed by the organization, not by SAVE
                        THE WORLD.
                      </span>
                    </p>
                  ) : (
                    <div className="mt-3 rounded-md bg-slate-50 px-3 py-2">
                      <p className="font-semibold text-slate-900">
                        Not presented as a trusted donation destination
                        {organization
                          ? ` — organization trust: ${getTrustClassification(organization, dataset.trustAssessments) ?? "not assessed"}`
                          : ""}
                        .
                      </p>
                      <p className="text-sm text-slate-700">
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
          <p className="mt-3 text-base text-slate-700">
            No open opportunities are documented for this crisis in this
            dataset.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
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
                <li
                  key={opportunity.id}
                  className="rounded-md border border-slate-200 px-4 py-3"
                >
                  <h3 className="text-lg font-bold text-slate-900">
                    {opportunity.title}
                  </h3>
                  <p className="mt-1 text-slate-800">
                    {opportunity.description}
                  </p>
                  <p className="text-slate-800">
                    Organization:{" "}
                    {organization?.name ?? opportunity.organizationId} · Type:{" "}
                    {prettify(opportunity.opportunityType)} · Mode:{" "}
                    {prettify(opportunity.participationMode)}
                    {opportunity.locationLabel
                      ? ` · ${opportunity.locationLabel}`
                      : ""}
                  </p>
                  <p className="text-slate-800">
                    Skills: {opportunity.skills.join(", ") || "Not specified"} ·
                    Eligibility: {opportunity.eligibility}
                  </p>
                  <p className="text-slate-800">
                    Last checked:{" "}
                    {opportunity.lastCheckedAt
                      ? formatDate(opportunity.lastCheckedAt)
                      : "Unknown"}
                  </p>
                  <p className="mt-3">
                    <Link
                      to={`/opportunities/${opportunity.slug}`}
                      className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                    >
                      View opportunity details for {opportunity.title} through{" "}
                      {organization?.name ?? opportunity.organizationId}
                    </Link>
                    <span className="mt-2 block text-sm text-slate-600">
                      The opportunity detail page shows eligibility, time
                      commitment and safety requirements before any external
                      application step.
                    </span>
                  </p>
                  {access.reasons.length > 0 ? (
                    <p className="mt-3 text-sm text-slate-700">
                      Applications are not currently open through this listing:{" "}
                      {access.reasons.join(" ")}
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
          <p className="mt-3 text-base text-slate-700">
            No accomplished response is documented for this crisis in this
            dataset. Absence of a record is unknown, not evidence that nothing
            has been accomplished.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {impacts.map((impact) => {
              const organization = organizationsById.get(impact.organizationId);
              return (
                <li
                  key={impact.id}
                  className="rounded-md border border-slate-200 px-4 py-3"
                >
                  <h3 className="text-lg font-bold text-slate-900">
                    {impact.programmeName}
                  </h3>
                  <p className="mt-1 text-slate-800">
                    Organization: {organization?.name ?? impact.organizationId}{" "}
                    · Category: {prettify(impact.category)} · Verification:{" "}
                    {prettify(impact.verificationStatus)}
                  </p>
                  <p className="text-slate-800">
                    Reported result: {formatQuantity(impact.result)}
                  </p>
                  <p className="text-slate-800">
                    Reporting period:{" "}
                    {formatDate(impact.reportingPeriod.startsAt)} –{" "}
                    {formatDate(impact.reportingPeriod.endsAt)}
                  </p>
                  <p className="text-slate-800">
                    Remaining challenges: {impact.remainingChallenges}
                  </p>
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
          <p className="mt-3 text-base text-slate-700">
            No sources are recorded for this crisis in this dataset.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {crisisSources.map((source) => (
              <li
                key={source.id}
                className="rounded-md border border-slate-200 px-4 py-3"
              >
                <h3 className="text-lg font-bold text-slate-900">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-900 underline-offset-4 hover:underline"
                  >
                    {source.name} (external)
                  </a>
                </h3>
                <p className="mt-1 text-slate-800">{source.description}</p>
                <p className="text-sm text-slate-700">
                  Publisher: {source.publisher} · Type:{" "}
                  {prettify(source.sourceType)} · Scope:{" "}
                  {source.applicableGeographicScope} · Reliability:{" "}
                  {source.reliabilityClassification}
                  {source.isOfficialSource ? " · Official source" : ""}
                </p>
                <p className="text-sm text-slate-600">
                  Published {formatDate(source.attribution.publishedAt)} ·
                  Retrieved {formatDate(source.attribution.retrievedAt)} · Last
                  reviewed {formatDate(source.attribution.reviewedAt)} ·
                  Confidence: {source.attribution.confidence}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section id="limitations-heading" title="Limitations and unknowns">
        <p className="mt-3 max-w-prose text-base text-slate-700">
          Only records documented for this crisis in this dataset are shown
          above. Absence of a record means none documented in this dataset — it
          is not evidence of no need, no response, or no development. Unknown
          figures stay unknown; they are never shown as zero.
        </p>
        {limitations.length === 0 ? (
          <p className="mt-3 text-base text-slate-700">
            No further limitations are recorded for this crisis in this dataset.
          </p>
        ) : (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-base text-slate-700">
            {limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Section>
    </article>
  );
}
