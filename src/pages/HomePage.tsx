import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  getAttributionFreshness,
  resolveReferenceInstant,
  sampleDataset,
} from "../domain";
import type {
  Attribution,
  DomainDataset,
  ReferenceInstantInput,
} from "../domain";
import { affectedPeopleText, freshnessText } from "./crises/CrisisCard";
import { CautionNote, Reveal } from "../components/primitives/Primitives";
import { EmptyState } from "../components/states/States";
import {
  dataTextClass,
  eyebrowClass,
  heroTitleClass,
  inlineLinkClass,
  primaryButtonClass,
  secondaryButtonClass,
  sectionTitleClass,
  staleTextClass,
  subsectionTitleClass,
} from "../components/primitives/typography";
import {
  CATEGORY_LABELS,
  REGION_LABELS,
  STATUS_LABELS,
  capitalize,
  formatDate,
} from "./crises/labels";

const steps = [
  {
    label: "Discover",
    text: "Find crises, needs and organizations from sourced records.",
  },
  {
    label: "Understand",
    text: "Read what is known, what is uncertain, and when it was reviewed.",
  },
  {
    label: "Match",
    text: "Compare needs with organizations and contribution opportunities.",
  },
  {
    label: "Act",
    text: "Give money, time, skills or resources through official channels.",
  },
  {
    label: "Measure",
    text: "See reported results with their verification status attached.",
  },
] as const;

const exploreLinks = [
  {
    to: "/explore",
    title: "Explore",
    text: "Open the operational crisis explorer.",
  },
  {
    to: "/crises",
    title: "Crises",
    text: "Browse the crisis directory.",
  },
  {
    to: "/needs",
    title: "Needs",
    text: "See needs and opportunity gaps.",
  },
  {
    to: "/organizations",
    title: "Organizations",
    text: "Find trustworthy organizations.",
  },
  {
    to: "/opportunities",
    title: "Opportunities",
    text: "Discover ways to contribute time and skills.",
  },
  {
    to: "/donate",
    title: "Donate",
    text: "Find official donation destinations run by organizations.",
  },
  {
    to: "/stories",
    title: "Stories",
    text: "Read stories with sources and attribution.",
  },
  {
    to: "/impact",
    title: "Impact",
    text: "See how assistance and outcomes are measured.",
  },
] as const;

function freshnessInfo(
  attribution: Attribution,
  referenceNow: Date
): { line: string; stale: string | null } {
  const status = getAttributionFreshness(attribution, referenceNow);
  const line = attribution.reviewedAt
    ? freshnessText(status, attribution.reviewedAt)
    : "Last reviewed date unknown · Freshness unknown";
  const stale =
    status === "stale" && attribution.reviewedAt
      ? `This record is stale: it was last reviewed ${formatDate(
          attribution.reviewedAt
        )} and may be outdated. Verify current status at the named source before relying on it.`
      : null;
  return { line, stale };
}

function SectionHeading({
  id,
  eyebrow,
  title,
  aside,
}: {
  id: string;
  eyebrow: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className={eyebrowClass}>{eyebrow}</p>
        <h2 id={id} className={`${sectionTitleClass} mt-2`}>
          {title}
        </h2>
      </div>
      {aside}
    </div>
  );
}

/**
 * Homepage global entry surface. One value proposition, one short band of
 * sourced crisis records, the globe teaser, the five-step journey, and one
 * methodology note. Every selection is deterministic, sample-labelled and
 * freshness-aware; it is never presented as comprehensive or live coverage,
 * and no headline counter is derived from the sample.
 */
