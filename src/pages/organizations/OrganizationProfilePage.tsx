import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import TrustBadge from "../../components/organizations/TrustBadge";
import { CautionNote } from "../../components/primitives/Primitives";
import {
  eyebrowClass,
  inlineLinkClass,
  leadTextClass,
  metaTextClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  sectionTitleClass,
  subsectionTitleClass,
} from "../../components/primitives/typography";
import {
  appealStatusLabel,
  appealTypeLabel,
  crisisRoleLabel,
  crisisStatusLabel,
  formatDate,
  humanLabel,
  impactCategoryLabel,
  impactVerificationLabel,
  needCategoryLabel,
  organizationMonogram,
  organizationTypeLabel,
  regionLabel,
  relationshipStatusLabel,
} from "../../components/organizations/organization-labels";
import {
  computeFreshness,
  getCurrentTrustAssessment,
  isEligibleDonationDestination,
  isTrustAssessmentExpired,
  isTrustedDonationOrganization,
  resolveReferenceInstant,
  sampleDataset,
  type ReferenceInstantInput,
} from "../../domain";
import type {
  DomainDataset,
  EvidenceRecord,
  MoneyAmount,
  Organization,
  ReportedQuantity,
  TrustAssessment,
} from "../../domain";

function quantityText(q: ReportedQuantity): string {
  if (q.value === null) {
    return "Unknown — not asserted in this dataset (missing data is not zero)";
  }
  return `${q.value}${q.unit ? ` ${q.unit}` : ""} (${q.status})`;
}

function moneyText(m: MoneyAmount | null): string {
  if (m === null) return "Not recorded in this dataset";
  if (m.amount === null) {
    return `Unknown — not asserted in this dataset (${m.currency})`;
  }
  return `${m.amount} ${m.currency} (${m.status})`;
}

/** Spec §4.9 classification definitions, shown so a label never stands alone. */
const CLASSIFICATION_MEANINGS: Record<
  TrustAssessment["classification"],
  string
> = {
  VERIFIED:
    "VERIFIED means established identity and credible independent evidence of registration, accountability and relevant operational activity. The evidence basis for this specific assessment is shown below — read it before relying on this classification.",
  REVIEWED:
    "REVIEWED means credible identity, documentation and evidence of operations, but potentially less extensive independent verification or financial reporting. The evidence basis for this specific assessment is shown below — read it before relying on this classification.",
  UNVERIFIED:
    "UNVERIFIED means insufficient evidence to establish an acceptable trust level. UNVERIFIED organizations are not presented as trusted donation destinations and must not receive trusted donation recommendations.",
};

/**
 * Evidence basis for the current assessment, derived from the kind of the
 * sources behind its recorded evidence — never from the classification
 * alone. A platform-editorial basis is labelled as this platform's own
 * editorial assessment, never as independent verification.
 */
function assessmentEvidenceBasis(
  dataset: DomainDataset,
  assessment: TrustAssessment
): string {
  if (assessment.evidenceIds.length === 0) {
    return "No supporting evidence recorded for this assessment.";
  }
  const sourceKinds = new Map<string, string>();
  for (const evidenceId of assessment.evidenceIds) {
    const record = dataset.evidenceRecords.find((e) => e.id === evidenceId);
    if (!record) continue;
    const source = dataset.sources.find((src) => src.id === record.sourceId);
    if (source)
      sourceKinds.set(source.sourceType, humanLabel(source.sourceType));
  }
  if (sourceKinds.size === 0) {
    return "Evidence basis could not be resolved from the recorded evidence references in this dataset — not presented as independent verification.";
  }
  if (sourceKinds.has("platform-editorial")) {
    return dataset.kind === "sample"
      ? "Sample editorial assessment (platform-editorial source kind) — this classification rests on SAVE THE WORLD's own editorial assessment for this sample dataset, not independent verification. Re-verify at the official source before relying on it."
      : "Platform-editorial assessment (platform-editorial source kind) — this classification rests on SAVE THE WORLD's own editorial assessment, not independent verification.";
  }
  return `Evidence basis: ${[...sourceKinds.values()].join(", ")} source kind(s) — see Supporting evidence below for the source, publisher and official-source status of each item.`;
}

