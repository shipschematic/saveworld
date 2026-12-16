import { DatasetGate } from "../../data/useDataset";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import AttributionLine from "../../components/stories/AttributionLine";
import SampleDataNote from "../../components/stories/SampleDataNote";
import VerificationBadge from "../../components/stories/VerificationBadge";
import {
  IMPACT_CATEGORY_LABELS,
  formatDate,
  formatImpactResult,
  freshnessLabel,
} from "../../components/stories/story-labels";
import {
  getAttributionFreshness,
  type DomainDataset,
  type ImpactRecord,
  type ImpactVerificationStatus,
} from "../../domain";

/**
 * Humanity in Action — impact records (ticket 10, spec §§4.4H, 4.6
 * Impact record, 4.13).
 *
 * Every record shows its category and definition, result quantity and
 * unit where recorded (unknown stays unknown — never zero, never an
 * outcome), reporting period, the organization that reported it, the
 * related crisis, evidence references (or an explicit statement that
 * none are recorded), remaining challenges, and attribution with
 * freshness. Organization-reported results are labelled as such and
 * never presented as verified outcomes. Clicks, shares, sign-ups and
 * pledges are never presented as aid delivered; no outcome counters
 * are rendered.
 */

const GROUPS: Array<{
  status: ImpactVerificationStatus;
  heading: string;
}> = [
  {
    status: "independently-verified",
    heading: "Independently verified outcomes",
  },
  { status: "organization-reported", heading: "Organization-reported results" },
  { status: "unverified", heading: "Unverified results" },
];

const badgeClass =
  "inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800";
const staleBadgeClass =
  "inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900";

function verificationNote(
  status: ImpactVerificationStatus,
  organizationName: string,
  evidenceCount: number
): string {
  switch (status) {
    case "independently-verified":
      return evidenceCount > 0
        ? "Confirmed by the evidence references shown below."
        : "Labelled independently verified in this dataset, but no evidence references are recorded — treat with caution.";
    case "organization-reported":
      return `${organizationName} reported this result itself — it is not verified by an independent source.`;
    case "unverified":
      return "This result is unverified in this dataset.";
  }
}

export default function ImpactPage({
  dataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: string;
}) {
  if (dataset) {
    return <ImpactContent dataset={dataset} now={now} />;
  }
  return (
    <DatasetGate>
      {(data) => <ImpactContent dataset={data} now={now} />}
    </DatasetGate>
  );
}

