import { Link, useParams } from "react-router-dom";
import {
  getCurrentTrustAssessment,
  resolveReferenceInstant,
  sampleDataset,
  type ReferenceInstantInput,
} from "../../domain";
import type { DomainDataset } from "../../domain";
import TrustBadge from "../../components/organizations/TrustBadge";
import { formatDate } from "../../components/organizations/organization-labels";
import OpportunityApplicationCallout from "../../components/opportunities/OpportunityApplicationCallout";
import {
  assessOpportunityAccess,
  opportunitySafetyNotes,
} from "../../components/opportunities/opportunity-access";
import {
  opportunityStatusLabel,
  opportunityTypeLabel,
  opportunityVerificationLabel,
  participationModeLabel,
} from "../../components/opportunities/opportunity-labels";

interface Props {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}

/**
 * Absent detail text reads as explicitly unknown (ticket 24) — never
 * blank, and never filled with a claim the listing cannot support.
 */
function detailTextOrUnknown(value: string): string {
  return value.trim() !== ""
    ? value
    : "Unknown — not specified for this listing";
}

export default function OpportunityDetailPage({
  dataset = sampleDataset,
  now,
}: Props) {
  const referenceInstant = resolveReferenceInstant(now);
  const { slug } = useParams();
  const opportunity = dataset.opportunities.find((opp) => opp.slug === slug);

  if (!opportunity) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-semibold text-slate-950">
          Opportunity not found
        </h1>
        <p className="mt-3 text-slate-700">
          No published opportunity matches “{slug ?? ""}”. It may not exist, may
          not be published yet, or the link may be incorrect.
        </p>
        <p className="mt-4">
          <Link
            to="/opportunities"
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Back to all opportunities
          </Link>
        </p>
      </div>
    );
  }

  const organization = dataset.organizations.find(
    (org) => org.id === opportunity.organizationId
  );
  const crisis =
    opportunity.crisisId !== null
      ? dataset.crises.find((item) => item.id === opportunity.crisisId)
      : undefined;
  const assessment = organization
    ? getCurrentTrustAssessment(organization, dataset.trustAssessments)
    : null;
  const access = assessOpportunityAccess({
    opportunity,
    organization,
    assessments: dataset.trustAssessments,
    now: referenceInstant,
  });
  const safetyNotes = opportunitySafetyNotes(opportunity, organization?.name);
  const sources = opportunity.attribution.sourceIds
    .map((id) => dataset.sources.find((source) => source.id === id))
    .filter((source) => source !== undefined);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <p>
        <Link
          to="/opportunities"
          className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Back to all opportunities
        </Link>
      </p>

      {dataset.kind === "sample" ? (
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {dataset.label}
        </p>
      ) : null}

      {opportunity.status !== "open" ? (
        <p className="mt-4">
          <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-900">
            Status: {opportunityStatusLabel(opportunity.status)}
          </span>
        </p>
      ) : null}

      <h1 className="mt-4 text-3xl font-semibold text-slate-950">
        {opportunity.title}
      </h1>
      <p className="mt-3 text-slate-700">{opportunity.description}</p>
      <p className="mt-2 text-slate-700">
        No application is collected by this platform. Applications, screening,
        training and supervision stay with the responsible organization.
      </p>

      <section aria-label="Responsible organization" className="mt-8">
        <h2 className="text-xl font-semibold text-slate-950">
          Responsible organization
        </h2>
        <p className="mt-2 text-slate-800">
          {organization ? (
            <Link
              to={`/organizations/${organization.slug}`}
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {organization.name}
            </Link>
          ) : (
            "Organization not recorded in this dataset"
          )}
        </p>
        <div className="mt-2">
          <TrustBadge assessment={assessment} now={referenceInstant} />
        </div>
        <p className="mt-2 text-sm text-slate-700">
          Listing verification:{" "}
          {opportunityVerificationLabel(opportunity.verificationStatus)}
        </p>
        <p className="mt-1 text-sm text-slate-700">
          Crisis:{" "}
          {crisis ? (
            <Link
              to={`/crises/${crisis.slug}`}
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {crisis.name}
            </Link>
          ) : (
            "Not linked in this dataset — unknown"
          )}
        </p>
      </section>

      <section aria-label="Opportunity details" className="mt-8">
        <h2 className="text-xl font-semibold text-slate-950">
          Opportunity details
        </h2>
        <dl className="mt-3 space-y-3 text-slate-800">
          <div>
            <dt className="font-medium text-slate-950">Type</dt>
            <dd>{opportunityTypeLabel(opportunity.opportunityType)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Participation mode</dt>
            <dd>{participationModeLabel(opportunity.participationMode)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Location</dt>
            <dd>{opportunity.locationLabel ?? "Not recorded — unknown"}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Skills</dt>
            <dd>
              {opportunity.skills.length > 0
                ? opportunity.skills.join(", ")
                : "Not specified for this listing"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Eligibility</dt>
            <dd>{detailTextOrUnknown(opportunity.eligibility)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">
              Required qualifications
            </dt>
            <dd>{detailTextOrUnknown(opportunity.requiredQualifications)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Time commitment</dt>
            <dd>{detailTextOrUnknown(opportunity.timeCommitment)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">
              Safety and training requirements
            </dt>
            <dd>
              {detailTextOrUnknown(opportunity.safetyAndTrainingRequirements)}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Closing date</dt>
            <dd>
              {opportunity.closingAt
                ? formatDate(opportunity.closingAt)
                : "Unknown — no closing date recorded"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-950">Last checked</dt>
            <dd>
              {opportunity.lastCheckedAt
                ? formatDate(opportunity.lastCheckedAt)
                : "Unknown — not recorded"}
            </dd>
          </div>
        </dl>

        {safetyNotes.length > 0 ? (
          <ul className="mt-4 list-disc pl-5 text-slate-800">
            {safetyNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}

        {opportunity.opportunityType === "fundraising" ? (
          <p className="mt-4 text-slate-800">
            Fundraising roles connect people with the organization&apos;s
            official fundraising routes. Money is never collected by this
            platform; use the{" "}
            <Link
              to="/donate"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              official donation routes
            </Link>{" "}
            to give.
          </p>
        ) : null}
      </section>

      <OpportunityApplicationCallout
        opportunity={opportunity}
        organization={organization}
        access={access}
      />

      <section aria-label="Sources and attribution" className="mt-8">
        <h2 className="text-xl font-semibold text-slate-950">
          Sources and attribution
        </h2>
        {sources.length > 0 ? (
          <ul className="mt-2 list-disc pl-5 text-slate-800">
            {sources.map((source) => (
              <li key={source.id}>
                {source.url ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    {source.name} (external)
                  </a>
                ) : (
                  source.name
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-slate-700">
            Source names not recorded in this dataset.
          </p>
        )}
        <p className="mt-2 text-sm text-slate-700">
          Published: {formatDate(opportunity.attribution.publishedAt)} ·
          Retrieved: {formatDate(opportunity.attribution.retrievedAt)} ·
          Reviewed: {formatDate(opportunity.attribution.reviewedAt)}
        </p>
      </section>
    </div>
  );
}
