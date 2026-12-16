import { Link } from "react-router-dom";
import {
  computeFreshnessAtReferenceInstant,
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
  sampleNoticeClass,
  sectionHeadingClass,
  sourceTypeLabel,
} from "./transparency-labels";

/**
 * Sources surface (spec §4.6 Source + Evidence record, §4.7).
 * Rendered from the dataset registry — nothing here is hand-copied, so the
 * page always shows exactly the sources the data carries, with their
 * attribution preserved.
 */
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
}: {
  source: Source;
  referenceInstant: Date;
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
        freshness:{" "}
        {computeFreshnessAtReferenceInstant(a.reviewedAt, referenceInstant)}.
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
        <p className={sampleNoticeClass}>
          {dataset.label} Dataset captured on {formatDate(dataset.capturedAt)}.
          This registry is sample data, not live crisis information: it shows
          the structure and attribution of real source registries for
          development and design validation. Always verify current figures at
          the source itself.
        </p>
      ) : null}

      <section aria-labelledby="registry-heading" className="mt-10">
        <h2 id="registry-heading" className={sectionHeadingClass}>
          Source registry ({dataset.sources.length} sources)
        </h2>
        <p className={bodyClass}>
          For each source: its identity and category, publisher, URL, applicable
          geography, reliability classification, whether it is an official
          source, and its attribution — publication, retrieval, and review dates
          with confidence preserved. A source being listed, or marked official,
          does not transfer authority beyond what that source itself publishes:
          verify figures at the source.
        </p>
        {dataset.sources.length === 0 ? (
          <p className={bodyClass}>
            No sources are recorded in this dataset. Absence of a source record
            here is not evidence that no source exists.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {dataset.sources.map((source) => (
              <SourceCard
                key={source.id}
                source={source}
                referenceInstant={referenceInstant}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="evidence-heading" className="mt-10">
        <h2 id="evidence-heading" className={sectionHeadingClass}>
          Evidence records ({dataset.evidenceRecords.length})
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
        ) : (
          <ul className="mt-4 space-y-4">
            {evidenceSortedByPublication.map((evidence) => (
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
