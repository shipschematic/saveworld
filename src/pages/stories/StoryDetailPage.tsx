import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import AttributionLine from "../../components/stories/AttributionLine";
import MediaReferences from "../../components/stories/MediaReferences";
import RelatedEntities from "../../components/stories/RelatedEntities";
import SampleDataNote from "../../components/stories/SampleDataNote";
import { statusBadgeClass } from "../../components/primitives/status-styles";
import {
  eyebrowClass,
  inlineLinkClass,
  leadTextClass,
  metaTextClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  sectionTitleClass,
} from "../../components/primitives/typography";
import {
  STORY_CATEGORY_LABELS,
  formatDate,
  freshnessLabel,
} from "../../components/stories/story-labels";
import {
  getAttributionFreshness,
  resolveReferenceInstant,
  sampleDataset,
  type DomainDataset,
  type ReferenceInstantInput,
} from "../../domain";

/**
 * Individual story (ticket 10, spec §§4.5, 4.6 Story, 4.12, 4.13).
 *
 * Reachable at a stable `/stories/:slug` link without any account or
 * interactive prerequisite. Only `published` stories render — draft and
 * withdrawn slugs get the same not-found state as unknown slugs, with
 * no title or body leakage. Media goes through the rights/consent gate
 * in MediaReferences; editorial source, publication date and review
 * status (freshness as of the unified reference instant) are always shown.
 */

const badgeClass = statusBadgeClass("neutral", "soft");
const staleBadgeClass = statusBadgeClass("stale", "soft");

const CONTENTS = [
  { href: "#story-lead", label: "Story" },
  { href: "#related-heading", label: "Related crisis and organizations" },
  { href: "#media-heading", label: "Media" },
  { href: "#editorial-heading", label: "Editorial standards" },
] as const;

export default function StoryDetailPage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const { slug } = useParams();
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

  const story = dataset.stories.find(
    (s) => s.slug === slug && s.publicationStatus === "published"
  );

  if (!story) {
    return (
      <div className="pb-16">
        <p className={eyebrowClass}>Stories</p>
        <h1 className={`${pageTitleClass} mt-3`}>Story not found</h1>
        <p className="mt-4 max-w-prose text-base text-body">
          No published story matches “{slug ?? ""}”. It may not exist, may not
          be published yet, or the link may be incorrect.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/stories" className={primaryButtonClass}>
            Browse stories
          </Link>
          <Link to="/impact" className={secondaryButtonClass}>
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
    <article className="pb-16">
      <nav aria-label="Breadcrumb" className={metaTextClass}>
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/stories" className="transition-colors hover:text-ink">
              All stories
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {story.title}
          </li>
        </ol>
      </nav>

      <header className="mt-6">
        <p className={eyebrowClass}>
          Story
          <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
          {STORY_CATEGORY_LABELS[story.category]}
        </p>
        <h1 className={`${pageTitleClass} mt-3 text-balance`}>{story.title}</h1>

        <ul
          className="mt-5 flex flex-wrap gap-2"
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

        <p className={`${metaTextClass} mt-4`}>
          Published {formatDate(story.publishedAt)} · Last reviewed{" "}
          {formatDate(story.attribution.reviewedAt)} · Review status:{" "}
          {freshnessLabel(freshness)}
        </p>

        {isStale ? (
          <p
            role="note"
            className="mt-3 max-w-prose text-sm font-medium text-attention-text"
          >
            This story is stale: it was last reviewed{" "}
            {formatDate(story.attribution.reviewedAt)} and may be outdated.
            Verify current status at the named source before relying on it.
          </p>
        ) : null}

        <div className="mt-4 border-t border-line pt-3">
          <AttributionLine
            attribution={story.attribution}
            sourcesById={sourcesById}
            now={referenceNow}
            sourceLabel="Editorial source"
          />
        </div>

        <SampleDataNote dataset={dataset} />
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-16">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="On this page">
            <p className={`${eyebrowClass} text-muted`}>On this page</p>
            <ol className="mt-4 border-l border-line">
              {CONTENTS.map((item, index) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="-ml-px flex min-h-11 items-center gap-3 border-l border-transparent pl-4 text-sm text-muted transition-colors hover:border-ink hover:text-ink"
                  >
                    <span className="data-num text-xs text-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 max-w-[68ch]">
          <p
            id="story-lead"
            className={`${leadTextClass} mt-0 scroll-mt-28 text-pretty`}
          >
            {story.summary}
          </p>
          <div className="mt-6 space-y-5 text-base leading-relaxed text-body">
            {bodyParagraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <section
            aria-labelledby="related-heading"
            className="mt-14 border-t border-line pt-8"
          >
            <h2
              id="related-heading"
              tabIndex={-1}
              className={sectionTitleClass}
            >
              Related crisis and organizations
            </h2>
            <RelatedEntities crisis={crisis} organizations={organizations} />
          </section>

          <section
            aria-labelledby="media-heading"
            className="mt-14 border-t border-line pt-8"
          >
            <h2 id="media-heading" tabIndex={-1} className={sectionTitleClass}>
              Media
            </h2>
            <MediaReferences
              mediaReferences={story.mediaReferences}
              storyTitle={story.title}
            />
          </section>

          <section
            aria-labelledby="editorial-heading"
            className="mt-14 border-t border-line pt-8"
          >
            <h2
              id="editorial-heading"
              tabIndex={-1}
              className={sectionTitleClass}
            >
              Editorial standards
            </h2>
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
              This story is presented with dignity: no sensationalist or
              exploitative imagery, no misleading before-and-after comparisons,
              and media only where rights and consent are confirmed. Progress
              shown here does not imply that the related crisis has ended —
              remaining challenges stay visible on the{" "}
              <Link to="/impact" className={inlineLinkClass}>
                Humanity in Action
              </Link>{" "}
              page.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
