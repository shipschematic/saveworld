import type { ReactNode } from "react";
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
import {
  bodyTextClass,
  cautionClass,
  dataTextClass,
  eyebrowClass,
  inlineLinkClass,
  leadTextClass,
  metaTextClass,
  pageTitleClass,
  sectionTitleClass,
} from "../../components/primitives/typography";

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

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6">
      <dt className={`${eyebrowClass} pt-0.5 text-muted`}>{label}</dt>
      <dd className="text-sm leading-relaxed text-body-strong">{children}</dd>
    </div>
  );
}

const CONTENTS = [
  { id: "organization-heading", label: "Responsible organization" },
  { id: "details-heading", label: "Opportunity details" },
  { id: "apply-heading", label: "Applying" },
  { id: "sources-heading", label: "Sources and attribution" },
] as const;

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="mt-14 scroll-mt-28 border-t border-line pt-8 first:mt-0 first:border-t-0 first:pt-0"
    >
      <h2 id={id} tabIndex={-1} className={sectionTitleClass}>
        {title}
      </h2>
      {children}
    </section>
  );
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
      <div className="pb-16">
        <p className={eyebrowClass}>Opportunities</p>
        <h1 className={`${pageTitleClass} mt-3`}>Opportunity not found</h1>
        <p className="mt-4 max-w-prose text-base text-body">
          No published opportunity matches “{slug ?? ""}”. It may not exist, may
          not be published yet, or the link may be incorrect.
        </p>
        <p className="mt-6">
          <Link to="/opportunities" className={inlineLinkClass}>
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
    <div className="pb-16">
      <nav aria-label="Breadcrumb" className={metaTextClass}>
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              to="/opportunities"
              className="transition-colors hover:text-ink"
            >
              All opportunities
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {opportunity.title}
          </li>
        </ol>
      </nav>

      <header className="mt-6">
        <p className={eyebrowClass}>Opportunity</p>
        <h1 className={`${pageTitleClass} mt-3 text-balance`}>
          {opportunity.title}
        </h1>
        <p className={leadTextClass}>{opportunity.description}</p>
        <p className={bodyTextClass}>
          No application is collected by this platform. Applications, screening,
          training and supervision stay with the responsible organization.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4">
          {opportunity.status !== "open" ? (
            <span className="inline-flex items-center rounded-full border border-expired-border bg-expired-bg px-3 py-1 text-xs font-medium tracking-wide text-expired-text">
              Status: {opportunityStatusLabel(opportunity.status)}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-verified-border bg-verified-bg px-3 py-1 text-xs font-medium tracking-wide text-verified-text">
              Open
            </span>
          )}
          <span className={dataTextClass}>
            Last checked: {formatDate(opportunity.lastCheckedAt)}
          </span>
        </div>

        {dataset.kind === "sample" ? (
          <p role="note" className={`${cautionClass} mt-6`}>
            {dataset.label}
          </p>
        ) : null}
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-16">
        <article className="min-w-0 max-w-[68ch]">
          <Section id="organization-heading" title="Responsible organization">
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {organization ? (
                <Link
                  to={`/organizations/${organization.slug}`}
                  className="font-display text-display-xs font-medium text-ink underline decoration-line-strong decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {organization.name}
                </Link>
              ) : (
                <span className="text-base text-body-strong">
                  Organization not recorded in this dataset
                </span>
              )}
              <TrustBadge assessment={assessment} now={referenceInstant} />
            </div>
            <dl className="mt-6 divide-y divide-line border-y border-line">
              <Fact label="Listing verification">
                {opportunityVerificationLabel(opportunity.verificationStatus)}
              </Fact>
              <Fact label="Crisis">
                {crisis ? (
                  <Link
                    to={`/crises/${crisis.slug}`}
                    className={inlineLinkClass}
                  >
                    {crisis.name}
                  </Link>
                ) : (
                  "Not linked in this dataset — unknown"
                )}
              </Fact>
            </dl>
          </Section>

          <Section id="details-heading" title="Opportunity details">
            <dl className="mt-6 divide-y divide-line border-y border-line">
              <Fact label="Type">
                {opportunityTypeLabel(opportunity.opportunityType)}
              </Fact>
              <Fact label="Participation mode">
                {participationModeLabel(opportunity.participationMode)}
              </Fact>
              <Fact label="Location">
                {opportunity.locationLabel ?? "Not recorded — unknown"}
              </Fact>
              <Fact label="Skills">
                {opportunity.skills.length > 0
                  ? opportunity.skills.join(", ")
                  : "Not specified for this listing"}
              </Fact>
              <Fact label="Eligibility">
                {detailTextOrUnknown(opportunity.eligibility)}
              </Fact>
              <Fact label="Required qualifications">
                {detailTextOrUnknown(opportunity.requiredQualifications)}
              </Fact>
              <Fact label="Time commitment">
                {detailTextOrUnknown(opportunity.timeCommitment)}
              </Fact>
              <Fact label="Safety and training requirements">
                {detailTextOrUnknown(opportunity.safetyAndTrainingRequirements)}
              </Fact>
              <Fact label="Closing date">
                <span className="data-num">
                  {opportunity.closingAt
                    ? formatDate(opportunity.closingAt)
                    : "Unknown — no closing date recorded"}
                </span>
              </Fact>
              <Fact label="Last checked">
                <span className="data-num">
                  {opportunity.lastCheckedAt
                    ? formatDate(opportunity.lastCheckedAt)
                    : "Unknown — not recorded"}
                </span>
              </Fact>
            </dl>

            {safetyNotes.length > 0 ? (
              <ul className="mt-6 space-y-2 border-l-2 border-attention-border pl-4 text-sm leading-relaxed text-body-strong">
                {safetyNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}

            {opportunity.opportunityType === "fundraising" ? (
              <p className={`${bodyTextClass} text-sm`}>
                Fundraising roles connect people with the organization&apos;s
                official fundraising routes. Money is never collected by this
                platform; use the{" "}
                <Link to="/donate" className={inlineLinkClass}>
                  official donation routes
                </Link>{" "}
                to give.
              </p>
            ) : null}
          </Section>

          <Section id="apply-heading" title="Applying">
            <OpportunityApplicationCallout
              opportunity={opportunity}
              organization={organization}
              access={access}
            />
          </Section>

          <Section id="sources-heading" title="Sources and attribution">
            {sources.length > 0 ? (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {sources.map((source) => (
                  <li key={source.id} className="py-1">
                    {source.url ? (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${inlineLinkClass} inline-flex min-h-11 items-center`}
                      >
                        {source.name} (external)
                      </a>
                    ) : (
                      <span className="inline-flex min-h-11 items-center text-sm text-body-strong">
                        {source.name}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={bodyTextClass}>
                Source names not recorded in this dataset.
              </p>
            )}
            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4">
              <div>
                <dt className="eyebrow text-muted">Published</dt>
                <dd className={dataTextClass}>
                  {formatDate(opportunity.attribution.publishedAt)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-muted">Retrieved</dt>
                <dd className={dataTextClass}>
                  {formatDate(opportunity.attribution.retrievedAt)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-muted">Reviewed</dt>
                <dd className={dataTextClass}>
                  {formatDate(opportunity.attribution.reviewedAt)}
                </dd>
              </div>
            </dl>
          </Section>
        </article>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="On this page">
            <p className={`${eyebrowClass} text-muted`}>On this page</p>
            <ol className="mt-4 border-l border-line">
              {CONTENTS.map((item, index) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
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
      </div>
    </div>
  );
}
