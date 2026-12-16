import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PageFindControl from "../../components/find/PageFindControl";
import AttributionLine from "../../components/stories/AttributionLine";
import SampleDataNote from "../../components/stories/SampleDataNote";
import VerificationBadge from "../../components/stories/VerificationBadge";
import {
  IMPACT_CATEGORY_LABELS,
  IMPACT_VERIFICATION_LABELS,
  formatDate,
  formatImpactResult,
  freshnessLabel,
} from "../../components/stories/story-labels";
import {
  getAttributionFreshness,
  matchesSearchQuery,
  resolveReferenceInstant,
  sampleDataset,
  type DomainDataset,
  type EvidenceRecord,
  type ImpactRecord,
  type ReferenceInstantInput,
} from "../../domain";

/**
 * Humanity in Action — impact records (ticket 10, spec §§4.4H, 4.6
 * Impact record, 4.13; ticket 25 evidence trail).
 *
 * Every record shows its category and definition, result quantity and
 * unit where recorded (unknown stays unknown — never zero, never an
 * outcome), reporting period, the organization that reported it, the
 * related crisis, an evidence trail (linked evidence with its source,
 * dates and own verification status, or an explicit "no evidence
 * linked" limitation), remaining challenges, and attribution with
 * freshness. A record labelled independently verified but linking to
 * no resolvable evidence is grouped and badged as not independently
 * verified, never with verified outcomes. Organization-reported
 * results stay organization-reported even when evidence is linked.
 * Funds requested, pledged and received are distinct stages and are
 * never merged with assistance delivered; clicks, shares, sign-ups
 * and pledges are never presented as aid delivered; no outcome
 * counters are rendered.
 */

type PresentationGroupId =
  | "independently-verified"
  | "organization-reported"
  | "no-linked-evidence"
  | "unverified";

const GROUPS: Array<{
  status: PresentationGroupId;
  heading: string;
  description: string;
}> = [
  {
    status: "independently-verified",
    heading: "Independently verified outcomes",
    description:
      "Each result below links to inspectable evidence in its evidence trail, shown with the evidence source, dates and its own verification status.",
  },
  {
    status: "organization-reported",
    heading: "Organization-reported results",
    description:
      "Reported by the organization itself. These results are labelled organization-reported and are not presented as verified outcomes, even when evidence is linked.",
  },
  {
    status: "no-linked-evidence",
    heading: "No linked evidence — not independently verified",
    description:
      "These records link to no resolvable evidence in this dataset, so they are shown separately and must not be read as verified outcomes.",
  },
  {
    status: "unverified",
    heading: "Unverified results",
    description:
      "No independent verification is recorded for these results in this dataset.",
  },
];

const badgeClass =
  "inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800";
const staleBadgeClass =
  "inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900";

function verificationNote(
  record: ImpactRecord,
  organizationName: string,
  resolvableEvidenceCount: number
): string {
  switch (record.verificationStatus) {
    case "independently-verified":
      if (resolvableEvidenceCount > 0) {
        return "Confirmed by the evidence references shown in the evidence trail below.";
      }
      return record.evidenceIds.length === 0
        ? "Labelled independently verified in this dataset, but no evidence linked — not independently verified. No evidence references are recorded for this result — treat with caution."
        : "Labelled independently verified in this dataset, but no evidence linked — not independently verified. Every evidence reference recorded for this result could not be resolved in this dataset — treat with caution.";
    case "organization-reported":
      return resolvableEvidenceCount > 0
        ? `${organizationName} reported this result itself — it is not verified by an independent source. Linked evidence is shown below with its own verification status and does not change this record's organization-reported presentation.`
        : `${organizationName} reported this result itself — it is not verified by an independent source.`;
    case "unverified":
      return resolvableEvidenceCount > 0
        ? "This result is unverified in this dataset. Linked evidence is shown below with its own verification status and does not by itself verify this result."
        : "This result is unverified in this dataset.";
  }
}

/**
 * Presentation group for a record. Only an independently-verified
 * record with at least one resolvable evidence record is presented
 * as a verified outcome; a verified-labelled record without
 * resolvable evidence falls into the no-linked-evidence group.
 */
function presentationGroupId(
  record: ImpactRecord,
  resolvableEvidenceCount: number
): PresentationGroupId {
  if (
    record.verificationStatus === "independently-verified" &&
    resolvableEvidenceCount === 0
  ) {
    return "no-linked-evidence";
  }
  return record.verificationStatus;
}