function EvidenceList({
  dataset,
  evidenceIds,
}: {
  dataset: DomainDataset;
  evidenceIds: string[];
}) {
  if (evidenceIds.length === 0) return null;
  const records: EvidenceRecord[] = evidenceIds
    .map((id) => dataset.evidenceRecords.find((e) => e.id === id))
    .filter((e): e is EvidenceRecord => e !== undefined);
  if (records.length === 0) return null;
  return (
    <div className="mt-6">
      <h4 className={`${eyebrowClass} text-muted`}>Supporting evidence</h4>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {records.map((ev) => {
          const source = dataset.sources.find((s) => s.id === ev.sourceId);
          const sourceText = source
            ? `Source: ${source.name}; source kind: ${humanLabel(source.sourceType)}; publisher: ${source.publisher}; official source: ${source.isOfficialSource ? "Yes" : "No"}`
            : `Source: ${ev.sourceId}; source kind: Not recorded`;
          return (
            <li key={ev.id} className="py-4">
              <p className="text-sm leading-relaxed text-body-strong">
                {ev.claim}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {sourceText}; published {formatDate(ev.publishedAt)}; retrieved{" "}
                {formatDate(ev.retrievedAt)}; verification:{" "}
                {ev.verificationStatus}; confidence: {ev.confidence}
              </p>
              {ev.originalReferenceUrl ? (
                <a
                  href={ev.originalReferenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${inlineLinkClass} mt-2 inline-block text-sm`}
                >
                  Evidence source (external)
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DefinitionList({ items }: { items: Array<[string, string]> }) {
  return (
    <dl className="mt-5 divide-y divide-line border-y border-line">
      {items.map(([term, value]) => (
        <div
          key={term}
          className="grid gap-1 py-3.5 sm:grid-cols-[minmax(0,13rem)_1fr] sm:gap-6"
        >
          <dt className={`${eyebrowClass} pt-0.5 text-muted`}>{term}</dt>
          <dd className="text-sm leading-relaxed text-body-strong">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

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

const CONTENTS = [
  { href: "#trust-heading", label: "Trust classification" },
  {
    href: "#identity-heading",
    label: "Identity, programmes and accountability",
  },
  { href: "#crises-heading", label: "Related crises and crisis relevance" },
  { href: "#appeals-heading", label: "Donation appeals" },
] as const;

export default function OrganizationProfilePage({
  dataset = sampleDataset,
  now,
}: {
  dataset?: DomainDataset;
  now?: ReferenceInstantInput;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  const { slug } = useParams();
  const organization: Organization | undefined = dataset.organizations.find(
    (o) => o.slug === slug && o.publicationStatus === "published"
  );

  if (!organization) {
    return (
      <div className="pb-16">
        <p className={eyebrowClass}>Organizations</p>
        <h1 className={`${pageTitleClass} mt-3`}>Organization not found</h1>
        <p className="mt-4 max-w-prose text-base text-body">
          No published organization matches “{slug ?? ""}”. It may not exist,
          may not be published, or the link may be incorrect.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/organizations" className={primaryButtonClass}>
            Back to organization directory
          </Link>
          <Link to="/" className={secondaryButtonClass}>
            Return to home
          </Link>
        </div>
      </div>
    );
  }

  const org = organization;
  const assessment = getCurrentTrustAssessment(org, dataset.trustAssessments);
  const expired =
    assessment !== null &&
    isTrustAssessmentExpired(assessment, referenceInstant);
  const trusted = isTrustedDonationOrganization(
    org,
    dataset.trustAssessments,
    referenceInstant
  );

  const relationships = dataset.organizationCrisisRelationships
    .filter((r) => r.organizationId === org.id)
    .map((rel) => ({
      rel,
      crisis: dataset.crises.find((c) => c.id === rel.crisisId),
    }))
    .sort((a, b) =>
      (a.crisis?.name ?? a.rel.crisisId).localeCompare(
        b.crisis?.name ?? b.rel.crisisId,
        "en-GB"
      )
    );

  const appeals = dataset.donationAppeals.filter(
    (a) => a.organizationId === org.id
  );
  const eligibleAppeals = appeals.filter((a) =>
    isEligibleDonationDestination(
      org,
      dataset.trustAssessments,
      a,
      referenceInstant
    )
  );
  const hasOpportunities = dataset.opportunities.some(
    (o) => o.organizationId === org.id
  );
  const impacts = dataset.impactRecords.filter(
    (i) => i.organizationId === org.id
  );

  return (
    <div className="pb-16">
      <nav aria-label="Breadcrumb" className={metaTextClass}>
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link
              to="/organizations"
              className="transition-colors hover:text-ink"
            >
              Organizations
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {org.name}
          </li>
        </ol>
      </nav>

      <header className="mt-6">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card border border-line-strong bg-surface-sunken font-display text-lg font-medium text-ink"
          >
            {organizationMonogram(org.name)}
          </span>
          <div className="min-w-0">
            <p className={eyebrowClass}>Organization profile</p>
            <h1 className={`${pageTitleClass} mt-2 text-balance`}>
              {org.name}
            </h1>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className={metaTextClass}>
            {organizationTypeLabel(org.organizationType)}
          </span>
          <TrustBadge assessment={assessment} now={referenceInstant} />
        </div>
        <p className={leadTextClass}>{org.description}</p>
        {dataset.kind === "sample" ? (
          <CautionNote className="mt-5 max-w-prose">
            {dataset.label}
          </CautionNote>
        ) : null}
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-16">
        <article className="min-w-0 max-w-[68ch]">
          <Section id="trust-heading" title="Trust classification">
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
              Trust classification answers one question: is this organization
              legitimate and accountable? It is not an endorsement of every
              programme or outcome, and it is separate from crisis relevance.
            </p>
            {assessment === null ? (
              <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
                No trust assessment is on record for this organization. Without
                a current assessment it is treated as UNVERIFIED for donation
                purposes and is not presented as a trusted donation destination.
                UNVERIFIED means insufficient evidence to establish an
                acceptable trust level, and such organizations must not receive
                trusted donation recommendations.
              </p>
            ) : (
              <>
                <DefinitionList
                  items={[
                    ["Classification", assessment.classification],
                    [
                      "Classification meaning",
                      CLASSIFICATION_MEANINGS[assessment.classification] ??
                        assessment.classification,
                    ],
                    ["Assessed", formatDate(assessment.assessedAt)],
                    [
                      "Last reviewed",
                      formatDate(assessment.attribution.reviewedAt),
                    ],
                    [
                      "Review expires",
                      assessment.reviewExpiresAt
                        ? formatDate(assessment.reviewExpiresAt)
                        : "No expiry date recorded",
                    ],
                    [
                      "Assessment state",
                      expired
                        ? `Expired on ${formatDate(assessment.reviewExpiresAt)} — historical classification only; not currently presented as a trusted donation destination`
                        : assessment.reviewExpiresAt
                          ? `Current — review expires ${formatDate(assessment.reviewExpiresAt)}`
                          : "No expiry date recorded in this dataset",
                    ],
                    [
                      "Evidence basis",
                      assessmentEvidenceBasis(dataset, assessment),
                    ],
                    ["Reviewer", assessment.reviewer],
                    [
                      "Record freshness",
                      computeFreshness(
                        assessment.attribution.reviewedAt,
                        referenceInstant
                      ),
                    ],
                  ]}
                />
                <p className="mt-5 max-w-prose text-sm leading-relaxed text-body">
                  {assessment.explanation}
                </p>
                {expired ? (
                  <p
                    role="note"
                    className="mt-4 max-w-prose rounded-card border border-expired-border bg-expired-bg px-4 py-3 text-sm leading-relaxed text-expired-text"
                  >
                    This trust assessment expired on{" "}
                    {formatDate(assessment.reviewExpiresAt)}. While expired,
                    this organization is not currently presented as a trusted
                    donation destination. The historical classification above is
                    shown for transparency only.
                  </p>
                ) : null}
                <EvidenceList
                  dataset={dataset}
                  evidenceIds={assessment.evidenceIds}
                />
                <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
                  The verification status of each evidence item is shown above.
                  Reported evidence is not independently verified unless an item
                  is explicitly labelled independently verified.
                </p>
                {assessment.evidenceIds.length === 0 ? (
                  <p className="mt-3 text-sm text-body">
                    No supporting evidence is recorded for this assessment.
                  </p>
                ) : null}
                {assessment.decisionHistory.length > 0 ? (
                  <div className="mt-8">
                    <h3 className={subsectionTitleClass}>Decision history</h3>
                    <ul className="mt-3 divide-y divide-line border-y border-line text-sm text-body">
                      {assessment.decisionHistory.map((d, i) => (
                        <li key={i} className="py-3">
                          <span className="data-num text-ink">
                            {d.classification}
                          </span>{" "}
                          <span className="text-muted">
                            {formatDate(d.decidedAt)}
                          </span>
                          : {d.explanation}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </Section>

          <Section
            id="identity-heading"
            title="Identity, programmes and accountability"
          >
            <DefinitionList
              items={[
                [
                  "Registration jurisdiction",
                  org.registrationJurisdiction ??
                    "Not recorded in this dataset",
                ],
                [
                  "Organization type",
                  organizationTypeLabel(org.organizationType),
                ],
                [
                  "Geographic operations",
                  org.geographicOperations.map(regionLabel).join(", ") ||
                    "Not recorded in this dataset",
                ],
                [
                  "Focus areas",
                  org.focusAreas.map(needCategoryLabel).join(", ") ||
                    "Not recorded in this dataset",
                ],
                [
                  "Public contact email",
                  org.publicContactEmail ?? "Not recorded in this dataset",
                ],
              ]}
            />
            <p className="mt-4 text-sm text-body">
              Official website:{" "}
              <a
                href={org.officialWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={inlineLinkClass}
              >
                {org.name} official website (external)
              </a>
            </p>

            <h3 className={`${subsectionTitleClass} mt-10`}>
              Accountability information
            </h3>
            {org.accountabilityLinks.length > 0 ? (
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {org.accountabilityLinks.map((l) => (
                  <li key={l.url} className="py-1">
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${inlineLinkClass} inline-flex min-h-11 items-center`}
                    >
                      {l.label} (external)
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-body">
                No accountability links are recorded in this dataset.
              </p>
            )}

            <h3 className={`${subsectionTitleClass} mt-10`}>Programmes</h3>
            {org.programmes.length > 0 ? (
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {org.programmes.map((p) => (
                  <li key={p.name} className="py-4 text-sm text-body">
                    <span className="font-medium text-ink">{p.name}</span>
                    {" — "}
                    {p.description}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-body">
                No programmes are recorded in this dataset.
              </p>
            )}

            <h3 className={`${subsectionTitleClass} mt-10`}>
              Reported outcomes
            </h3>
            {impacts.length > 0 ? (
              <>
                <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                  Verification is shown for each outcome below.
                  organization-reported outcomes are the organization&apos;s own
                  reporting and are not independently verified;
                  independently-verified outcomes are labelled as such on their
                  card.
                </p>
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {impacts.map((impact) => (
                    <li key={impact.id} className="py-5">
                      <p className="font-medium text-ink">
                        {impact.programmeName}
                      </p>
                      <p className="mt-1 text-sm text-body">
                        Category: {impactCategoryLabel(impact.category)} ·
                        Verification:{" "}
                        {impactVerificationLabel(impact.verificationStatus)} ·
                        Reporting period:{" "}
                        {formatDate(impact.reportingPeriod.startsAt)} to{" "}
                        {formatDate(impact.reportingPeriod.endsAt)}
                      </p>
                      <p className="mt-1 text-sm text-body">
                        Reported result quantity: {quantityText(impact.result)}
                      </p>
                      <p className="mt-1 text-sm text-body">
                        {impact.remainingChallenges}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-3 text-sm text-body">
                No reported outcomes are recorded in this dataset. Absence of a
                record here is not evidence that no outcomes exist.
              </p>
            )}
          </Section>

          <Section
            id="crises-heading"
            title="Related crises and crisis relevance"
          >
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
              Crisis relevance is separate from trust classification. The role
              shown for each crisis describes documented position for that
              specific crisis, supported by evidence — it does not follow
              automatically from trust classification, and it does not mean this
              organization is best for every crisis.
            </p>
            {relationships.length === 0 ? (
              <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
                No documented crisis role in this dataset: no crisis
                relationship is documented for this organization in this
                dataset. That is not evidence that the organization is absent
                from any crisis or that no need exists.
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {relationships.map(({ rel, crisis }) => (
                  <li key={rel.id} className="py-6">
                    <h3 className={subsectionTitleClass}>
                      {crisis ? (
                        <Link
                          to={`/crises/${crisis.slug}`}
                          className={inlineLinkClass}
                        >
                          {crisis.name}
                        </Link>
                      ) : (
                        rel.crisisId
                      )}
                    </h3>
                    {crisis ? (
                      <p className={`${metaTextClass} mt-1`}>
                        Crisis status: {crisisStatusLabel(crisis.status)}
                      </p>
                    ) : null}
                    <DefinitionList
                      items={[
                        ["Role in this crisis", crisisRoleLabel(rel.role)],
                        ["Geographic area", rel.geographicArea],
                        [
                          "Focus areas",
                          rel.focusAreas.map(needCategoryLabel).join(", "),
                        ],
                        [
                          "Relationship status",
                          relationshipStatusLabel(rel.status),
                        ],
                        ["Last confirmed", formatDate(rel.lastConfirmedAt)],
                      ]}
                    />
                    <EvidenceList
                      dataset={dataset}
                      evidenceIds={rel.evidenceIds}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="appeals-heading" title="Donation appeals">
            {appeals.length === 0 ? (
              <p className="mt-4 max-w-prose text-sm leading-relaxed text-body">
                No donation appeals are recorded for this organization in this
                dataset. Absence of an appeal record here is not evidence about
                current appeals at the official website.
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {appeals.map((appeal) => {
                  const eligible = isEligibleDonationDestination(
                    org,
                    dataset.trustAssessments,
                    appeal,
                    referenceInstant
                  );
                  const crisis = appeal.crisisId
                    ? dataset.crises.find((c) => c.id === appeal.crisisId)
                    : undefined;
                  return (
                    <li key={appeal.id} className="py-6">
                      <h3 className={subsectionTitleClass}>{appeal.title}</h3>
                      <p className={`${metaTextClass} mt-1`}>
                        {appealTypeLabel(appeal.appealType)} · Status:{" "}
                        {appealStatusLabel(appeal.status)}
                        {crisis ? ` · Crisis: ${crisis.name}` : ""}
                      </p>
                      <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                        {appeal.description}
                      </p>
                      <p className="mt-2 max-w-prose text-sm leading-relaxed text-body">
                        <span className="font-medium text-ink">Purpose:</span>{" "}
                        {appeal.purpose}
                      </p>
                      <DefinitionList
                        items={[
                          [
                            "Funding requested",
                            moneyText(appeal.funding.requested),
                          ],
                          [
                            "Funding pledged",
                            moneyText(appeal.funding.pledged),
                          ],
                          [
                            "Funding received",
                            moneyText(appeal.funding.received),
                          ],
                          [
                            "Assistance delivered",
                            appeal.funding.assistanceDelivered
                              ? `${appeal.funding.assistanceDelivered.description} — ${quantityText(appeal.funding.assistanceDelivered.quantity)}`
                              : "Not reported in this dataset",
                          ],
                        ]}
                      />
                      {eligible ? (
                        <div className="mt-4">
                          <a
                            href={appeal.officialDestinationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={primaryButtonClass}
                          >
                            Donate via the official {org.name} website
                            (external)
                          </a>
                          <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                            Donations are processed by {org.name} (or its
                            payment provider), never by SAVE THE WORLD. Clicking
                            this link does not mean a donation has occurred.
                            Destination last checked:{" "}
                            {formatDate(appeal.destinationLastCheckedAt)}.
                          </p>
                        </div>
                      ) : (
                        <p className="mt-4 max-w-prose rounded-card border border-line-strong bg-surface-sunken px-4 py-3 text-sm leading-relaxed text-body-strong">
                          This appeal is not presented as a trusted donation
                          destination
                          {appeal.status !== "active"
                            ? ` because its status is ${appealStatusLabel(appeal.status).toLowerCase()}`
                            : ""}
                          {!trusted
                            ? ". The organization is not currently a trusted donation destination (trust classification UNVERIFIED, expired, or not on record)"
                            : ""}
                          {appeal.destinationVerificationStatus !== "verified"
                            ? ". Its destination is not verified in this dataset"
                            : ""}
                          . No donation link is shown for this appeal.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {eligibleAppeals.length > 0 ? (
              <p className="mt-5 text-sm text-body">
                <Link to="/donate" className={inlineLinkClass}>
                  See donation discovery
                </Link>{" "}
                for crisis-related appeals through official destinations.
              </p>
            ) : null}
            {hasOpportunities ? (
              <p className="mt-3 text-sm text-body">
                <Link to="/opportunities" className={inlineLinkClass}>
                  See contribution opportunities linked to this organization
                </Link>
                . Applications are handled by the organization, never here.
              </p>
            ) : null}
          </Section>
        </article>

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
      </div>
    </div>
  );
}
