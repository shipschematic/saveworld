import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PageFindControl from "../../components/find/PageFindControl";
import AttributionLine from "../../components/stories/AttributionLine";
import RelatedEntities from "../../components/stories/RelatedEntities";
import SampleDataNote from "../../components/stories/SampleDataNote";
import {
  STORY_CATEGORY_LABELS,
  formatDate,
  freshnessLabel,
} from "../../components/stories/story-labels";
import {
  getAttributionFreshness,
  matchesSearchQuery,
  resolveReferenceInstant,
  sampleDataset,
  type DomainDataset,
  type ReferenceInstantInput,
  type Story,
} from "../../domain";

/**
 * Stories listing (ticket 10, spec §§3.8, 4.4H, 4.5, 4.13).
 *
 * Only `published` stories are listed — drafts and withdrawn stories
 * never appear. Cards are typographic only: no crisis imagery is
 * rendered here, so nothing exploitative can be shown. Every card
 * carries category, editorial source, publication/review dates and
 * freshness, plus links onward to the related crisis and organizations.
 */

const badgeClass =
  "inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800";
const staleBadgeClass =
  "inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900";

export default function StoriesPage({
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
  const crisesById = useMemo(
    () => new Map(dataset.crises.map((c) => [c.id, c])),
    [dataset]
  );
  const organizationsById = useMemo(
    () => new Map(dataset.organizations.map((o) => [o.id, o])),
    [dataset]
  );

  const publishedStories = dataset.stories
    .filter((story) => story.publicationStatus === "published")
    .sort(
      (a, b) =>
        Date.parse(b.publishedAt ?? b.attribution.publishedAt) -
        Date.parse(a.publishedAt ?? a.attribution.publishedAt)
    );

  // Page-local find (ticket 36): filters the published stories already
  // listed, in place, reusing the #30 matching semantics read-only.
  // Published-only is unchanged — drafts/withdrawn are never searched
  // or listed — and order is preserved (filter, never re-rank).
  const [findQuery, setFindQuery] = useState("");
  const findActive = findQuery.trim().length > 0;

  function storyFindFields(story: Story): string[] {
    const crisis = story.crisisId ? crisesById.get(story.crisisId) : undefined;
    return [
      story.title,
      story.summary,
      story.body,
      STORY_CATEGORY_LABELS[story.category],
      story.category,
      crisis?.name ?? "",
      ...story.organizationIds.map(
        (id) => organizationsById.get(id)?.name ?? id
      ),
      ...story.attribution.sourceIds.map(
        (id) => sourcesById.get(id)?.name ?? id
      ),
    ];
  }

  const visibleStories = findActive
    ? publishedStories.filter((story) =>
        matchesSearchQuery(storyFindFields(story), findQuery)
      )
    : publishedStories;

  return (
    <div>
      <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
        Stories
      </h1>
      <p className="mt-4 max-w-prose text-lg text-slate-700">
        Humanitarian response, recovery and resilience stories — including
        progress and remaining challenges, so affected communities are not
        represented only through suffering. See also{" "}
        <Link
          to="/impact"
          className="font-semibold text-teal-900 underline-offset-4 hover:underline"
        >
          Humanity in Action
        </Link>{" "}
        for reported results and their evidence.
      </p>

      <SampleDataNote dataset={dataset} />

      {publishedStories.length > 0 ? (
        <PageFindControl
          id="stories-find"
          label="Find within listed stories"
          placeholder="Story title, summary, crisis or organization"
          query={findQuery}
          onQueryChange={setFindQuery}
          statusText={
            findActive
              ? `${visibleStories.length} of ${publishedStories.length} published stories shown`
              : null
          }
        />
      ) : null}

      {publishedStories.length === 0 ? (
        <section aria-labelledby="no-stories-heading" className="py-10">
          <h2
            id="no-stories-heading"
            className="text-2xl font-bold text-slate-900"
          >
            No published stories yet
          </h2>
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No published stories are listed in this dataset yet. Absence of a
            story here is unknown, not evidence that nothing has happened.
          </p>
          <p className="mt-4">
            <Link
              to="/impact"
              className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
            >
              Humanity in Action
            </Link>
          </p>
        </section>
      ) : visibleStories.length === 0 ? (
        <section aria-labelledby="no-stories-match-heading" className="py-10">
          <h2
            id="no-stories-match-heading"
            className="text-2xl font-bold text-slate-900"
          >
            No published stories match your find
          </h2>
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No listed published stories match “{findQuery.trim()}”. This only
            means no listed record matches those terms in this dataset — it does
            not mean nothing has happened, and it is not evidence that there is
            no need. Try different terms or clear the find.
          </p>
        </section>
      ) : (
        <ul className="mt-8 space-y-6">
          {visibleStories.map((story) => {
            const freshness = getAttributionFreshness(
              story.attribution,
              referenceNow
            );
            const isStale = freshness === "stale";
            const crisis = story.crisisId
              ? crisesById.get(story.crisisId)
              : undefined;
            const organizations = story.organizationIds
              .map((id) => organizationsById.get(id))
              .filter((org) => org !== undefined);
            return (
              <li
                key={story.id}
                className="rounded-md border border-slate-200 px-5 py-4"
              >
                <article aria-labelledby={`story-${story.id}-title`}>
                  <h2
                    id={`story-${story.id}-title`}
                    className="text-2xl font-bold text-slate-900"
                  >
                    <Link
                      to={`/stories/${story.slug}`}
                      className="text-teal-900 underline-offset-4 hover:underline"
                    >
                      {story.title}
                    </Link>
                  </h2>
                  <p className="mt-2 max-w-prose text-base text-slate-800">
                    {story.summary}
                  </p>
                  <ul
                    className="mt-3 flex flex-wrap gap-2"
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
                    <p className="mt-3 max-w-prose text-base font-semibold text-amber-900">
                      This story is stale: it was last reviewed{" "}
                      {formatDate(story.attribution.reviewedAt)} and may be
                      outdated. Verify current status at the named source before
                      relying on it.
                    </p>
                  ) : null}
                  <p className="mt-3 text-base text-slate-800">
                    Published {formatDate(story.publishedAt)}
                  </p>
                  <RelatedEntities
                    crisis={crisis}
                    organizations={organizations}
                  />
                  <AttributionLine
                    attribution={story.attribution}
                    sourcesById={sourcesById}
                    now={referenceNow}
                    sourceLabel="Editorial source"
                  />
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
