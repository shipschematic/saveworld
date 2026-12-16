import { Link } from "react-router-dom";
import {
  CautionNote,
  ContentsNav,
} from "../../components/primitives/Primitives";
import { sampleDataset } from "../../domain";
import type { DomainDataset } from "../../domain";
import { formatDate } from "../../components/organizations/organization-labels";
import {
  bodyClass,
  inlineLinkClass,
  leadClass,
  pageHeadingClass,
  sectionHeadingClass,
} from "./transparency-labels";

/**
 * About (spec §2.5 product principles, route table §4.5).
 * Every claim below mirrors spec.md; commitments mirror AGENTS.md hard
 * constraints. No invented policies, dates, or contacts.
 */
const PRINCIPLES: Array<[string, string]> = [
  [
    "Humanity first",
    "Affected people must be represented with dignity. There is no exploitative imagery and no gamified suffering.",
  ],
  [
    "Evidence before engagement",
    "Accuracy matters more than clicks, traffic, or virality.",
  ],
  [
    "Trust before recommendations",
    "Unverified organizations must not be presented as trusted donation destinations.",
  ],
  [
    "Local organizations matter",
    "Local operational capacity must be discoverable, and local organizations are eligible for the same discovery and recommendation processes as international organizations.",
  ],
  [
    "Action over information overload",
    "Every important crisis page should provide meaningful next steps: money, time, skills, or resources through official organizational channels.",
  ],
  [
    "Transparency over artificial precision",
    "Uncertainty and missing information must be visible. Incomplete information is shown as incomplete, never dressed up as precise.",
  ],
  [
    "No exploitation",
    "Crises are never turned into entertainment, and suffering is never gamified.",
  ],
  [
    "No commercial influence over trust",
    "No organization can buy verification or a favourable ranking. Verification and rankings cannot be purchased.",
  ],
  [
    "No false impact claims",
    "Clicks, pledges, and donations must not be presented as aid delivered or lives saved. Funds requested, pledged, received, and assistance delivered are kept distinct.",
  ],
  [
    "Sustainable growth",
    "Coverage begins with credible, sourced information and expands only as data quality and verification capacity improve. Comprehensive global coverage is not claimed until the data supports it.",
  ],
];

export default function AboutPage({
  dataset = sampleDataset,
}: {
  dataset?: DomainDataset;
}) {
  return (
    <div>
      <h1 className={pageHeadingClass}>About SAVE THE WORLD</h1>
      <p className={leadClass}>
        SAVE THE WORLD is a global humanitarian intelligence and action
        platform. It helps people discover humanitarian emergencies, understand
        needs, find trustworthy organizations, and contribute money, time,
        skills, or resources through official organizational channels.
      </p>
      <p className={bodyClass}>
        The core journey is DISCOVER, UNDERSTAND, MATCH, ACT, MEASURE. Public
        discovery works without an account and without WebGL or other advanced
        graphics.
      </p>

      {dataset.kind === "sample" ? (
        <CautionNote className="mt-6 max-w-prose">
          {dataset.label} This dataset was captured on{" "}
          {formatDate(dataset.capturedAt)}. It is sample data, not live crisis
          information, and figures must be verified at each named source. See{" "}
          <Link to="/sources" className={inlineLinkClass}>
            Sources
          </Link>{" "}
          for the registry behind this dataset.
        </CautionNote>
      ) : null}

      <ContentsNav
        items={[
          { id: "mission-heading", label: "Mission" },
          { id: "principles-heading", label: "Product principles" },
          {
            id: "commitments-heading",
            label: "Commitments you can hold us to",
          },
        ]}
      />

      <section aria-labelledby="mission-heading" className="mt-10">
        <h2 id="mission-heading" className={sectionHeadingClass}>
          Mission
        </h2>
        <p className={bodyClass}>
          Help people discover humanitarian emergencies, understand needs, find
          trustworthy organizations, and contribute through official
          organizational channels — so that attention can move from awareness to
          verified action. Lesser-publicized crises remain discoverable: media
          attention does not decide which emergencies receive visibility, and
          low reporting volume is never treated as low humanitarian need.
        </p>
        <p className={bodyClass}>
          Start with the{" "}
          <Link to="/crises" className={inlineLinkClass}>
            crisis directory
          </Link>
          , browse{" "}
          <Link to="/organizations" className={inlineLinkClass}>
            organizations
          </Link>
          , or go straight to{" "}
          <Link to="/donate" className={inlineLinkClass}>
            donation appeals
          </Link>{" "}
          and{" "}
          <Link to="/opportunities" className={inlineLinkClass}>
            contribution opportunities
          </Link>
          . How every claim on those pages is sourced and judged is set out in{" "}
          <Link to="/methodology" className={inlineLinkClass}>
            Methodology
          </Link>{" "}
          and{" "}
          <Link to="/sources" className={inlineLinkClass}>
            Sources
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="principles-heading" className="mt-10">
        <h2 id="principles-heading" className={sectionHeadingClass}>
          Product principles
        </h2>
        <ol className="mt-4 max-w-prose list-decimal space-y-3 pl-6 text-base text-slate-700">
          {PRINCIPLES.map(([title, text]) => (
            <li key={title}>
              <span className="font-semibold text-slate-900">{title}.</span>{" "}
              {text}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="commitments-heading" className="mt-10">
        <h2 id="commitments-heading" className={sectionHeadingClass}>
          Commitments you can hold us to
        </h2>
        <ul className="mt-4 max-w-prose list-disc space-y-3 pl-6 text-base text-slate-700">
          <li>
            <span className="font-semibold text-slate-900">
              We never collect donations.
            </span>{" "}
            SAVE THE WORLD does not collect donations or payment information,
            takes no donation commission, and never stores payment details.
            Donations go directly to official organization destinations,
            processed by the organization or its payment provider.
          </li>
          <li>
            <span className="font-semibold text-slate-900">
              Verification cannot be bought.
            </span>{" "}
            No organization can buy verification, a higher trust classification,
            or a favourable ranking or paid recommendation position.
          </li>
          <li>
            <span className="font-semibold text-slate-900">
              Trust and relevance are separate.
            </span>{" "}
            Trust classification says whether an organization is legitimate and
            accountable enough to be presented as a trusted destination. Crisis
            relevance says whether it is positioned for a particular crisis. The
            two are never merged into a score. UNVERIFIED organizations are not
            presented as trusted donation destinations.
          </li>
          <li>
            <span className="font-semibold text-slate-900">
              Sources stay attached.
            </span>{" "}
            Attribution, publication dates, and freshness status are preserved
            on published claims. Stale information is flagged, never presented
            as live, and missing data is never presented as absence of need.
          </li>
          <li>
            <span className="font-semibold text-slate-900">
              Dignity, always.
            </span>{" "}
            Affected people are represented with dignity: no exploitative
            imagery, no gamified suffering, and no generative AI presented as an
            authoritative source of crisis facts.
          </li>
        </ul>
      </section>
    </div>
  );
}
