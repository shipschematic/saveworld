import { Link } from "react-router-dom";
import {
  getAttributionFreshnessAtReferenceInstant,
  resolveReferenceInstant,
  type ReferenceInstantInput,
  type Source,
} from "../../domain/index";
import { appealStatusLabel } from "../organizations/organization-labels";
import {
  appealHasReliableFigures,
  confidenceText,
  coverageLabel,
  formatDate,
  formatMoney,
  formatQuantity,
  freshnessLabel,
  gapStatusExplanation,
  gapStatusLabel,
  humanLabel,
  isReliableMoney,
  missingEvidenceItems,
  reasonCodeLabel,
} from "./gap-labels";
import type { NeedGapView } from "./gap-view";

const CHIP_CLASS: Record<string, string> = {
  "under-addressed": "bg-amber-100 text-amber-900 ring-amber-300",
  "sufficient-evidence": "bg-emerald-100 text-emerald-900 ring-emerald-300",
  "insufficient-evidence": "bg-slate-100 text-slate-800 ring-slate-300",
};

const chipClass =
  "inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ring-1";

const dimensionTermClass = "font-semibold text-slate-900";
const subHeadingClass = "text-base font-semibold text-slate-900";

function FundingPanel({ view }: { view: NeedGapView }) {
  if (!view.hasReliableFundingFigures) {
    return (
      <div className="mt-4">
        <h3 className={subHeadingClass}>Resources</h3>
        <p className="mt-1 text-sm text-slate-700">
          No reliable funding figures are documented for appeals linked to this
          crisis in this dataset. A funding gap is shown only where reliable
          figures exist.
        </p>
      </div>
    );
  }

  const shownAppeals = view.fundingAppeals.filter(appealHasReliableFigures);
  const anyPledgedReliable = shownAppeals.some((appeal) =>
    isReliableMoney(appeal.funding.pledged)
  );

  return (
    <div className="mt-4">
      <h3 className={subHeadingClass}>Resources</h3>
      {shownAppeals.map((appeal) => {
        const { requested, received, assistanceDelivered } = appeal.funding;
        const showGapSentence =
          isReliableMoney(requested) &&
          isReliableMoney(received) &&
          requested.currency === received.currency &&
          received.amount < requested.amount;
        return (
          <div key={appeal.id} className="mt-2">
            <p className="text-sm text-slate-700">
              <strong>{appeal.title}</strong> (
              {appealStatusLabel(appeal.status)})
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
              <li>Funds requested: {formatMoney(appeal.funding.requested)}</li>
              <li>Funds pledged: {formatMoney(appeal.funding.pledged)}</li>
              <li>Funds received: {formatMoney(appeal.funding.received)}</li>
              <li>
                Assistance delivered:{" "}
                {assistanceDelivered
                  ? `${assistanceDelivered.description} — ${formatQuantity(
                      assistanceDelivered.quantity
                    )}`
                  : "Unknown — not reliably reported."}
              </li>
            </ul>
            {showGapSentence ? (
              <p className="mt-1 text-sm text-slate-700">
                For this appeal, documented funds received are less than
                documented funds requested. This compares only the two reliable
                figures above; pledged funds are not included in either figure.
              </p>
            ) : null}
          </div>
        );
      })}
      {anyPledgedReliable ? (
        <p className="mt-2 text-sm text-slate-700">
          Funds pledged are shown separately and are not counted as received or
          as assistance delivered.
        </p>
      ) : null}
    </div>
  );
}