export default function HomePage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceNow = resolveReferenceInstant(now);

  const sourcesById = new Map(dataset.sources.map((s) => [s.id, s]));

  function sourceNames(attribution: Attribution): string {
    if (attribution.sourceIds.length === 0)
      return "No source recorded in this dataset";
    return attribution.sourceIds
      .map((id) => sourcesById.get(id)?.name ?? id)
      .join(", ");
  }

  const selectedCrises = dataset.crises
    .filter((crisis) => crisis.publicationStatus === "published")
    .slice(0, 3);

  const hasStoryOrImpact =
    dataset.stories.some((story) => story.publicationStatus === "published") ||
    dataset.impactRecords.length > 0;

  return (
    <article className="pb-4">
      <Reveal>
        <section aria-labelledby="home-title">
          <h1 id="home-title" className={heroTitleClass}>
            <span className="eyebrow block text-muted">SAVE THE WORLD</span>
            <span className="mt-4 block max-w-[16ch]">
              Know where help is needed. Then act.
            </span>
          </h1>
          <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-body">
            A humanitarian intelligence and action platform: discover
            emergencies, understand needs, find trustworthy organizations, and
            contribute money, time, skills or resources through official
            channels.
          </p>
          <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-body-strong">
            It is not a donation processor: SAVE THE WORLD never collects
            payments, and contributions always go to the organization’s own
            official destination.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/crises" className={primaryButtonClass}>
              Browse crises
            </Link>
            <a href="#methodology" className={secondaryButtonClass}>
              How records are labelled
            </a>
          </div>
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="data-num">Sample dataset</span>
            <span aria-hidden="true">·</span>
            <span className="data-num">
              Captured {formatDate(dataset.capturedAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span>No account, no WebGL required</span>
          </p>
        </section>
      </Reveal>

      <Reveal index={1}>
        <section
          aria-labelledby="home-crises"
          className="mt-section border-t border-line pt-8"
        >
          <SectionHeading
            id="home-crises"
            eyebrow="From the dataset"
            title="Crises in view"
            aside={
              <Link to="/crises" className={inlineLinkClass}>
                All crises
              </Link>
            }
          />
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
            A limited selection in dataset order. It is not a ranking, and it is
            not a measure of how much any crisis needs.
          </p>
          {selectedCrises.length === 0 ? (
            <EmptyState
              title="No published crisis records are included in this homepage selection."
              description="The directory still lists every published record in the dataset."
              actions={
                <Link to="/crises" className={inlineLinkClass}>
                  Browse the crisis directory
                </Link>
              }
            />
          ) : (
            <ul className="mt-6 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {selectedCrises.map((crisis) => {
                const freshness = freshnessInfo(
                  crisis.attribution,
                  referenceNow
                );
                return (
                  <li
                    key={crisis.id}
                    className="flex flex-col bg-surface p-5 transition-colors hover:bg-surface-sunken"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="eyebrow">
                        {CATEGORY_LABELS[crisis.category]}
                      </span>
                      <span className="data-num text-meta text-muted">
                        {capitalize(STATUS_LABELS[crisis.status])}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-lg leading-snug font-medium text-ink">
                      <Link
                        to={`/crises/${crisis.slug}`}
                        className="underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        {crisis.name}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-body">
                      {crisis.description}
                    </p>
                    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-3 text-xs">
                      <dt className="text-muted">Region</dt>
                      <dd className="text-body-strong">
                        {crisis.regionIds
                          .map((regionId) => REGION_LABELS[regionId])
                          .join(", ")}
                      </dd>
                      <dt className="text-muted">Severity</dt>
                      <dd className="text-body-strong">
                        {capitalize(crisis.severity.level)}
                      </dd>
                      <dt className="text-muted">Sources</dt>
                      <dd className="text-body-strong">
                        {sourceNames(crisis.attribution)}
                      </dd>
                    </dl>
                    <p className="mt-3 text-xs font-medium text-ink">
                      {affectedPeopleText(crisis)}
                    </p>
                    <p className={`mt-1 ${dataTextClass}`}>
                      <span className="text-muted">Freshness:</span>{" "}
                      {freshness.line}
                    </p>
                    {freshness.stale ? (
                      <p className={staleTextClass}>{freshness.stale}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </Reveal>

      <Reveal index={2}>
        <section
          aria-labelledby="home-globe"
          className="mt-section grid items-center gap-8 border-t border-line pt-8 lg:grid-cols-[1.15fr_0.85fr]"
        >
          <div>
            <p className={eyebrowClass}>Operational view</p>
            <h2 id="home-globe" className={`${sectionTitleClass} mt-2`}>
              One globe, every sourced record
            </h2>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-body">
              The explorer places crises, needs and organizations on a global
              view. It works without WebGL: the globe is an enhancement, never a
              requirement for reading or acting.
            </p>
            <Link to="/explore" className={`${primaryButtonClass} mt-6`}>
              See the globe
            </Link>
          </div>
          <div
            aria-hidden="true"
            className="relative mx-auto grid aspect-square w-full max-w-72 place-items-center rounded-full border border-line bg-surface-raised"
          >
            <div className="absolute inset-[14%] rounded-full border border-line-strong" />
            <div className="absolute inset-[30%] rounded-full border border-line" />
            <div className="absolute inset-x-[14%] top-1/2 h-px bg-line-strong" />
            <div className="absolute inset-y-[14%] left-1/2 w-px bg-line-strong" />
            <span className="absolute top-[22%] left-[26%] size-2 rounded-full bg-primary" />
            <span className="absolute top-[48%] right-[24%] size-2 rounded-full bg-attention-border" />
            <span className="absolute bottom-[24%] left-[44%] size-2 rounded-full bg-verified-border" />
            <span className="absolute right-[36%] bottom-[38%] size-1.5 rounded-full bg-muted" />
            <span className="eyebrow text-center">Sample positions</span>
          </div>
        </section>
      </Reveal>

      <Reveal index={3}>
        <section
          aria-labelledby="home-how"
          className="mt-section border-t border-line pt-8"
        >
          <SectionHeading
            id="home-how"
            eyebrow="How it works"
            title="Five steps, one loop"
          />
          <ol className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((step, index) => (
              <li key={step.label} className="border-t border-ink pt-3">
                <span className="data-num text-xs text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className={`${subsectionTitleClass} mt-1`}>{step.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-body">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </Reveal>

      <Reveal index={4}>
        <section
          id="methodology"
          aria-labelledby="home-methodology"
          className="mt-section scroll-mt-32 border-t border-line pt-8"
        >
          <SectionHeading
            id="home-methodology"
            eyebrow="Trust and methodology"
            title="What the labels mean"
            aside={
              <Link to="/methodology" className={inlineLinkClass}>
                Full methodology
              </Link>
            }
          />
          <div className="mt-5 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
            <CautionNote>
              {dataset.label} This homepage shows a limited selection of
              records, not comprehensive coverage, and it is not live
              information. Freshness is assessed from each record’s
              last-reviewed date at the current reference instant; the dataset
              capture date is provenance only. Missing values are shown as
              unknown, never as zero, and never as absence of need.
            </CautionNote>
            <dl className="grid gap-3 text-sm">
              <div className="border-t border-line pt-2">
                <dt className="font-medium text-ink">Trust is not relevance</dt>
                <dd className="mt-0.5 text-body">
                  A verified organization can be unrelated to a crisis. Trust
                  and crisis relevance are separate labels.
                </dd>
              </div>
              <div className="border-t border-line pt-2">
                <dt className="font-medium text-ink">
                  Requested, pledged, received, delivered
                </dt>
                <dd className="mt-0.5 text-body">
                  These are distinct. A pledge is never presented as delivered
                  aid, and a click is never presented as aid delivered.
                </dd>
              </div>
              <div className="border-t border-line pt-2">
                <dt className="font-medium text-ink">No paid verification</dt>
                <dd className="mt-0.5 text-body">
                  No organization can buy verification or a favourable ranking.
                  Unverified organizations are never shown as trusted donation
                  destinations.
                </dd>
              </div>
            </dl>
          </div>
          {hasStoryOrImpact ? (
            <p className="mt-5 text-sm text-muted">
              The dataset also holds published stories and impact records. They
              keep their own sources and verification status.
            </p>
          ) : null}
        </section>
      </Reveal>

      <Reveal index={5}>
        <section
          aria-labelledby="home-pathways"
          className="mt-section border-t border-line pt-8"
        >
          <SectionHeading
            id="home-pathways"
            eyebrow="Directory"
            title="Every pathway"
          />
          <ul className="mt-5 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {exploreLinks.map((link) => (
              <li key={link.to} className="bg-surface-raised p-4">
                <Link
                  to={link.to}
                  className="group flex items-center justify-between gap-2 text-sm font-medium text-ink underline-offset-4 transition-colors hover:text-primary-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {link.title}
                  <span
                    aria-hidden="true"
                    className="text-muted transition-transform group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </Link>
                <p className="mt-1 text-xs leading-relaxed text-body">
                  {link.text}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>
    </article>
  );
}
