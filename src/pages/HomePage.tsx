import { Link } from "react-router-dom";
import {
  getAttributionFreshnessAtReferenceInstant,
  resolveReferenceInstant,
  sampleDataset,
} from "../domain";
import type {
  Attribution,
  DonationAppeal,
  DomainDataset,
  ImpactRecord,
  ReferenceInstantInput,
} from "../domain";
import {
  IMPACT_CATEGORY_LABELS,
  IMPACT_VERIFICATION_LABELS,
  STORY_CATEGORY_LABELS,
  formatImpactResult,
} from "../components/stories/story-labels";
import { affectedPeopleText, freshnessText } from "./crises/CrisisCard";
import {
  CATEGORY_LABELS,
  REGION_LABELS,
  STATUS_LABELS,
  capitalize,
  formatDate,
} from "./crises/labels";

const steps = ["Discover", "Understand", "Match", "Act", "Measure"] as const;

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

/**
 * Homepage global entry surface (ticket 29, spec §6.6/#17).
 *
 * Surfaces a limited selection of actual dataset records — published
 * crises, needs, active donation appeals, published stories and
 * organization-reported impact records — each with its own
 * sources, confidence and freshness in context. Selection is
 * deterministic (dataset order, stories/impact newest first) and
 * capped per section; it is never presented as comprehensive
 * coverage, and no aggregate headline numbers, live counters or
 * inferred urgency are derived from the sample.
 *
 * Freshness for every record is assessed from its attribution
 * last-reviewed date at the unified reference instant (injectable
 * via `now`, defaulting to the current instant) — the dataset
 * capture date is provenance only, never the freshness reference.
 * Appeals are shown as records only: eligibility and the official
 * external destination are decided on the Donate page, so the
 * homepage renders no external donation CTA.
 */
