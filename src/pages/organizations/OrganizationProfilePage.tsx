import { Link, useParams } from "react-router-dom";
import TrustBadge from "../../components/organizations/TrustBadge";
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
    <div className="mt-3">
      <h4 className="text-sm font-semibold text-slate-900">
        Supporting evidence
      </h4>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-base text-slate-700">
        {records.map((ev) => {
          const source = dataset.sources.find((s) => s.id === ev.sourceId);
          const sourceText = source
            ? `Source: ${source.name}; source kind: ${humanLabel(source.sourceType)}; publisher: ${source.publisher}; official source: ${source.isOfficialSource ? "Yes" : "No"}`
            : `Source: ${ev.sourceId}; source kind: Not recorded`;
          return (
            <li key={ev.id}>
              <span>{ev.claim}</span>{" "}
              <span className="text-slate-600">
                ({sourceText}; published {formatDate(ev.publishedAt)}; retrieved{" "}
                {formatDate(ev.retrievedAt)}; verification:{" "}
                {ev.verificationStatus}; confidence: {ev.confidence})
              </span>{" "}
              {ev.originalReferenceUrl ? (
                <a
                  href={ev.originalReferenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-teal-900 underline underline-offset-2"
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
    <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[12rem_1fr]">
      {items.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="font-semibold text-slate-900">{term}</dt>
          <dd className="text-slate-700">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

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
      <div>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Organization not found
        </h1>
        <p className="mt-4 max-w-prose text-lg text-slate-700">
          No published organization matches “{slug ?? ""}”. It may not exist,
          may not be published, or the link may be incorrect.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/organizations"
            className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            Back to organization directory
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-md border border-teal-800 px-5 py-2 font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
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
    <div>
      <p>
        <Link
          to="/organizations"
          className="inline-flex min-h-11 items-center font-semibold text-teal-900 underline underline-offset-2"
        >
          ← Back to organization directory
        </Link>
      </p>

      <div className="mt-4 flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-teal-800 text-xl font-bold text-white"
        >
          {organizationMonogram(org.name)}
        </span>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
            {org.name}
          </h1>
          <p className="mt-2 text-base text-slate-700">
            {organizationTypeLabel(org.organizationType)}
          </p>
          <div className="mt-2">
            <TrustBadge assessment={assessment} now={referenceInstant} />
          </div>
        </div>
      </div>

      <p className="mt-4 max-w-prose text-lg text-slate-700">
        {org.description}
      </p>

      {dataset.kind === "sample" ? (
        <p className="mt-3 max-w-prose rounded-md border border-amber-700 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {dataset.label}
        </p>
      ) : null}

      <nav
        aria-label="On this page"
        className="mt-8 max-w-prose rounded-md border border-slate-300 px-4 py-3"
      >
        <p className="text-sm font-semibold text-slate-900">On this page</p>
        <ul className="mt-2 space-y-1 text-base">
          {[
            ["#trust-heading", "Trust classification"],
            ["#identity-heading", "Identity, programmes and accountability"],
            ["#crises-heading", "Related crises and crisis relevance"],
            ["#appeals-heading", "Donation appeals"],
          ].map(([href, label]) => (
            <li key={href}>
              <a
                href={href}
                className="inline-flex min-h-11 items-center font-semibold text-teal-900 underline underline-offset-2"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="trust-heading" className="mt-10">
        <h2
          id="trust-heading"
          tabIndex={-1}
          className="text-2xl font-bold text-slate-900"
        >
          Trust classification
        </h2>
        <p className="mt-2 max-w-prose text-base text-slate-700">
          Trust classification answers one question: is this organization
          legitimate and accountable? It is not an endorsement of every
          programme or outcome, and it is separate from crisis relevance.
        </p>
        {assessment === null ? (
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No trust assessment is on record for this organization. Without a
            current assessment it is treated as UNVERIFIED for donation purposes
            and is not presented as a trusted donation destination. UNVERIFIED
            means insufficient evidence to establish an acceptable trust level,
            and such organizations must not receive trusted donation
            recommendations.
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
            <p className="mt-4 max-w-prose text-base text-slate-700">
              {assessment.explanation}
            </p>
            {expired ? (
              <p className="mt-3 max-w-prose rounded-md border border-red-700 bg-red-50 px-4 py-3 text-base text-red-950">
                This trust assessment expired on{" "}
                {formatDate(assessment.reviewExpiresAt)}. While expired, this
                organization is not currently presented as a trusted donation
                destination. The historical classification above is shown for
                transparency only.
              </p>
            ) : null}
            <EvidenceList
              dataset={dataset}
              evidenceIds={assessment.evidenceIds}
            />
            <p className="mt-3 max-w-prose text-base text-slate-700">
              The verification status of each evidence item is shown above.
              Reported evidence is not independently verified unless an item is
              explicitly labelled independently verified.
            </p>
            {assessment.evidenceIds.length === 0 ? (
              <p className="mt-3 text-base text-slate-700">
                No supporting evidence is recorded for this assessment.
              </p>
            ) : null}
            {assessment.decisionHistory.length > 0 ? (
              <div className="mt-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Decision history
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-slate-700">
                  {assessment.decisionHistory.map((d, i) => (
                    <li key={i}>
                      {d.classification} — {formatDate(d.decidedAt)}:{" "}
                      {d.explanation}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </section>

      <section aria-labelledby="identity-heading" className="mt-10">
        <h2
          id="identity-heading"
          tabIndex={-1}
          className="text-2xl font-bold text-slate-900"
        >
          Identity, programmes and accountability
        </h2>
        <DefinitionList
          items={[
            [
              "Registration jurisdiction",
              org.registrationJurisdiction ?? "Not recorded in this dataset",
            ],
            ["Organization type", organizationTypeLabel(org.organizationType)],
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
        <p className="mt-4 text-base text-slate-700">
          Official website:{" "}
          <a
            href={org.officialWebsiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-teal-900 underline underline-offset-2"
          >
            {org.name} official website (external)
          </a>
        </p>

        <h3 className="mt-6 text-lg font-bold text-slate-900">
          Accountability information
        </h3>
        {org.accountabilityLinks.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-slate-700">
            {org.accountabilityLinks.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-teal-900 underline underline-offset-2"
                >
                  {l.label} (external)
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-base text-slate-700">
            No accountability links are recorded in this dataset.
          </p>
        )}

        <h3 className="mt-6 text-lg font-bold text-slate-900">Programmes</h3>
        {org.programmes.length > 0 ? (
          <ul className="mt-2 space-y-3">
            {org.programmes.map((p) => (
              <li key={p.name} className="text-base text-slate-700">
                <span className="font-semibold text-slate-900">{p.name}</span>
                {" — "}
                {p.description}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-base text-slate-700">
            No programmes are recorded in this dataset.
          </p>
        )}

        <h3 className="mt-6 text-lg font-bold text-slate-900">
          Reported outcomes
        </h3>
        {impacts.length > 0 ? (
          <>
            <p className="mt-2 max-w-prose text-base text-slate-700">
              Verification is shown for each outcome below.
              organization-reported outcomes are the organization's own
              reporting and are not independently verified;
              independently-verified outcomes are labelled as such on their
              card.
            </p>
            <ul className="mt-2 space-y-4">
              {impacts.map((impact) => (
                <li
                  key={impact.id}
                  className="rounded-md border border-slate-300 p-4"
                >
                  <p className="font-semibold text-slate-900">
                    {impact.programmeName}
                  </p>
                  <p className="mt-1 text-base text-slate-700">
                    Category: {impactCategoryLabel(impact.category)} ·
                    Verification:{" "}
                    {impactVerificationLabel(impact.verificationStatus)} ·
                    Reporting period:{" "}
                    {formatDate(impact.reportingPeriod.startsAt)} to{" "}
                    {formatDate(impact.reportingPeriod.endsAt)}
                  </p>
                  <p className="mt-1 text-base text-slate-700">
                    Reported result quantity: {quantityText(impact.result)}
                  </p>
                  <p className="mt-1 text-base text-slate-700">
                    {impact.remainingChallenges}
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-base text-slate-700">
            No reported outcomes are recorded in this dataset. Absence of a
            record here is not evidence that no outcomes exist.
          </p>
        )}
      </section>

      <section aria-labelledby="crises-heading" className="mt-10">
        <h2
          id="crises-heading"
          tabIndex={-1}
          className="text-2xl font-bold text-slate-900"
        >
          Related crises and crisis relevance
        </h2>
        <p className="mt-2 max-w-prose text-base text-slate-700">
          Crisis relevance is separate from trust classification. The role shown
          for each crisis describes documented position for that specific
          crisis, supported by evidence — it does not follow automatically from
          trust classification, and it does not mean this organization is best
          for every crisis.
        </p>
        {relationships.length === 0 ? (
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No documented crisis role in this dataset: no crisis relationship is
            documented for this organization in this dataset. That is not
            evidence that the organization is absent from any crisis or that no
            need exists.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {relationships.map(({ rel, crisis }) => (
              <li
                key={rel.id}
                className="rounded-md border border-slate-300 p-4"
              >
                <h3 className="text-lg font-bold text-slate-900">
                  {crisis ? (
                    <Link
                      to={`/crises/${crisis.slug}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {crisis.name}
                    </Link>
                  ) : (
                    rel.crisisId
                  )}
                </h3>
                {crisis ? (
                  <p className="mt-1 text-sm text-slate-700">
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
                <EvidenceList dataset={dataset} evidenceIds={rel.evidenceIds} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="appeals-heading" className="mt-10">
        <h2
          id="appeals-heading"
          tabIndex={-1}
          className="text-2xl font-bold text-slate-900"
        >
          Donation appeals
        </h2>
        {appeals.length === 0 ? (
          <p className="mt-3 max-w-prose text-base text-slate-700">
            No donation appeals are recorded for this organization in this
            dataset. Absence of an appeal record here is not evidence about
            current appeals at the official website.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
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
                <li
                  key={appeal.id}
                  className="rounded-md border border-slate-300 p-4"
                >
                  <h3 className="text-lg font-bold text-slate-900">
                    {appeal.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-700">
                    {appealTypeLabel(appeal.appealType)} · Status:{" "}
                    {appealStatusLabel(appeal.status)}
                    {crisis ? ` · Crisis: ${crisis.name}` : ""}
                  </p>
                  <p className="mt-2 max-w-prose text-base text-slate-700">
                    {appeal.description}
                  </p>
                  <p className="mt-2 max-w-prose text-base text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Purpose:
                    </span>{" "}
                    {appeal.purpose}
                  </p>
                  <DefinitionList
                    items={[
                      [
                        "Funding requested",
                        moneyText(appeal.funding.requested),
                      ],
                      ["Funding pledged", moneyText(appeal.funding.pledged)],
                      ["Funding received", moneyText(appeal.funding.received)],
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
                        className="inline-flex min-h-11 items-center rounded-md bg-teal-800 px-5 py-2 font-semibold text-white hover:bg-teal-900"
                      >
                        Donate via the official {org.name} website (external)
                      </a>
                      <p className="mt-3 max-w-prose text-base text-slate-700">
                        Donations are processed by {org.name} (or its payment
                        provider), never by SAVE THE WORLD. Clicking this link
                        does not mean a donation has occurred. Destination last
                        checked: {formatDate(appeal.destinationLastCheckedAt)}.
                      </p>
                    </div>
                  ) : (
                    <p className="mt-3 max-w-prose rounded-md border border-slate-400 bg-slate-50 px-4 py-3 text-base text-slate-800">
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
          <p className="mt-4 text-base text-slate-700">
            <Link
              to="/donate"
              className="font-semibold text-teal-900 underline underline-offset-2"
            >
              See donation discovery
            </Link>{" "}
            for crisis-related appeals through official destinations.
          </p>
        ) : null}
        {hasOpportunities ? (
          <p className="mt-2 text-base text-slate-700">
            <Link
              to="/opportunities"
              className="font-semibold text-teal-900 underline underline-offset-2"
            >
              See contribution opportunities linked to this organization
            </Link>
            . Applications are handled by the organization, never here.
          </p>
        ) : null}
      </section>
    </div>
  );
}
