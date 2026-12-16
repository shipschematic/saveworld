import { Link } from "react-router-dom";
import { ContentsNav } from "../../components/primitives/Primitives";
import {
  CONFIDENCE_LEVELS,
  DATA_STATUSES,
  FRESHNESS_AGING_MAX_AGE_DAYS,
  FRESHNESS_CURRENT_MAX_AGE_DAYS,
  FRESHNESS_STATUSES,
  TRUST_CLASSIFICATIONS,
} from "../../domain";
import type { TrustClassification } from "../../domain";
import {
  bodyClass,
  inlineLinkClass,
  leadClass,
  pageHeadingClass,
  sectionHeadingClass,
} from "./transparency-labels";

/**
 * Methodology (spec §4.7 data & sourcing, §4.8 Opportunity Gap,
 * §4.9 trust & recommendation, §4.10 donations, §4.12 editorial).
 * Numbers below are imported from the domain contract — never copied —
 * so this page cannot drift from the code that classifies records.
 */
const TRUST_DEFINITIONS: Record<TrustClassification, string> = {
  VERIFIED:
    "Established identity and credible independent evidence of registration, accountability and relevant operational activity.",
  REVIEWED:
    "Credible identity, documentation and evidence of operations, but potentially less extensive independent verification or financial reporting.",
  UNVERIFIED: "Insufficient evidence to establish an acceptable trust level.",
};

const GAP_DIMENSIONS: Array<[string, string]> = [
  ["Severity", "How severe the reported situation is, per available evidence."],
  ["Scale", "Scale of the affected population, in its original unit."],
  [
    "Deterioration or escalation",
    "Whether the situation is getting worse, where evidence shows it.",
  ],
  [
    "Reported unmet needs",
    "Documented unmet requirement, with its own value, unit, and confidence.",
  ],
  [
    "Existing organizational response / response coverage",
    "none-documented, partial, substantial, or unknown — never inferred from silence.",
  ],
  [
    "Response capacity and available resources",
    "Including funding information where reliable figures exist.",
  ],
  [
    "Geographic accessibility",
    "Whether responders can actually reach the affected area.",
  ],
  [
    "Data completeness and confidence",
    "How complete the evidence is, and the confidence attached to each dimension.",
  ],
];

const GAP_REASONS: Array<[string, string]> = [
  [
    "unmet-requirement-unknown",
    "The unmet requirement is unknown (no value asserted). Evidence is insufficient.",
  ],
  [
    "unmet-requirement-documented",
    "A positive unmet requirement is documented.",
  ],
  [
    "unmet-requirement-documented-zero",
    "The documented unmet requirement is zero.",
  ],
  [
    "unmet-confidence-low",
    "Confidence in the unmet figure is low. Evidence is insufficient.",
  ],
  [
    "coverage-unknown",
    "Documented response coverage is unknown. Evidence is insufficient.",
  ],
  [
    "coverage-none-documented",
    "No response is documented (not the same as unknown).",
  ],
  ["coverage-partial", "A partial documented response exists."],
  ["coverage-substantial", "A substantial documented response exists."],
  [
    "coverage-confidence-low",
    "Confidence in the coverage assessment is low. Evidence is insufficient.",
  ],
];

const thClass =
  "border border-slate-300 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-900";
const tdClass = "border border-slate-300 px-3 py-2 text-slate-700";

