import { useState } from "react";
import { Link } from "react-router-dom";
import PageFindControl from "../../components/find/PageFindControl";
import {
  CautionNote,
  ContentsNav,
} from "../../components/primitives/Primitives";
import {
  computeFreshness,
  matchesSearchQuery,
  resolveReferenceInstant,
  sampleDataset,
  type ReferenceInstantInput,
} from "../../domain";
import type { DomainDataset, EvidenceRecord, Source } from "../../domain";
import { formatDate } from "../../components/organizations/organization-labels";
import {
  bodyClass,
  inlineLinkClass,
  leadClass,
  pageHeadingClass,
  sectionHeadingClass,
  sourceTypeLabel,
} from "./transparency-labels";

/**
 * Sources surface (spec §4.6 Source + Evidence record, §4.7).
 * Rendered from the dataset registry — nothing here is hand-copied, so the
 * page always shows exactly the sources the data carries, with their
 * attribution preserved.
 */
/**
 * Source ids cited by a displayed claim in this dataset: every evidence
 * record's source plus every record attribution outside the registry
 * itself (a source's own self-attribution does not count as support).
 * Registry entries outside this set are labelled registry-entry-only
 * (ticket 40) rather than presented as supporting evidence.
 */
function citedSourceIds(dataset: DomainDataset): Set<string> {
  const ids = new Set<string>();
  for (const evidence of dataset.evidenceRecords) ids.add(evidence.sourceId);
  const attributed = [
    ...dataset.crises,
    ...dataset.crisisUpdates,
    ...dataset.needs,
    ...dataset.organizations,
    ...dataset.trustAssessments,
    ...dataset.organizationCrisisRelationships,
    ...dataset.donationAppeals,
    ...dataset.opportunities,
    ...dataset.impactRecords,
    ...dataset.stories,
  ];
  for (const record of attributed) {
    for (const id of record.attribution.sourceIds) ids.add(id);
  }
  return ids;
}