function humanize(value: string): string {
  const spaced = value.replace(/-/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function timestampOf(iso: string | null | undefined): number {
  const time = Date.parse(iso ?? "");
  return Number.isNaN(time) ? 0 : time;
}

function freshnessInfo(
  attribution: Attribution,
  referenceNow: Date
): { line: string; stale: string | null } {
  const status = getAttributionFreshnessAtReferenceInstant(
    attribution,
    referenceNow
  );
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

const factClass = "mt-1 text-sm text-slate-700";
const staleClass = "mt-2 max-w-prose text-sm font-semibold text-amber-900";
const cardClass = "rounded-lg border border-slate-200 p-5";
const sectionLinkClass =
  "inline-flex min-h-11 items-center font-semibold text-teal-900 underline decoration-2 underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800";

export default function HomePage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceNow = resolveReferenceInstant(now);

  const sourcesById = new Map(dataset.sources.map((s) => [s.id, s]));
  const crisesById = new Map(dataset.crises.map((c) => [c.id, c]));
  const organizationsById = new Map(
    dataset.organizations.map((o) => [o.id, o])
  );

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
  const selectedNeeds = dataset.needs.slice(0, 3);
  const selectedAppeals: DonationAppeal[] = dataset.donationAppeals
    .filter((appeal) => appeal.status === "active")
    .slice(0, 3);
  const selectedStories = dataset.stories
    .filter((story) => story.publicationStatus === "published")
    .sort((a, b) => timestampOf(b.publishedAt) - timestampOf(a.publishedAt))
    .slice(0, 2);
  const selectedImpacts: ImpactRecord[] = [...dataset.impactRecords]
    .sort((a, b) => timestampOf(b.publishedAt) - timestampOf(a.publishedAt))
    .slice(0, 2);

  function fundingRequestedText(appeal: DonationAppeal): string {
    const requested = appeal.funding.requested;
    if (
      requested === null ||
      requested.status === "unknown" ||
      requested.amount === null
    ) {
      return "unknown — not asserted in this sample record (unknown is not zero)";
    }
    return `${requested.amount.toLocaleString("en-GB")} ${requested.currency} (${requested.status})`;
  }

  function quantityText(quantity: {
    value: number | null;
    unit: string | null;
    status: string;
  }): string {
    if (quantity.status === "unknown" || quantity.value === null) {
      return "unknown — not asserted in this sample record (unknown is not zero)";
    }
    const unit = quantity.unit ? ` ${quantity.unit}` : "";
    return `${quantity.value.toLocaleString("en-GB")}${unit} (${quantity.status})`;
  }

  function impactVerificationNote(record: ImpactRecord): string {
    const organizationName =
      organizationsById.get(record.organizationId)?.name ??
      record.organizationId;
    switch (record.verificationStatus) {
      case "independently-verified":
        return record.evidenceIds.length > 0
          ? "Confirmed by the evidence references shown below."
          : "Labelled independently verified in this dataset, but no evidence references are recorded — treat with caution.";
      case "organization-reported":
        return `${organizationName} reported this result itself — it is not verified by an independent source.`;
      case "unverified":
        return "This result is unverified in this dataset.";
    }
  }

  return (
    <div>
      <h1 className="max-w-3xl text-5xl font-extrabold tracking-tight text-slate-950">
        SAVE THE WORLD
      </h1>
      <p className="mt-4 text-2xl text-teal-900">
        The world needs help. You can make a difference.
      </p>
      <p className="mt-6 max-w-prose text-lg text-slate-700">
        SAVE THE WORLD is a global humanitarian intelligence and action
        platform. It helps people discover humanitarian emergencies, understand
        needs, find trustworthy organizations, and contribute money, time,
        skills, or resources through official organizational channels.
      </p>

      <ol
        aria-label="How SAVE THE WORLD works"
        className="mt-8 flex flex-wrap gap-2"
      >
        {steps.map((step) => (
          <li
            key={step}
            className="rounded-full bg-teal-950 px-4 py-2 text-base font-semibold text-white"
          >
            {step}
          </li>
        ))}
      </ol>

      <section aria-labelledby="homepage-selections" className="mt-12">
        <h2
          id="homepage-selections"
          className="text-3xl font-bold text-slate-950"
        >
          A limited selection from this dataset
        </h2>
        <p className="mt-3 max-w-prose text-base text-slate-700">
          This homepage shows a limited selection of records from the current
          dataset. It is not comprehensive coverage of crises worldwide and it
          is not live information. Records not shown here are simply not part of
          this selection. Missing or unknown information is shown as unknown —
          never as zero, and never as absence of need.
        </p>
        {dataset.kind === "sample" ? (
          <p
            role="note"
            className="mt-4 max-w-prose rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-slate-800"
          >
            {dataset.label} Dataset captured {formatDate(dataset.capturedAt)} —
            the capture date is provenance only, not the freshness reference.
            Freshness is assessed from each record&apos;s last-reviewed date at
            the current reference instant.
          </p>
        ) : null}

        <h3 className="mt-8 text-2xl font-bold text-slate-950">
          Crisis selection
        </h3>
        {selectedCrises.length === 0 ? (
          <p className="mt-2 max-w-prose text-base text-slate-700">
            No published crisis records are included in this homepage selection.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {selectedCrises.map((crisis) => {
              const freshness = freshnessInfo(crisis.attribution, referenceNow);
              return (
                <li key={crisis.id} className={cardClass}>
                  <article>
                    <h4 className="text-xl font-bold text-slate-950">
                      <Link
                        to={`/crises/${crisis.slug}`}
                        className="underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                      >
                        {crisis.name}
                      </Link>
                    </h4>
                    <p className="mt-2 text-base text-slate-700">
                      {crisis.description}
                    </p>
                    <p className={factClass}>
                      {`Status: ${STATUS_LABELS[crisis.status]} · ${CATEGORY_LABELS[crisis.category]} · ${crisis.regionIds.map((r) => REGION_LABELS[r]).join(", ")}`}
                    </p>
                    <p className={factClass}>
                      {`Freshness: ${freshness.line}`}
                    </p>
                    {freshness.stale ? (
                      <p className={staleClass}>{freshness.stale}</p>
                    ) : null}
                    <p className={factClass}>
                      {`Sources: ${sourceNames(crisis.attribution)}`}
                    </p>
                    <p className={factClass}>
                      {`Confidence: ${capitalize(crisis.attribution.confidence)} confidence`}
                    </p>
                    <p className={factClass}>{affectedPeopleText(crisis)}</p>
                    <Link
                      to={`/crises/${crisis.slug}`}
                      className={sectionLinkClass}
                    >
                      View crisis profile
                    </Link>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/crises" className={sectionLinkClass}>
          View all crises
        </Link>

        <h3 className="mt-8 text-2xl font-bold text-slate-950">
          Need selection
        </h3>
        {selectedNeeds.length === 0 ? (
          <p className="mt-2 max-w-prose text-base text-slate-700">
            No need records are included in this homepage selection.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {selectedNeeds.map((need) => {
              const freshness = freshnessInfo(need.attribution, referenceNow);
              const crisisName =
                crisesById.get(need.crisisId)?.name ?? need.crisisId;
              const coverage = need.documentedResponse.coverageStatus;
              return (
                <li key={need.id} className={cardClass}>
                  <article>
                    <h4 className="text-xl font-bold text-slate-950">
                      {`${humanize(need.category)} — ${crisisName}`}
                    </h4>
                    <p className="mt-2 text-base text-slate-700">
                      {need.description}
                    </p>
                    <p className={factClass}>{`Crisis: ${crisisName}`}</p>
                    <p className={factClass}>
                      {`Geographic scope: ${need.geographicScope}`}
                    </p>
                    <p className={factClass}>
                      {`Reported quantity: ${quantityText(need.reportedQuantity)}`}
                    </p>
                    <p className={factClass}>
                      {coverage === "unknown"
                        ? `Documented response coverage: ${humanize(coverage)} — unknown is not absence of response`
                        : `Documented response coverage: ${humanize(coverage)}`}
                    </p>
                    <p className={factClass}>
                      {`Freshness: ${freshness.line}`}
                    </p>
                    {freshness.stale ? (
                      <p className={staleClass}>{freshness.stale}</p>
                    ) : null}
                    <p
                      className={factClass}
                    >{`Sources: ${sourceNames(need.attribution)}`}</p>
                    <p className={factClass}>
                      {`Confidence: ${capitalize(need.attribution.confidence)} confidence`}
                    </p>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/needs" className={sectionLinkClass}>
          View all needs
        </Link>

        <h3 className="mt-8 text-2xl font-bold text-slate-950">
          Donation appeal selection
        </h3>
        <p className="mt-2 max-w-prose text-base text-slate-700">
          SAVE THE WORLD never collects donations or payment information.
          Eligibility and each organization&apos;s official destination are
          decided on the Donate page; appeals below are shown as records only.
        </p>
        {selectedAppeals.length === 0 ? (
          <p className="mt-2 max-w-prose text-base text-slate-700">
            No active appeal records are included in this homepage selection.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {selectedAppeals.map((appeal) => {
              const freshness = freshnessInfo(appeal.attribution, referenceNow);
              const organizationName =
                organizationsById.get(appeal.organizationId)?.name ??
                appeal.organizationId;
              const crisisName = appeal.crisisId
                ? (crisesById.get(appeal.crisisId)?.name ?? appeal.crisisId)
                : null;
              return (
                <li key={appeal.id} className={cardClass}>
                  <article>
                    <h4 className="text-xl font-bold text-slate-950">
                      {appeal.title}
                    </h4>
                    <p className="mt-2 text-base text-slate-700">
                      {appeal.description}
                    </p>
                    <p
                      className={factClass}
                    >{`Organization: ${organizationName}`}</p>
                    {crisisName ? (
                      <p className={factClass}>{`Crisis: ${crisisName}`}</p>
                    ) : null}
                    <p
                      className={factClass}
                    >{`Appeal status: ${capitalize(appeal.status)}`}</p>
                    <p className={factClass}>
                      {`Destination verification: ${capitalize(appeal.destinationVerificationStatus)}`}
                    </p>
                    <p className={factClass}>
                      {`Destination last checked: ${
                        appeal.destinationLastCheckedAt
                          ? formatDate(appeal.destinationLastCheckedAt)
                          : "not checked — no last-checked date recorded"
                      }`}
                    </p>
                    <p className={factClass}>
                      {`Funding requested: ${fundingRequestedText(appeal)}`}
                    </p>
                    <p className={factClass}>
                      {`Freshness: ${freshness.line}`}
                    </p>
                    {freshness.stale ? (
                      <p className={staleClass}>{freshness.stale}</p>
                    ) : null}
                    <p
                      className={factClass}
                    >{`Sources: ${sourceNames(appeal.attribution)}`}</p>
                    <p className={factClass}>
                      {`Confidence: ${capitalize(appeal.attribution.confidence)} confidence`}
                    </p>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/donate" className={sectionLinkClass}>
          View donation appeals
        </Link>

        <h3 className="mt-8 text-2xl font-bold text-slate-950">
          Story selection
        </h3>
        {selectedStories.length === 0 ? (
          <p className="mt-2 max-w-prose text-base text-slate-700">
            No published story records are included in this homepage selection.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {selectedStories.map((story) => {
              const freshness = freshnessInfo(story.attribution, referenceNow);
              return (
                <li key={story.id} className={cardClass}>
                  <article>
                    <h4 className="text-xl font-bold text-slate-950">
                      <Link
                        to={`/stories/${story.slug}`}
                        className="underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
                      >
                        {story.title}
                      </Link>
                    </h4>
                    <p className="mt-2 text-base text-slate-700">
                      {story.summary}
                    </p>
                    <p
                      className={factClass}
                    >{`Category: ${STORY_CATEGORY_LABELS[story.category]}`}</p>
                    <p
                      className={factClass}
                    >{`Publication status: Published`}</p>
                    <p className={factClass}>
                      {`Published: ${story.publishedAt ? formatDate(story.publishedAt) : "publication date not recorded"}`}
                    </p>
                    <p className={factClass}>
                      {`Freshness: ${freshness.line}`}
                    </p>
                    {freshness.stale ? (
                      <p className={staleClass}>{freshness.stale}</p>
                    ) : null}
                    <p
                      className={factClass}
                    >{`Sources: ${sourceNames(story.attribution)}`}</p>
                    <p className={factClass}>
                      {`Confidence: ${capitalize(story.attribution.confidence)} confidence`}
                    </p>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/stories" className={sectionLinkClass}>
          View all stories
        </Link>

        <h3 className="mt-8 text-2xl font-bold text-slate-950">
          Impact selection
        </h3>
        {selectedImpacts.length === 0 ? (
          <p className="mt-2 max-w-prose text-base text-slate-700">
            No impact records are included in this homepage selection.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {selectedImpacts.map((record) => {
              const freshness = freshnessInfo(record.attribution, referenceNow);
              const organizationName =
                organizationsById.get(record.organizationId)?.name ??
                record.organizationId;
              const crisisName = record.crisisId
                ? (crisesById.get(record.crisisId)?.name ?? record.crisisId)
                : null;
              return (
                <li key={record.id} className={cardClass}>
                  <article>
                    <h4 className="text-xl font-bold text-slate-950">
                      {record.programmeName}
                    </h4>
                    <p className="mt-2 text-base text-slate-700">
                      {impactVerificationNote(record)}
                    </p>
                    <p
                      className={factClass}
                    >{`Category: ${IMPACT_CATEGORY_LABELS[record.category]}`}</p>
                    <p className={factClass}>
                      {`Verification: ${IMPACT_VERIFICATION_LABELS[record.verificationStatus]}`}
                    </p>
                    <p className={factClass}>
                      {`Reported result: ${formatImpactResult(record.result)}`}
                    </p>
                    <p
                      className={factClass}
                    >{`Reported by: ${organizationName}`}</p>
                    {crisisName ? (
                      <p className={factClass}>{`Crisis: ${crisisName}`}</p>
                    ) : null}
                    <p className={factClass}>
                      {`Reporting period: ${formatDate(record.reportingPeriod.startsAt)} – ${formatDate(record.reportingPeriod.endsAt)}`}
                    </p>
                    <p className={factClass}>
                      {`Published: ${formatDate(record.publishedAt)}`}
                    </p>
                    <p className={factClass}>
                      {record.evidenceIds.length === 0
                        ? "Evidence references recorded: none in this sample record"
                        : `Evidence references recorded: ${record.evidenceIds.length}`}
                    </p>
                    <p className={factClass}>
                      {`Freshness: ${freshness.line}`}
                    </p>
                    {freshness.stale ? (
                      <p className={staleClass}>{freshness.stale}</p>
                    ) : null}
                    <p
                      className={factClass}
                    >{`Sources: ${sourceNames(record.attribution)}`}</p>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/impact" className={sectionLinkClass}>
          View all impact records
        </Link>
      </section>

      <section aria-labelledby="start-exploring" className="mt-12">
        <h2 id="start-exploring" className="text-3xl font-bold text-slate-950">
          Start exploring
        </h2>
        <p className="mt-3 max-w-prose text-base text-slate-700">
          No account is needed to discover humanitarian information, and the
          shell remains usable without WebGL or advanced graphics.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {exploreLinks.map((link) => (
            <li
              key={link.to}
              className="rounded-lg border border-slate-200 p-5"
            >
              <Link
                to={link.to}
                className="rounded-md text-xl font-bold text-teal-900 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
              >
                {link.title}
              </Link>
              <p className="mt-2 text-base text-slate-700">{link.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
