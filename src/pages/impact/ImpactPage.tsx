import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import PageFindControl from "../../components/find/PageFindControl";
import AttributionLine from "../../components/stories/AttributionLine";
import SampleDataNote from "../../components/stories/SampleDataNote";
import VerificationBadge from "../../components/stories/VerificationBadge";
import { StatusBadge } from "../../components/primitives/Primitives";
import {
  eyebrowClass,
  inlineLinkClass,
  pageTitleClass,
  secondaryButtonClass,
  sectionTitleClass,
  staleTextClass,
  subsectionTitleClass,
} from "../../components/primitives/typography";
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
 *
 * Presentation: a summary band of counts derived only from the listed
 * record fields, then one evidence section per presentation group.
 * Each record is a row-like card; the evidence trail is a native
 * disclosure so the page reads as a table instead of a wall of text.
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

function verificationNote(
  record: ImpactRecord,
  organizationName: string,
  resolvableEvidenceCount: number
): string {
  switch (record.verificationStatus) {
    case "independently-verified":
      if (resolvableEvidenceCount > 0) {
        return "This record is labelled independently verified and links to the evidence shown in the evidence trail below. Each evidence item keeps its own verification status and confidence.";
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

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-2 first:border-t-0 first:pt-0">
      <dt className="text-xs font-medium tracking-wide text-muted uppercase">
        {term}
      </dt>
      <dd className="mt-1 text-sm leading-relaxed text-body">{children}</dd>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  caption,
  barShare,
}: {
  label: string;
  value: string;
  caption: string;
  barShare?: number;
}) {
  return (
    <div className="bg-surface-raised p-5">
      <p className="eyebrow">{label}</p>
      <p className="data-num mt-3 text-display-md leading-none font-medium tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted">{caption}</p>
      {barShare === undefined ? (
        <div className="mt-4 h-1" aria-hidden="true" />
      ) : (
        <div
          className="mt-4 h-1 overflow-hidden rounded-full bg-surface-sunken"
          aria-hidden="true"
        >
          <div
            data-evidence-bar=""
            className="h-full rounded-full bg-primary"
            style={{ width: `${barShare}%` }}
          />
        </div>
      )}
    </div>
  );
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
  }))
    .filter((group) => group.records.length > 0)
    // Position is fixed before find, so hiding a group never renumbers
    // the groups that remain.
    .map((group, index) => ({ ...group, position: index + 1 }));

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

  // Summary counts use only record fields (and the presentation-group
  // rule above): no outcome totals, no merged funding stages.
  const countInGroup = (status: PresentationGroupId) =>
    groups.find((group) => group.status === status)?.records.length ?? 0;
  const linkedRecordCount = dataset.impactRecords.filter(
    (record) => resolvableEvidence(record).length > 0
  ).length;
  const knownQuantityCount = dataset.impactRecords.filter(
    (record) =>
      record.result.status !== "unknown" && record.result.value !== null
  ).length;
  const evidenceShare =
    totalRecords === 0
      ? 0
      : linkedRecordCount === totalRecords
        ? 100
        : Math.min(99, Math.round((linkedRecordCount / totalRecords) * 100));

  function renderRecord(record: ImpactRecord, index: number) {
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
    const resultValue = record.result.value;
    const resultKnown =
      record.result.status !== "unknown" && resultValue !== null;

    return (
      <li key={record.id}>
        <article
          aria-labelledby={`impact-${record.id}-title`}
          className="overflow-hidden rounded-card border border-line bg-surface-raised shadow-card"
        >
          <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden="true"
                className="data-num mt-1 text-eyebrow text-muted"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h3
                  id={`impact-${record.id}-title`}
                  className={`${subsectionTitleClass} leading-snug`}
                >
                  {record.programmeName}
                </h3>
                <p className="mt-1 text-xs text-muted">{categoryLabel}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {groupId === "no-linked-evidence" ? (
                <>
                  <VerificationBadge status="unverified" />
                  <StatusBadge tone="neutral" variant="soft" size="xs">
                    No evidence linked
                  </StatusBadge>
                </>
              ) : (
                <VerificationBadge status={record.verificationStatus} />
              )}
              <StatusBadge
                tone={isStale ? "stale" : "neutral"}
                variant="soft"
                size="xs"
              >
                Freshness: {freshnessLabel(freshness)}
              </StatusBadge>
            </div>
          </header>

          <div className="px-5 py-5">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div>
                <p className="eyebrow">Reported result</p>
                <p className="data-num mt-2 text-display-xs font-medium text-ink">
                  {resultKnown && resultValue !== null
                    ? `${resultValue.toLocaleString("en-GB")} ${
                        record.result.unit ?? ""
                      }`.trim()
                    : "Unknown"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {formatImpactResult(record.result)}
                </p>
                {record.category === "reported-funding" ? (
                  <p className="mt-3 rounded-md border border-attention-border bg-attention-bg px-3 py-2 text-xs leading-relaxed text-attention-text">
                    This is a reported funding figure as recorded for this
                    programme. It is not, by itself, assistance delivered, and
                    funds requested, funds pledged and funds received are
                    distinct stages that are not merged here.
                  </p>
                ) : null}
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs">
                  <dt className="text-muted">Reporting period</dt>
                  <dd className="data-num text-ink">
                    {formatDate(record.reportingPeriod.startsAt)} –{" "}
                    {formatDate(record.reportingPeriod.endsAt)}
                  </dd>
                  <dt className="text-muted">Published</dt>
                  <dd className="data-num text-ink">
                    {formatDate(record.publishedAt)}
                  </dd>
                </dl>
              </div>

              <dl className="grid gap-3">
                <Fact term="Category">{categoryLabel}</Fact>
                <Fact term="Definition">
                  {categoryLabel} ({unitLabel}) reported for “
                  {record.programmeName}” during the reporting period shown on
                  this record.
                </Fact>
                <Fact term="Reported by">
                  {organization &&
                  organization.publicationStatus === "published" ? (
                    <Link
                      to={`/organizations/${organization.slug}`}
                      className={inlineLinkClass}
                    >
                      {organization.name}
                    </Link>
                  ) : (
                    organizationName
                  )}
                </Fact>
                <Fact term="Related crisis">
                  {crisis ? (
                    crisis.publicationStatus === "published" ? (
                      <Link
                        to={`/crises/${crisis.slug}`}
                        className={inlineLinkClass}
                      >
                        {crisis.name}
                      </Link>
                    ) : (
                      <span>{crisis.name} (not published)</span>
                    )
                  ) : (
                    "Not recorded"
                  )}
                </Fact>
                <Fact term="Remaining challenges">
                  <span className="text-body-strong">
                    {record.remainingChallenges}
                  </span>
                </Fact>
              </dl>
            </div>

            <p className="mt-5 border-l-2 border-line-strong pl-3 text-sm leading-relaxed text-body">
              {verificationNote(
                record,
                organizationName,
                linkedEvidence.length
              )}
            </p>
            {isStale ? (
              <p className={staleTextClass}>
                This record is stale: it was last reviewed{" "}
                {formatDate(record.attribution.reviewedAt)} and may be outdated.
                Verify current status at the named source before relying on it.
              </p>
            ) : null}

            <details className="group mt-5 border-t border-line pt-4">
              <summary className="cursor-pointer rounded-sm text-sm font-medium text-ink marker:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block text-muted transition-transform group-open:rotate-90"
                    >
                      ▸
                    </span>
                    Evidence trail
                  </span>
                  <span className="data-num text-meta font-normal text-muted">
                    {linkedEvidence.length} linked · {record.evidenceIds.length}{" "}
                    recorded
                  </span>
                </span>
              </summary>

              <div className="mt-3">
                {hasNoLinkedEvidence ? (
                  <p className="text-sm leading-relaxed text-body">
                    No evidence linked — not independently verified.{" "}
                    {record.evidenceIds.length === 0
                      ? "No evidence references are recorded for this result."
                      : "Evidence references are recorded for this result, but none could be resolved in this dataset, so there is no inspectable evidence basis for this result."}{" "}
                    It must not be read as a verified outcome.
                  </p>
                ) : unresolvedEvidenceIds.length > 0 ? (
                  <p className="text-sm leading-relaxed text-body">
                    Some evidence references recorded for this result could not
                    be resolved in this dataset and provide no evidence basis.
                    The resolved evidence is shown below; unresolved references
                    are listed honestly rather than counted as evidence.
                  </p>
                ) : null}

                {record.evidenceIds.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {record.evidenceIds.map((evidenceId) => {
                      const evidence = evidenceById.get(evidenceId);
                      if (!evidence) {
                        return (
                          <li
                            key={evidenceId}
                            className="rounded-md border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-body"
                          >
                            Evidence reference “{evidenceId}” could not be
                            resolved in this dataset.
                          </li>
                        );
                      }
                      const source = sourcesById.get(evidence.sourceId);
                      return (
                        <li
                          key={evidenceId}
                          className="rounded-md border border-line bg-surface px-4 py-3"
                        >
                          <p className="text-sm leading-relaxed text-ink-soft">
                            {evidence.claim}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-muted">
                            <span>
                              Source: {source?.name ?? evidence.sourceId}
                            </span>
                            {source ? (
                              <span>
                                ; source publisher: {source.publisher}; source
                                type: {source.sourceType}
                              </span>
                            ) : (
                              <span>
                                {" "}
                                ({evidence.sourceId} — source record could not
                                be resolved)
                              </span>
                            )}
                            <span>
                              ; geographic scope: {evidence.geographicScope}
                            </span>
                            <span>
                              ; verification: {evidence.verificationStatus}
                            </span>
                            <span>; confidence: {evidence.confidence}</span>
                            <span>
                              ; published {formatDate(evidence.publishedAt)};
                              retrieved {formatDate(evidence.retrievedAt)}
                            </span>
                          </p>
                          <p className="mt-2 text-xs">
                            {evidence.originalReferenceUrl ? (
                              <a
                                href={evidence.originalReferenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={inlineLinkClass}
                              >
                                Original reference (external)
                              </a>
                            ) : (
                              <span className="text-muted">
                                No original reference link is recorded for this
                                evidence.
                              </span>
                            )}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            </details>

            <div className="mt-4 border-t border-line pt-3">
              <AttributionLine
                attribution={record.attribution}
                sourcesById={sourcesById}
                now={referenceNow}
              />
            </div>
          </div>
        </article>
      </li>
    );
  }

  return (
    <div className="pb-4">
      <header className="max-w-4xl">
        <p className={eyebrowClass}>Impact · Humanity in Action</p>
        <h1 className={`${pageTitleClass} mt-3`}>Humanity in Action</h1>
        <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-body">
          Completed projects, confirmed volunteer and professional
          contributions, recovery milestones and organizational progress. Each
          record keeps its reported quantity, reporting period and evidence
          status attached. Read the{" "}
          <Link to="/stories" className={inlineLinkClass}>
            stories
          </Link>{" "}
          behind the response.
        </p>
        <p className="mt-2 max-w-[62ch] text-base leading-relaxed text-body-strong">
          Verified outcomes stay strictly separate from organization-reported
          results, and remaining challenges are shown alongside progress.
        </p>
      </header>

      <SampleDataNote dataset={dataset} />

      <aside
        role="note"
        aria-label="How to read these figures"
        className="mt-4 rounded-card border border-line bg-surface px-5 py-4"
      >
        <p className="eyebrow">How to read these figures</p>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
          Clicks, shares, sign-ups and pledges are never presented as aid
          delivered. Funds requested, funds pledged, funds received and
          assistance delivered are distinct measures and are never merged or
          substituted for one another: a funding figure at any stage is not
          assistance delivered, and no click, share, sign-up or pledge is
          counted as assistance delivered. Every figure below carries its
          definition, reporting period and evidence status; an
          organization-reported result is reported by that organization and is
          not presented as a verified outcome.
        </p>
      </aside>

      {groups.length > 0 ? (
        <>
          <section aria-label="Record summary" className="mt-8">
            <div className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              <SummaryTile
                label="Records listed"
                value={String(totalRecords)}
                caption="in this dataset"
              />
              <SummaryTile
                label="Verified records"
                value={String(countInGroup("independently-verified"))}
                caption="independently verified with inspectable evidence"
              />
              <SummaryTile
                label="Organization-reported"
                value={String(countInGroup("organization-reported"))}
                caption="not independently verified"
              />
              <SummaryTile
                label="Linked evidence"
                value={`${linkedRecordCount} / ${totalRecords}`}
                caption="records with inspectable evidence"
                barShare={evidenceShare}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              <span className="data-num">
                Unknown result quantities: {totalRecords - knownQuantityCount}{" "}
                of {totalRecords}
              </span>{" "}
              · Unknown is not zero and is not an outcome · Counts are computed
              over every listed record, not over find results.
            </p>
          </section>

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
        </>
      ) : null}

      {groups.length === 0 ? (
        <section aria-labelledby="no-impact-heading" className="mt-8">
          <h2 id="no-impact-heading" className={sectionTitleClass}>
            No impact records yet
          </h2>
          <p className="mt-3 max-w-prose text-base leading-relaxed text-body">
            No impact records are listed in this dataset yet. Absence of a
            record is unknown, not evidence that nothing has been accomplished.
          </p>
          <p className="mt-4">
            <Link to="/stories" className={secondaryButtonClass}>
              Read the stories
            </Link>
          </p>
        </section>
      ) : visibleGroups.length === 0 ? (
        <section aria-labelledby="no-impact-match-heading" className="mt-8">
          <h2 id="no-impact-match-heading" className={sectionTitleClass}>
            No impact records match your find
          </h2>
          <p className="mt-3 max-w-prose text-base leading-relaxed text-body">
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
            className="mt-12"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-8">
              <div>
                <p className="eyebrow">
                  Evidence group {String(group.position).padStart(2, "0")} ·{" "}
                  {group.records.length}{" "}
                  {group.records.length === 1 ? "record" : "records"}
                </p>
                <h2
                  id={`impact-group-${group.status}`}
                  className={`${sectionTitleClass} mt-2`}
                >
                  {group.heading}
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
                  {group.description}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="data-num text-display-sm text-muted"
              >
                {String(group.records.length).padStart(2, "0")}
              </span>
            </div>
            <ol className="mt-6 space-y-5">
              {group.records.map((record, index) =>
                renderRecord(record, index)
              )}
            </ol>
          </section>
        ))
      )}
    </div>
  );
}