function DefinitionList({ items }: { items: Array<[string, string]> }) {
  return (
    <dl className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-[11rem_1fr]">
      {items.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="font-semibold text-slate-900">{term}</dt>
          <dd className="text-slate-700">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SourceCard({
  source,
  referenceInstant,
  supportsDisplayedClaim,
}: {
  source: Source;
  referenceInstant: Date;
  supportsDisplayedClaim: boolean;
}) {
  const a = source.attribution;
  return (
    <li
      id={"source-" + source.id}
      className="rounded-md border border-slate-300 p-4"
    >
      <h3 className="text-lg font-bold text-slate-900">{source.name}</h3>
      <p className="mt-1 max-w-prose text-base text-slate-700">
        {source.description}
      </p>
      {!supportsDisplayedClaim ? (
        <p className="mt-2 max-w-prose text-sm font-semibold text-slate-700">
          Registry entry only — no displayed claim in this dataset cites this
          source yet. It is listed explicitly as a registry entry, not as
          supporting evidence for a displayed claim.
        </p>
      ) : null}
      <DefinitionList
        items={[
          ["Category", sourceTypeLabel(source.sourceType)],
          ["Publisher", source.publisher],
          [
            "Official source",
            source.isOfficialSource ? "Yes — official source" : "No",
          ],
          ["Applicable geography", source.applicableGeographicScope],
          ["Reliability classification", source.reliabilityClassification],
        ]}
      />
      <p className="mt-3 text-base text-slate-700">
        <span className="font-semibold text-slate-900">Source URL:</span>{" "}
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className={inlineLinkClass}
        >
          {source.name} ({source.url}) (external)
        </a>
      </p>
      <p className="mt-3 text-sm text-slate-700">
        Attribution for this registry entry — published{" "}
        {formatDate(a.publishedAt)}; retrieved {formatDate(a.retrievedAt)}; last
        reviewed {formatDate(a.reviewedAt)}; confidence {a.confidence};
        freshness: {computeFreshness(a.reviewedAt, referenceInstant)}.
        Attribution source IDs: {a.sourceIds.join(", ")}.
      </p>
    </li>
  );
}

function EvidenceCard({
  evidence,
  dataset,
}: {
  evidence: EvidenceRecord;
  dataset: DomainDataset;
}) {
  const source = dataset.sources.find((s) => s.id === evidence.sourceId);
  return (
    <li className="rounded-md border border-slate-300 p-4">
      <p className="max-w-prose text-base text-slate-700">{evidence.claim}</p>
      <DefinitionList
        items={[
          ["Source", source ? source.name : evidence.sourceId],
          [
            "Related record",
            `${evidence.relatedEntityType} ${evidence.relatedEntityId}`,
          ],
          ["Geographic scope", evidence.geographicScope],
          ["Verification status", evidence.verificationStatus],
          ["Confidence", evidence.confidence],
        ]}
      />
      <p className="mt-2 text-sm text-slate-700">
        Published {formatDate(evidence.publishedAt)}; retrieved{" "}
        {formatDate(evidence.retrievedAt)}.
      </p>
      {evidence.originalReferenceUrl ? (
        <p className="mt-2 text-base text-slate-700">
          <a
            href={evidence.originalReferenceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={inlineLinkClass}
          >
            Original reference at {source ? source.name : "source"} (external)
          </a>
        </p>
      ) : null}
    </li>
  );
}

export default function SourcesPage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  const evidenceSortedByPublication = [...dataset.evidenceRecords].sort(
    (x, y) => x.publishedAt.localeCompare(y.publishedAt)
  );

  // Page-local find (ticket 36): one control filtering both listed
  // registries in place, reusing #30 matching semantics read-only.
  // Attribution is part of every card and is never stripped by a
  // match; order within each list is preserved (filter, never
  // re-rank). Unlike global search (#30), which deliberately does
  // not index evidence claims, page find only filters records
  // already listed on this page.
  const [findQuery, setFindQuery] = useState("");
  const findActive = findQuery.trim().length > 0;

  function sourceFindFields(source: Source): string[] {
    return [
      source.name,
      source.publisher,
      source.description,
      sourceTypeLabel(source.sourceType),
      source.sourceType,
      source.applicableGeographicScope,
      source.reliabilityClassification,
      source.isOfficialSource ? "official source" : "",
      citedIds.has(source.id) ? "" : "registry entry only no displayed claim",
      source.url,
      source.id,
    ];
  }

  const sourcesById = new Map(dataset.sources.map((s) => [s.id, s]));
  const citedIds = citedSourceIds(dataset);

  function evidenceFindFields(evidence: EvidenceRecord): string[] {
    const source = sourcesById.get(evidence.sourceId);
    return [
      evidence.claim,
      source?.name ?? evidence.sourceId,
      source?.publisher ?? "",
      evidence.geographicScope,
      evidence.verificationStatus,
      evidence.confidence,
      evidence.relatedEntityType,
      evidence.relatedEntityId,
    ];
  }

  const visibleSources = findActive
    ? dataset.sources.filter((source) =>
        matchesSearchQuery(sourceFindFields(source), findQuery)
      )
    : dataset.sources;
  const visibleEvidence = findActive
    ? evidenceSortedByPublication.filter((evidence) =>
        matchesSearchQuery(evidenceFindFields(evidence), findQuery)
      )
    : evidenceSortedByPublication;
  const noMatchesAtAll =
    findActive && visibleSources.length === 0 && visibleEvidence.length === 0;
  return (
    <div>
      <h1 className={pageHeadingClass}>Sources</h1>
      <p className={leadClass}>
        Every published claim on SAVE THE WORLD keeps its source attached. This
        page lists the Source and Evidence registry behind the data: who
        published each source, what kind of source it is, where to verify it,
        and the dates on which it was published, retrieved, and reviewed.
        Sources are not interchangeable — each has different coverage, update
        frequency, geographic accuracy, and authority — and the original
        publisher is preserved rather than presenting aggregated information as
        independently generated facts. How sources are chosen and judged is
        explained in{" "}
        <Link to="/methodology" className={inlineLinkClass}>
          Methodology
        </Link>
        .
      </p>

      {dataset.kind === "sample" ? (
        <CautionNote className="mt-6 max-w-prose">
          {dataset.label} Dataset captured on {formatDate(dataset.capturedAt)}.
          This registry is sample data, not live crisis information: it shows
          the structure and attribution of real source registries for
          development and design validation. Always verify current figures at
          the source itself.
        </CautionNote>
      ) : null}

      <ContentsNav
        items={[
          { id: "registry-heading", label: "Source registry" },
          { id: "evidence-heading", label: "Evidence records" },
          {
            id: "corrections-heading",
            label: "Corrections and traceability",
          },
        ]}
      />

      {dataset.sources.length + dataset.evidenceRecords.length > 0 ? (
        <PageFindControl
          id="sources-find"
          label="Find within listed sources and evidence"
          placeholder="Source name, publisher or evidence claim"
          query={findQuery}
          onQueryChange={setFindQuery}
          statusText={
            findActive
              ? `${visibleSources.length} of ${dataset.sources.length} sources and ${visibleEvidence.length} of ${dataset.evidenceRecords.length} evidence records shown`
              : null
          }
        />
      ) : null}

      {noMatchesAtAll ? (
        <section aria-labelledby="no-sources-match-heading" className="py-10">
          <h2 id="no-sources-match-heading" className={sectionHeadingClass}>
            No sources or evidence records match your find
          </h2>
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No listed source or evidence record matches “{findQuery.trim()}”.
            This only means no listed record matches those terms in this dataset
            — it does not mean no source or evidence exists, and it is not
            evidence that there is no need. Try different terms or clear the
            find.
          </p>
        </section>
      ) : null}

      <section aria-labelledby="registry-heading" className="mt-10">
        <h2 id="registry-heading" className={sectionHeadingClass}>
          {findActive
            ? `Source registry (${visibleSources.length} of ${dataset.sources.length} sources)`
            : `Source registry (${dataset.sources.length} sources)`}
        </h2>
        <p className={bodyClass}>
          For each source: its identity and category, publisher, URL, applicable
          geography, reliability classification, whether it is an official
          source, and its attribution — publication, retrieval, and review dates
          with confidence preserved. A source being listed, or marked official,
          does not transfer authority beyond what that source itself publishes:
          verify figures at the source. Entries marked “Registry entry only”
          support no displayed claim in this dataset and are labelled as such,
          never presented as supporting evidence.
        </p>
        {dataset.sources.length === 0 ? (
          <p className={bodyClass}>
            No sources are recorded in this dataset. Absence of a source record
            here is not evidence that no source exists.
          </p>
        ) : visibleSources.length === 0 ? (
          <p className={bodyClass}>
            No listed sources match “{findQuery.trim()}”. Try different terms or
            clear the find.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {visibleSources.map((source) => (
              <SourceCard
                key={source.id}
                source={source}
                referenceInstant={referenceInstant}
                supportsDisplayedClaim={citedIds.has(source.id)}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="evidence-heading" className="mt-10">
        <h2 id="evidence-heading" className={sectionHeadingClass}>
          {findActive
            ? `Evidence records (${visibleEvidence.length} of ${dataset.evidenceRecords.length})`
            : `Evidence records (${dataset.evidenceRecords.length})`}
        </h2>
        <p className={bodyClass}>
          Evidence records tie individual claims to the source behind them: the
          claim, the source, the related crisis, need, or organization record,
          geographic scope, verification status, confidence, and the publication
          and retrieval dates. Because those dates are preserved on the record,
          a claim can always be traced back to what its source actually said and
          when it was retrieved — current information is thereby distinguishable
          from historical information, and incomplete or low-confidence evidence
          is shown as such.
        </p>
        {evidenceSortedByPublication.length === 0 ? (
          <p className={bodyClass}>
            No evidence records are recorded in this dataset.
          </p>
        ) : visibleEvidence.length === 0 ? (
          <p className={bodyClass}>
            No listed evidence records match “{findQuery.trim()}”. Try different
            terms or clear the find.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {visibleEvidence.map((evidence) => (
              <EvidenceCard
                key={evidence.id}
                evidence={evidence}
                dataset={dataset}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="corrections-heading" className="mt-10">
        <h2 id="corrections-heading" className={sectionHeadingClass}>
          Corrections and traceability
        </h2>
        <p className={bodyClass}>
          When a claim is corrected, the correction is reflected transparently.
          Evidence records keep their original publication and retrieval dates,
          trust assessments keep their decision history, and editorial
          corrections keep an audit trail — corrections are never silently
          overwritten, so an error is never quietly concealed and a corrected
          claim does not silently change its basis. If a source updates or
          withdraws material, the affected records are flagged through their
          freshness and review dates rather than presented as live.
        </p>
        <p className={bodyClass}>
          For the principles behind these rules, see{" "}
          <Link to="/about" className={inlineLinkClass}>
            About
          </Link>
          ; for how trust, freshness, and Opportunity Gap assessments are
          derived, see{" "}
          <Link to="/methodology" className={inlineLinkClass}>
            Methodology
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