function Table({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: string[][];
}) {
  return (
    <div className="mt-4 max-w-4xl overflow-x-auto">
      <table className="w-full border-collapse text-base">
        <caption className="pb-2 text-left font-semibold text-slate-900">
          {caption}
        </caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className={thClass}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className={tdClass}>
                    {cell}
                  </th>
                ) : (
                  <td key={i} className={tdClass}>
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MethodologyPage() {
  return (
    <div>
      <h1 className={pageHeadingClass}>Methodology</h1>
      <p className={leadClass}>
        Nothing here asks to be taken on faith. This page explains how SAVE THE
        WORLD decides what to show, how it classifies trust, how it assesses the
        Opportunity Gap, how donation destinations are checked, and where
        information comes from — including the limits of each method. The
        registry behind the claims is listed on{" "}
        <Link to="/sources" className={inlineLinkClass}>
          Sources
        </Link>
        , and the commitments behind the platform on{" "}
        <Link to="/about" className={inlineLinkClass}>
          About
        </Link>
        .
      </p>

      <ContentsNav
        items={[
          { id: "editorial-heading", label: "Editorial visibility" },
          { id: "trust-method-heading", label: "Trust classification" },
          { id: "gap-heading", label: "Opportunity Gap assessment" },
          {
            id: "data-heading",
            label: "Data sourcing, confidence, and freshness",
          },
          {
            id: "donation-method-heading",
            label: "Donation-destination checking",
          },
          {
            id: "source-kinds-heading",
            label:
              "Official reports, independent reporting, and editorial analysis",
          },
          {
            id: "limits-heading",
            label: "Limitations, uncertainty, and corrections",
          },
        ]}
      />

      <section aria-labelledby="editorial-heading" className="mt-10">
        <h2 id="editorial-heading" className={sectionHeadingClass}>
          Editorial visibility
        </h2>
        <p className={bodyClass}>
          Editorial visibility balances severity, scale, deterioration, unmet
          needs, response gaps, under-reported emergencies, and information
          reliability. Visibility is{" "}
          <span className="font-semibold text-slate-900">
            not determined solely by media coverage
          </span>
          , public interest, donations, or social engagement. A crisis with
          lower media visibility but substantial documented unmet needs remains
          discoverable.
        </p>
        <p className={bodyClass}>
          Editorial material must preserve human dignity: no sensationalist or
          exploitative imagery, no dehumanizing language, no misleading
          before-and-after comparisons, no unverified casualty or displacement
          figures, and no AI-generated crisis imagery presented as documentary
          evidence. Each published story has an identifiable editorial source
          and review status.
        </p>
      </section>

      <section aria-labelledby="trust-method-heading" className="mt-10">
        <h2 id="trust-method-heading" className={sectionHeadingClass}>
          Trust classification
        </h2>
        <p className={bodyClass}>
          Trust and relevance are separate concepts, kept on separate axes and
          never combined. <strong>Trust</strong> answers: is this organization
          sufficiently legitimate and accountable to be presented as a credible
          organization? <strong>Relevance</strong> answers: is it appropriately
          positioned to address this particular crisis or need, based on
          documented geographic presence, expertise, and active programme
          evidence? A high trust classification does not make an organization
          relevant to every crisis, and relevance does not raise a trust
          classification.
        </p>
        <Table
          caption="Trust classifications (spec §4.6)"
          head={["Classification", "Meaning"]}
          rows={TRUST_CLASSIFICATIONS.map((c) => [c, TRUST_DEFINITIONS[c]])}
        />
        <p className={bodyClass}>
          VERIFIED and REVIEWED assessments must reference supporting evidence;
          each assessment records who assessed it, when, its explanation, its
          decision history, and a review expiry or next-review date. An expired
          assessment no longer counts: while expired, the organization is not
          presented as a trusted donation destination, and the historical
          classification is shown for transparency only. Trust classification is
          not an endorsement of every programme or a guarantee of outcomes.
        </p>
        <p className={bodyClass}>
          UNVERIFIED organizations must not receive trusted donation
          recommendations — and neither may organizations with no current
          assessment. No organization may purchase a higher trust classification
          or a paid recommendation position: no organization can buy
          verification or a favourable ranking. Local organizations are eligible
          for the same discovery and recommendation processes as international
          organizations.
        </p>
      </section>

      <section aria-labelledby="gap-heading" className="mt-10">
        <h2 id="gap-heading" className={sectionHeadingClass}>
          Opportunity Gap assessment
        </h2>
        <p className={bodyClass}>
          The Opportunity Gap reveals where humanitarian needs may be
          insufficiently addressed. It considers the evidence dimensions below,
          presented independently and in their original units, each with its own
          confidence:
        </p>
        <ul className="mt-3 max-w-prose list-disc space-y-2 pl-6 text-base text-slate-700">
          {GAP_DIMENSIONS.map(([name, text]) => (
            <li key={name}>
              <span className="font-semibold text-slate-900">{name}:</span>{" "}
              {text}
            </li>
          ))}
        </ul>
        <p className={bodyClass}>
          There is deliberately{" "}
          <span className="font-semibold text-slate-900">
            no composite score
          </span>
          : these dimensions are never reduced to an unexplained numerical
          ranking, a weighted sum, or a single number. Any future composite
          indicator would require a separately documented methodology, evidence
          requirements, and validation. Presenting dimensions separately is what
          lets a reader judge severity, unmet need, documented response, and
          confidence for themselves.
        </p>
        <p className={bodyClass}>
          Each assessment therefore shows what the need is, how severe it is on
          the available evidence, what response is documented, what remains
          unmet, what information is missing, why the platform identifies a
          potential gap, and when the assessment was last updated. Outcomes are
          stated plainly as <code>under-addressed</code>,{" "}
          <code>sufficient-evidence</code>, or{" "}
          <code>insufficient-evidence</code>. Where evidence is insufficient —
          the unmet requirement or coverage is unknown, or confidence in either
          is low — the honest result is <code>insufficient-evidence</code>: the
          gap cannot be confidently assessed, and no gap is invented.
        </p>
        <Table
          caption="Opportunity Gap reason codes — each is tied to one evidence dimension"
          head={["Reason code", "What it means"]}
          rows={GAP_REASONS}
        />
        <p className={bodyClass}>
          Do not confuse low reporting volume with low humanitarian need. Media
          attention does not determine which emergencies receive visibility, and
          missing data is never read as absence of need.
        </p>
      </section>

      <section aria-labelledby="data-heading" className="mt-10">
        <h2 id="data-heading" className={sectionHeadingClass}>
          Data sourcing, confidence, and freshness
        </h2>
        <p className={bodyClass}>
          SAVE THE WORLD uses attributable, structured humanitarian information.
          Official APIs and structured data are preferred; source terms and
          permitted usage are respected; original publication dates and
          retrieval dates are preserved; incoming data is validated and
          normalized; and stale or incomplete information is flagged. Raw
          imported records do not automatically become published crisis
          information — ingestion and public presentation are separate.
          Generative AI is never used as an authoritative source of crisis
          facts.
        </p>
        <p className={bodyClass}>
          Every record carries attribution: the named source, its publication
          date, the date it was retrieved, the date it was last reviewed, and a
          confidence level ({CONFIDENCE_LEVELS.join(", ")}). Confidence is
          attached per claim and per dimension — it is not averaged away, and
          low confidence is displayed rather than hidden. Sources are not
          interchangeable: each has different coverage, update frequency,
          geographic accuracy, and authority, and the original publisher is
          preserved rather than presenting aggregated information as
          independently generated facts.
        </p>
        <Table
          caption="How a reported quantity is known"
          head={["Data status", "Meaning"]}
          rows={[
            [
              "confirmed",
              "The source confirmed the value. A real zero is possible here.",
            ],
            [
              "estimated",
              "The source estimated the value. A real zero is possible here.",
            ],
            [
              "unknown",
              "No value is asserted: the value is null. Unknown means missing data is not zero — it is never evidence of absence of need.",
            ],
          ]}
        />
        <p className="mt-2 max-w-prose text-base text-slate-700">
          Data statuses in the current contract: {DATA_STATUSES.join(", ")}.
          Response coverage uses the same discipline: <code>unknown</code> is
          distinct from <code>none-documented</code> — missing data is never
          presented as absence of response or absence of need.
        </p>
        <Table
          caption="Freshness windows, derived from the last-reviewed date"
          head={["Freshness status", "Window"]}
          rows={[
            [
              "current",
              `Reviewed within ${FRESHNESS_CURRENT_MAX_AGE_DAYS} days`,
            ],
            [
              "aging",
              `Reviewed more than ${FRESHNESS_CURRENT_MAX_AGE_DAYS} days ago, up to ${FRESHNESS_AGING_MAX_AGE_DAYS} days ago`,
            ],
            [
              "stale",
              `Reviewed more than ${FRESHNESS_AGING_MAX_AGE_DAYS} days ago. Flagged as stale — old information is not presented as live.`,
            ],
            [
              "unknown",
              "No usable review date. Never silently treated as current.",
            ],
          ]}
        />
        <p className={bodyClass}>
          Freshness statuses: {FRESHNESS_STATUSES.join(", ")}. Freshness is
          derived from the review date at display time, never stored as a fact.
          This is how current information is distinguished from historical
          information: an older record remains visible, labelled with its dates
          and freshness, rather than being quietly refreshed or deleted.
          Incomplete information is shown as incomplete — labelled{" "}
          <code>unknown</code>, <code>stale</code>, or low confidence — never
          filled in by assumption.
        </p>
      </section>

      <section aria-labelledby="donation-method-heading" className="mt-10">
        <h2 id="donation-method-heading" className={sectionHeadingClass}>
          Donation-destination checking
        </h2>
        <p className={bodyClass}>
          Donation handling is strictly external. SAVE THE WORLD never collects
          donations and never stores payment information. Each appeal links
          directly to the official organizational donation destination, displays
          the intended recipient and the purpose of the appeal, and is processed
          by the external organization or its payment provider — never by this
          platform, which takes no donation commission. Clicking a link does not
          mean a donation has occurred, and no specific outcome is claimed for a
          donation without supporting evidence.
        </p>
        <p className={bodyClass}>
          Before publication, the destination URL is verified, and the date it
          was last checked is recorded and displayed. An appeal is only
          presented as an eligible donation destination when it is active, its
          destination is verified, with a recorded last-checked date, and its
          organization is currently VERIFIED or REVIEWED. If an official
          destination becomes unavailable or cannot be verified, the appeal is
          withdrawn or flagged.
        </p>
        <p className={bodyClass}>
          Funds are never blurred together. Four distinct stages are kept
          separate: funds <strong>requested</strong>, funds{" "}
          <strong>pledged</strong>, funds <strong>received</strong>, and{" "}
          <strong>assistance delivered</strong> — the last being a described
          outcome, never a rename of funding. Clicks and pledges are never
          presented as aid delivered or lives saved. See{" "}
          <Link to="/donate" className={inlineLinkClass}>
            donation discovery
          </Link>{" "}
          for appeals through official destinations.
        </p>
      </section>

      <section aria-labelledby="source-kinds-heading" className="mt-10">
        <h2 id="source-kinds-heading" className={sectionHeadingClass}>
          Official reports, independent reporting, and editorial analysis
        </h2>
        <p className={bodyClass}>
          Claims on this platform come from distinguishable kinds of source, and
          the kind is shown rather than smoothed over:
        </p>
        <ul className="mt-3 max-w-prose list-disc space-y-2 pl-6 text-base text-slate-700">
          <li>
            <span className="font-semibold text-slate-900">
              Official reports
            </span>{" "}
            — material published by the responsible authority itself:
            official-report and government sources, and intergovernmental bodies
            such as UN agencies publishing within their mandates.
          </li>
          <li>
            <span className="font-semibold text-slate-900">
              Independent reporting
            </span>{" "}
            — humanitarian-organization reporting and independent, academic, or
            journalistic accounts produced outside the authority being
            described.
          </li>
          <li>
            <span className="font-semibold text-slate-900">
              Platform editorial
            </span>{" "}
            — SAVE THE WORLD editorial assessments, such as trust-assessment
            basis notes. Editorial analysis is labelled as ours; it does not
            masquerade as an official report, and in production trust evidence
            must reference the underlying official and independent sources
            directly.
          </li>
        </ul>
        <p className={bodyClass}>
          The full registry — identity, category, publisher, URL, geographic
          scope, reliability classification, and attribution for every source —
          is published on{" "}
          <Link to="/sources" className={inlineLinkClass}>
            Sources
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="limits-heading" className="mt-10">
        <h2 id="limits-heading" className={sectionHeadingClass}>
          Limitations, uncertainty, and corrections
        </h2>
        <p className={bodyClass}>
          The current dataset is <strong>sample data</strong>: illustrative
          records, labelled as sample wherever they are rendered, with crisis
          quantities deliberately left <code>unknown</code> rather than
          invented. It is not live production information, does not claim
          comprehensive global coverage, and figures must always be verified at
          the named source. Sparse or missing figures are a limitation of the
          data, shown as <code>unknown</code> — never as zero and never as
          absence of need.
        </p>
        <p className={bodyClass}>
          Corrections are handled transparently: editorial corrections are
          traceable, administrative changes keep an audit trail, and evidence
          records preserve their publication and retrieval dates. Corrections
          are never silently overwritten — a corrected claim keeps its history
          visible instead of being quietly replaced, so errors are not concealed
          and a reader can always see what a claim rested on and when it was
          reviewed.
        </p>
      </section>
    </div>
  );
}