function ImpactContent({
  dataset,
  now,
}: {
  dataset: DomainDataset;
  now?: string;
}) {
  const referenceNow = now ?? dataset.capturedAt;

  const sourcesById = useMemo(
    () => new Map(dataset.sources.map((s) => [s.id, s])),
    [dataset]
  );
  const organizationsById = useMemo(
    () => new Map(dataset.organizations.map((o) => [o.id, o])),
    [dataset]
  );
  const crisesById = useMemo(
    () => new Map(dataset.crises.map((c) => [c.id, c])),
    [dataset]
  );
  const evidenceById = useMemo(
    () => new Map(dataset.evidenceRecords.map((e) => [e.id, e])),
    [dataset]
  );

  const groups = GROUPS.map((group) => ({
    ...group,
    records: dataset.impactRecords
      .filter((record) => record.verificationStatus === group.status)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
  })).filter((group) => group.records.length > 0);

  function renderRecord(record: ImpactRecord) {
    const organization = organizationsById.get(record.organizationId);
    const organizationName = organization?.name ?? record.organizationId;
    const crisis = record.crisisId
      ? crisesById.get(record.crisisId)
      : undefined;
    const freshness = getAttributionFreshness(record.attribution, referenceNow);
    const isStale = freshness === "stale";
    const categoryLabel = IMPACT_CATEGORY_LABELS[record.category];
    const unitLabel = record.result.unit ?? "unit not recorded";
    return (
      <li
        key={record.id}
        className="rounded-md border border-slate-200 px-5 py-4"
      >
        <article aria-labelledby={`impact-${record.id}-title`}>
          <h3
            id={`impact-${record.id}-title`}
            className="text-xl font-bold text-slate-900"
          >
            {record.programmeName}
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <VerificationBadge status={record.verificationStatus} />
            <span className={isStale ? staleBadgeClass : badgeClass}>
              Freshness: {freshnessLabel(freshness)}
            </span>
          </div>
          <p className="mt-2 text-base text-slate-800">
            {verificationNote(
              record.verificationStatus,
              organizationName,
              record.evidenceIds.length
            )}
          </p>
          {isStale ? (
            <p className="mt-2 max-w-prose text-base font-semibold text-amber-900">
              This record is stale: it was last reviewed{" "}
              {formatDate(record.attribution.reviewedAt)} and may be outdated.
              Verify current status at the named source before relying on it.
            </p>
          ) : null}

          <dl className="mt-4 space-y-2 text-base text-slate-800">
            <div>
              <dt className="font-semibold">Category</dt>
              <dd>{categoryLabel}</dd>
            </div>
            <div>
              <dt className="font-semibold">Definition</dt>
              <dd>
                {categoryLabel} ({unitLabel}) reported for “
                {record.programmeName}” during the reporting period below.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Reported result</dt>
              <dd>{formatImpactResult(record.result)}</dd>
            </div>
            <div>
              <dt className="font-semibold">Reporting period</dt>
              <dd>
                {formatDate(record.reportingPeriod.startsAt)} –{" "}
                {formatDate(record.reportingPeriod.endsAt)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Published</dt>
              <dd>{formatDate(record.publishedAt)}</dd>
            </div>
            <div>
              <dt className="font-semibold">Reported by</dt>
              <dd>
                {organization &&
                organization.publicationStatus === "published" ? (
                  <Link
                    to={`/organizations/${organization.slug}`}
                    className="font-semibold text-teal-900 underline-offset-4 hover:underline"
                  >
                    {organization.name}
                  </Link>
                ) : (
                  organizationName
                )}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Related crisis</dt>
              <dd>
                {crisis ? (
                  crisis.publicationStatus === "published" ? (
                    <Link
                      to={`/crises/${crisis.slug}`}
                      className="font-semibold text-teal-900 underline-offset-4 hover:underline"
                    >
                      {crisis.name}
                    </Link>
                  ) : (
                    <span>{crisis.name} (not published)</span>
                  )
                ) : (
                  "Not recorded"
                )}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Remaining challenges</dt>
              <dd>{record.remainingChallenges}</dd>
            </div>
          </dl>

          <div className="mt-4">
            <h4 className="text-base font-semibold text-slate-900">
              Evidence references
            </h4>
            {record.evidenceIds.length === 0 ? (
              <p className="mt-1 text-base text-slate-700">
                No evidence references are recorded for this result. It must not
                be read as a verified outcome.
              </p>
            ) : (
              <ul className="mt-2 list-disc space-y-2 pl-5 text-base text-slate-700">
                {record.evidenceIds.map((evidenceId) => {
                  const evidence = evidenceById.get(evidenceId);
                  if (!evidence) {
                    return (
                      <li key={evidenceId}>
                        Evidence reference “{evidenceId}” could not be resolved
                        in this dataset.
                      </li>
                    );
                  }
                  const source = sourcesById.get(evidence.sourceId);
                  return (
                    <li key={evidenceId}>
                      <span>{evidence.claim}</span>{" "}
                      <span className="text-slate-600">
                        (Source: {source?.name ?? evidence.sourceId};
                        verification: {evidence.verificationStatus}; confidence:{" "}
                        {evidence.confidence}; published{" "}
                        {formatDate(evidence.publishedAt)}; retrieved{" "}
                        {formatDate(evidence.retrievedAt)})
                      </span>{" "}
                      {evidence.originalReferenceUrl ? (
                        <a
                          href={evidence.originalReferenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-teal-900 underline-offset-4 hover:underline"
                        >
                          Original reference (external)
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-4">
            <AttributionLine
              attribution={record.attribution}
              sourcesById={sourcesById}
              now={referenceNow}
            />
          </div>
        </article>
      </li>
    );
  }

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Humanity in Action
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        Completed projects, confirmed volunteer and professional contributions,
        recovery milestones and organizational progress — with verified outcomes
        kept strictly separate from organization-reported results, and remaining
        challenges always shown alongside progress. Read the{" "}
        <Link
          to="/stories"
          className="font-semibold text-teal-900 underline-offset-4 hover:underline"
        >
          stories
        </Link>{" "}
        behind the response.
      </p>
      <p
        role="note"
        className="mt-4 max-w-prose rounded-md bg-slate-50 px-4 py-3 text-base text-slate-800"
      >
        How to read these figures: clicks, shares, sign-ups and pledges are
        never presented as aid delivered. Every figure below carries its
        definition, reporting period and evidence status; an
        organization-reported result is reported by that organization and is not
        presented as a verified outcome.
      </p>

      <SampleDataNote dataset={dataset} />

      {groups.length === 0 ? (
        <section aria-labelledby="no-impact-heading" className="py-10">
          <h2
            id="no-impact-heading"
            className="text-2xl font-bold text-slate-900"
          >
            No impact records yet
          </h2>
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No impact records are listed in this dataset yet. Absence of a
            record is unknown, not evidence that nothing has been accomplished.
          </p>
          <p className="mt-4">
            <Link
              to="/stories"
              className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Read the stories
            </Link>
          </p>
        </section>
      ) : (
        groups.map((group) => (
          <section
            key={group.status}
            aria-labelledby={`impact-group-${group.status}`}
            className="mt-10"
          >
            <h2
              id={`impact-group-${group.status}`}
              className="text-2xl font-bold text-slate-900"
            >
              {group.heading}
            </h2>
            <ul className="mt-4 space-y-6">
              {group.records.map(renderRecord)}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
