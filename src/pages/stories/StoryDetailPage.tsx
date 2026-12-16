import { DatasetGate } from "../../data/useDataset";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import AttributionLine from "../../components/stories/AttributionLine";
import MediaReferences from "../../components/stories/MediaReferences";
import RelatedEntities from "../../components/stories/RelatedEntities";
import SampleDataNote from "../../components/stories/SampleDataNote";
import {
  STORY_CATEGORY_LABELS,
  formatDate,
  freshnessLabel,
} from "../../components/stories/story-labels";
import { getAttributionFreshness, type DomainDataset } from "../../domain";

/**
 * Individual story (ticket 10, spec §§4.5, 4.6 Story, 4.12, 4.13).
 *
 * Reachable at a stable `/stories/:slug` link without any account or
 * interactive prerequisite. Only `published` stories render — draft and
 * withdrawn slugs get the same not-found state as unknown slugs, with
 * no title or body leakage. Media goes through the rights/consent gate
 * in MediaReferences; editorial source, publication date and review
 * status (freshness as of capture) are always shown.
 */

const badgeClass =
  "inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800";
const staleBadgeClass =
  "inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900";

export default function StoryDetailPage({
  dataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: string;
}) {
  if (dataset) {
    return <StoryDetailContent dataset={dataset} now={now} />;
  }
  return (
    <DatasetGate>
      {(data) => <StoryDetailContent dataset={data} now={now} />}
    </DatasetGate>
  );
}

function StoryDetailContent({
  dataset,
  now,
}: {
  dataset: DomainDataset;
  now?: string;
}) {
  const { slug } = useParams();
  const referenceNow = now ?? dataset.capturedAt;

  const sourcesById = useMemo(
    () => new Map(dataset.sources.map((s) => [s.id, s])),
    [dataset]
  );
  const crisesById = useMemo(
    () => new Map(dataset.crises.map((c) => [c.id, c])),
    [dataset]
  );
  const organizationsById = useMemo(
    () => new Map(dataset.organizations.map((o) => [o.id, o])),
    [dataset]
  );

  const story = dataset.stories.find(
    (s) => s.slug === slug && s.publicationStatus === "published"
  );

  if (!story) {
    return (
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Story not found
        </h1>
        <p className="mt-4 max-w-prose text-lg text-slate-700">
          No published story matches “{slug ?? ""}”. It may not exist, may not
          be published yet, or the link may be incorrect.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/stories"
            className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Browse stories
          </Link>
          <Link
            to="/impact"
            className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Humanity in Action
          </Link>
        </div>
      </div>
    );
  }

  const freshness = getAttributionFreshness(story.attribution, referenceNow);
  const isStale = freshness === "stale";
  const crisis = story.crisisId ? crisesById.get(story.crisisId) : undefined;
  const organizations = story.organizationIds
    .map((id) => organizationsById.get(id))
    .filter((org) => org !== undefined);
  const bodyParagraphs = story.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-base text-slate-700">
          <li>
            <Link
              to="/stories"
              className="font-semibold text-teal-900 underline-offset-4 hover:underline"
            >
              All stories
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-slate-950">
            {story.title}
          </li>
        </ol>
      </nav>

      <SampleDataNote dataset={dataset} />

      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-950">
        {story.title}
      </h1>

      <ul
        className="mt-4 flex flex-wrap gap-2"
        aria-label="Story classification"
      >
        <li className={badgeClass}>
          Category: {STORY_CATEGORY_LABELS[story.category]}
        </li>
        <li className={badgeClass}>Published</li>
        <li className={isStale ? staleBadgeClass : badgeClass}>
          Freshness: {freshnessLabel(freshness)}
        </li>
      </ul>

      {isStale ? (
        <p className="mt-4 max-w-prose text-base font-semibold text-amber-900">
          This story is stale: it was last reviewed{" "}
          {formatDate(story.attribution.reviewedAt)} and may be outdated. Verify
          current status at the named source before relying on it.
        </p>
      ) : null}

      <p className="mt-4 text-base text-slate-800">
        Published {formatDate(story.publishedAt)} · Last reviewed{" "}
        {formatDate(story.attribution.reviewedAt)} · Review status:{" "}
        {freshnessLabel(freshness)}
      </p>
      <AttributionLine
        attribution={story.attribution}
        sourcesById={sourcesById}
        now={referenceNow}
        sourceLabel="Editorial source"
      />

      <p className="mt-6 max-w-prose text-lg text-slate-800">{story.summary}</p>
      <div className="mt-4 max-w-prose space-y-4 text-lg text-slate-800">
        {bodyParagraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <section aria-labelledby="related-heading" className="mt-10">
        <h2 id="related-heading" className="text-2xl font-bold text-slate-900">
          Related crisis and organizations
        </h2>
        <RelatedEntities crisis={crisis} organizations={organizations} />
      </section>

      <section aria-labelledby="media-heading" className="mt-10">
        <h2 id="media-heading" className="text-2xl font-bold text-slate-900">
          Media
        </h2>
        <MediaReferences
          mediaReferences={story.mediaReferences}
          storyTitle={story.title}
        />
      </section>

      <section aria-labelledby="editorial-heading" className="mt-10">
        <h2
          id="editorial-heading"
          className="text-2xl font-bold text-slate-900"
        >
          Editorial standards
        </h2>
        <p className="mt-3 max-w-prose text-base text-slate-700">
          This story is presented with dignity: no sensationalist or
          exploitative imagery, no misleading before-and-after comparisons, and
          media only where rights and consent are confirmed. Progress shown here
          does not imply that the related crisis has ended — remaining
          challenges stay visible on the{" "}
          <Link
            to="/impact"
            className="font-semibold text-teal-900 underline-offset-4 hover:underline"
          >
            Humanity in Action
          </Link>{" "}
          page.
        </p>
      </section>
    </article>
  );
}