export default function ImpactPage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceNow = resolveReferenceInstant(now);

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

  function resolvableEvidence(record: ImpactRecord): EvidenceRecord[] {
    return record.evidenceIds.flatMap((evidenceId) => {
      const evidence = evidenceById.get(evidenceId);
      return evidence ? [evidence] : [];
    });
  }

  const groups = GROUPS.map((group) => ({
    ...group,
    records: dataset.impactRecords
      .filter(
        (record) =>
          presentationGroupId(record, resolvableEvidence(record).length) ===
          group.status
      )
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
  })).filter((group) => group.records.length > 0);

  // Page-local find (ticket 36): filters records within the groups
  // computed above, reusing #30 matching semantics read-only. Group
  // membership, headings and descriptions are computed before find
  // and never change under it; hit-less groups are hidden, order
  // within a group is preserved (filter, never re-rank), and no
  // record is upgraded or re-badged by a match. Note this is unlike
  // global search (#30), which deliberately does not index impact
  // claims: page find only filters records already listed here.
  const [findQuery, setFindQuery] = useState("");
  const findActive = findQuery.trim().length > 0;

  function recordFindFields(record: ImpactRecord): string[] {
    const organization = organizationsById.get(record.organizationId);
    const crisis = record.crisisId
      ? crisesById.get(record.crisisId)
      : undefined;
    const linkedEvidence = resolvableEvidence(record);
    return [
      record.programmeName,
      IMPACT_CATEGORY_LABELS[record.category],
      record.category,
      record.remainingChallenges,
      organization?.name ?? record.organizationId,
      crisis?.name ?? "",
      record.result.unit ?? "",
      record.verificationStatus,
      IMPACT_VERIFICATION_LABELS[record.verificationStatus],
      presentationGroupId(record, linkedEvidence.length),
      ...linkedEvidence.flatMap((evidence) => [
        evidence.claim,
        sourcesById.get(evidence.sourceId)?.name ?? evidence.sourceId,
      ]),
    ];
  }

  const visibleGroups = findActive
    ? groups
        .map((group) => ({
          ...group,
          records: group.records.filter((record) =>
            matchesSearchQuery(recordFindFields(record), findQuery)
          ),
        }))
        .filter((group) => group.records.length > 0)
    : groups;
  const totalRecords = groups.reduce(
    (sum, group) => sum + group.records.length,
    0
  );
  const visibleCount = visibleGroups.reduce(
    (sum, group) => sum + group.records.length,
    0
  );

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
    const linkedEvidence = resolvableEvidence(record);
    const unresolvedEvidenceIds = record.evidenceIds.filter(
      (evidenceId) => !evidenceById.has(evidenceId)
    );
    const hasNoLinkedEvidence = linkedEvidence.length === 0;
    const groupId = presentationGroupId(record, linkedEvidence.length);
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
            {groupId === "no-linked-evidence" ? (
              <>
                <VerificationBadge status="unverified" />
                <span className={staleBadgeClass}>No evidence linked</span>
              </>
            ) : (
              <VerificationBadge status={record.verificationStatus} />
            )}
            <span className={isStale ? staleBadgeClass : badgeClass}>
              Freshness: {freshnessLabel(freshness)}
            </span>
          </div>
          <p className="mt-2 text-base text-slate-800">
            {verificationNote(record, organizationName, linkedEvidence.length)}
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
            {record.category === "reported-funding" ? (
              <div>
                <dt className="font-semibold">Funding stage</dt>
                <dd>
                  This is a reported funding figure as recorded for this
                  programme. It is not, by itself, assistance delivered, and
                  funds requested, funds pledged and funds received are distinct
                  stages that are not merged here.
                </dd>
              </div>
            ) : null}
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
              Evidence trail
            </h4>
            {hasNoLinkedEvidence ? (
              <p className="mt-1 text-base text-slate-700">
                No evidence linked — not independently verified.{" "}
                {record.evidenceIds.length === 0
                  ? "No evidence references are recorded for this result."
                  : "Evidence references are recorded for this result, but none could be resolved in this dataset, so there is no inspectable evidence basis for this result."}{" "}
                It must not be read as a verified outcome.
              </p>
            ) : unresolvedEvidenceIds.length > 0 ? (
              <p className="mt-1 text-base text-slate-700">
                Some evidence references recorded for this result could not be
                resolved in this dataset and provide no evidence basis. The
                resolved evidence is shown below; unresolved references are
                listed honestly rather than counted as evidence.
              </p>
            ) : null}
            {record.evidenceIds.length > 0 ? (
              <ul className="mt-2 list-disc space-y-3 pl-5 text-base text-slate-700">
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
                        (Source: {source?.name ?? evidence.sourceId}
                        {source
                          ? `; source publisher: ${source.publisher}; source type: ${source.sourceType}`
                          : ` (${evidence.sourceId} — source record could not be resolved)`}
                        ; geographic scope: {evidence.geographicScope};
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
                      ) : (
                        <span className="text-slate-600">
                          No original reference link is recorded for this
                          evidence.
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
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
        never presented as aid delivered. Funds requested, funds pledged, funds
        received and assistance delivered are distinct measures and are never
        merged or substituted for one another: a funding figure at any stage is
        not assistance delivered, and no click, share, sign-up or pledge is
        counted as assistance delivered. Every figure below carries its
        definition, reporting period and evidence status; an
        organization-reported result is reported by that organization and is not
        presented as a verified outcome.
      </p>

      <SampleDataNote dataset={dataset} />

      {groups.length > 0 ? (
        <PageFindControl
          id="impact-find"
          label="Find within listed impact records"
          placeholder="Programme, organization, crisis or evidence claim"
          query={findQuery}
          onQueryChange={setFindQuery}
          statusText={
            findActive
              ? `${visibleCount} of ${totalRecords} impact records shown`
              : null
          }
        />
      ) : null}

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
      ) : visibleGroups.length === 0 ? (
        <section aria-labelledby="no-impact-match-heading" className="py-10">
          <h2
            id="no-impact-match-heading"
            className="text-2xl font-bold text-slate-900"
          >
            No impact records match your find
          </h2>
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No listed impact record matches “{findQuery.trim()}”. This only
            means no listed record matches those terms in this dataset — it does
            not mean nothing has been accomplished, and it is not evidence that
            there is no need. Try different terms or clear the find.
          </p>
        </section>
      ) : (
        visibleGroups.map((group) => (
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
            <p className="mt-2 max-w-prose text-base text-slate-700">
              {group.description}
            </p>
            <ul className="mt-4 space-y-6">
              {group.records.map(renderRecord)}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