export default function NeedGapCard({
  view,
  now,
  sourcesById,
}: {
  view: NeedGapView;
  now?: ReferenceInstantInput;
  sourcesById: ReadonlyMap<string, Source>;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  const { need, crisis, assessment } = view;
  const freshness = getAttributionFreshnessAtReferenceInstant(
    need.attribution,
    referenceInstant
  );
  const missingItems = missingEvidenceItems(assessment);
  const sourceNames = need.attribution.sourceIds
    .map((id) => sourcesById.get(id)?.name ?? id)
    .join(", ");

  return (
    <article
      id={need.id}
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="text-xl font-bold text-slate-900">
        {humanLabel(need.category)} — {crisis.name}
      </h2>
      <p className="mt-1">
        <Link
          to={`/crises/${crisis.slug}`}
          className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
        >
          Crisis profile: {crisis.name}
        </Link>
      </p>
      <p className="mt-3 text-slate-700">{need.description}</p>

      <p className="mt-4">
        <span
          className={`${chipClass} ${CHIP_CLASS[assessment.status] ?? CHIP_CLASS["insufficient-evidence"]}`}
        >
          {gapStatusLabel(assessment.status)}
        </span>
      </p>
      <p className="mt-2 text-sm text-slate-700">
        {gapStatusExplanation(assessment.status)}
      </p>

      <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt className={dimensionTermClass}>Crisis:</dt>
          <dd className="text-slate-700">{crisis.name}</dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Crisis severity:</dt>
          <dd className="text-slate-700">
            {humanLabel(crisis.severity.level)} (confidence{" "}
            {confidenceText(crisis.severity.confidence)}) —{" "}
            {crisis.severity.basis}
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Crisis status (deterioration):</dt>
          <dd className="text-slate-700">
            {humanLabel(crisis.status)}
            {crisis.lastSignificantDevelopmentAt
              ? ` · latest significant development ${formatDate(
                  crisis.lastSignificantDevelopmentAt
                )}`
              : " · no significant development date recorded"}
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Need category:</dt>
          <dd className="text-slate-700">{humanLabel(need.category)}</dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Urgency:</dt>
          <dd className="text-slate-700">{humanLabel(need.urgencyLevel)}</dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Response phase:</dt>
          <dd className="text-slate-700">{humanLabel(need.responsePhase)}</dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>
            Geographic scope (accessibility context):
          </dt>
          <dd className="text-slate-700">
            {need.geographicScope} Accessibility is not separately assessed in
            this record.
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Reported quantity (scale):</dt>
          <dd className="text-slate-700">
            {formatQuantity(need.reportedQuantity)}
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>
            Unmet need — reported unmet requirement:
          </dt>
          <dd className="text-slate-700">
            {formatQuantity(need.reportedUnmetRequirement)}
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Documented response:</dt>
          <dd className="text-slate-700">
            {coverageLabel(need.documentedResponse.coverageStatus)} (confidence{" "}
            {confidenceText(need.documentedResponse.confidence)}){" — "}
            {need.documentedResponse.description}
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Confidence:</dt>
          <dd className="text-slate-700">
            unmet requirement{" "}
            {confidenceText(need.reportedUnmetRequirement.confidence)};
            documented response{" "}
            {confidenceText(need.documentedResponse.confidence)}; attribution{" "}
            {confidenceText(need.attribution.confidence)}
          </dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Freshness:</dt>
          <dd className="text-slate-700">{freshnessLabel(freshness)}</dd>
        </div>
        <div>
          <dt className={dimensionTermClass}>Assessment last updated:</dt>
          <dd className="text-slate-700">
            {formatDate(need.attribution.reviewedAt)}
          </dd>
        </div>
      </dl>

      <div className="mt-5">
        <h3 className={subHeadingClass}>Assessment reasons</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {assessment.reasonCodes.map((code) => (
            <li key={code}>
              <span>{reasonCodeLabel(code)}</span>{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
                {code}
              </code>
            </li>
          ))}
        </ul>
        {missingItems.length > 0 ? (
          <p className="mt-2 text-sm text-slate-700">
            <strong>What&apos;s missing:</strong> {missingItems.join("; ")}.
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <h3 className={subHeadingClass}>Organizations responding</h3>
        {view.respondingOrganizations.length > 0 ? (
          <ul className="mt-1 space-y-1 text-sm">
            {view.respondingOrganizations.map((entry) => (
              <li key={entry.organization.id}>
                <Link
                  to={`/organizations/${entry.organization.slug}`}
                  className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
                >
                  {entry.organization.name}
                </Link>{" "}
                <span className="text-slate-600">
                  (
                  {entry.source === "need-record"
                    ? "documented in this need's response record"
                    : "documented for this crisis and category"}
                  )
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-slate-700">
            No organizations are documented as responding to this need in this
            dataset. That does not mean no organization is responding.
          </p>
        )}
      </div>

      <div className="mt-5">
        <h3 className={subHeadingClass}>Opportunities</h3>
        {view.openOpportunities.length > 0 ? (
          <>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {view.openOpportunities.map((opportunity) => (
                <li key={opportunity.id}>{opportunity.title}</li>
              ))}
            </ul>
            <p className="mt-2">
              <Link
                to={`/opportunities?crisis=${crisis.id}`}
                className="font-medium text-teal-800 underline underline-offset-2 hover:text-teal-900"
              >
                View opportunities for this crisis
              </Link>
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-slate-700">
            No open opportunities are documented for this crisis in this
            dataset.
          </p>
        )}
      </div>

      <FundingPanel view={view} />

      <p className="mt-4 text-sm text-slate-600">
        Source: {sourceNames} · Published{" "}
        {formatDate(need.attribution.publishedAt)}
      </p>
    </article>
  );
}
