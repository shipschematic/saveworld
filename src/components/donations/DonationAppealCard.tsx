import { Link } from "react-router-dom";
import {
  getAttributionFreshness,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "../../domain";
import type { MoneyAmount, Source } from "../../domain";
import TrustBadge from "../organizations/TrustBadge";
import {
  appealTypeLabel,
  formatDate,
} from "../organizations/organization-labels";
import type { DonationAppealEntry } from "./donation-discovery";
import { hasSpecificDestination } from "../external-destination";

/**
 * One eligible donation appeal (ticket 08, spec §§4.4F/4.10).
 *
 * Only appeals resolved by `getEligibleDonationAppealEntries` reach this
 * card: active, destination verified with a last-checked date, operated
 * by a trusted (VERIFIED/REVIEWED, unexpired) organization. The card
 * never collects payment — its call-to-action opens the organization's
 * own official destination in a new tab. Funds requested, pledged,
 * received, and assistance delivered are four distinct labelled lines;
 * unknown stays unknown, never zero.
 */

export const UNKNOWN_FUNDS_LABEL = "Not published / unknown";

export function formatMoneyAmount(amount: MoneyAmount | null): string {
  if (
    amount === null ||
    amount.status === "unknown" ||
    amount.amount === null
  ) {
    return UNKNOWN_FUNDS_LABEL;
  }
  return `${amount.amount.toLocaleString("en-GB")} ${amount.currency} (${amount.status}, confidence: ${amount.confidence})`;
}

function formatAssistanceDelivered(
  assistance: DonationAppealEntry["appeal"]["funding"]["assistanceDelivered"]
): string {
  if (assistance === null) return UNKNOWN_FUNDS_LABEL;
  const { quantity } = assistance;
  if (quantity.status === "unknown" || quantity.value === null) {
    return `${assistance.description} — ${UNKNOWN_FUNDS_LABEL}`;
  }
  const amount = quantity.value.toLocaleString("en-GB");
  const rendered = quantity.unit ? `${amount} ${quantity.unit}` : amount;
  return `${assistance.description} — ${rendered} (${quantity.status}, confidence: ${quantity.confidence})`;
}

function capitalizeWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export default function DonationAppealCard({
  entry,
  sourcesById,
  now,
}: {
  entry: DonationAppealEntry;
  sourcesById: ReadonlyMap<string, Source>;
  now?: ReferenceInstantInput;
}) {
  const referenceInstant = resolveReferenceInstant(now);
  const { appeal, organization, crisis } = entry;
  // Defense in depth (ticket 24): discovery already withholds
  // homepage-only destinations; never render a call to one even if an
  // entry reaches this card by another path.
  const specificDestination = hasSpecificDestination(
    appeal.officialDestinationUrl,
    organization.officialWebsiteUrl
  );
  const sourceNames = appeal.attribution.sourceIds
    .map((id) => sourcesById.get(id)?.name ?? id)
    .join(", ");
  const freshness = getAttributionFreshness(
    appeal.attribution,
    referenceInstant
  );

  return (
    <article className="rounded-lg border border-line-strong bg-surface px-5 py-4 shadow-sm">
      <h3 className="text-lg font-bold text-ink-soft">{appeal.title}</h3>
      <p className="mt-1 text-base text-body-strong">{appeal.description}</p>

      <p className="mt-2 text-base text-body-strong">
        <span className="font-semibold">Purpose:</span> {appeal.purpose}
      </p>
      <p className="mt-1 text-base text-body-strong">
        <span className="font-semibold">Appeal type:</span>{" "}
        {appealTypeLabel(appeal.appealType)}
      </p>
      <p className="mt-1 text-base text-body-strong">
        <span className="font-semibold">Operating organization:</span>{" "}
        <Link
          to={`/organizations/${organization.slug}`}
          className="font-semibold text-primary-deep underline hover:text-teal-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {organization.name}
        </Link>
      </p>
      {crisis !== null ? (
        <p className="mt-1 text-base text-body-strong">
          <span className="font-semibold">Crisis:</span>{" "}
          <Link
            to={`/crises/${crisis.slug}`}
            className="font-semibold text-primary-deep underline hover:text-teal-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {crisis.name}
          </Link>
        </p>
      ) : null}

      <p className="mt-2 flex flex-wrap items-center gap-2">
        <TrustBadge assessment={entry.trustAssessment} now={referenceInstant} />
      </p>
      <p className="mt-1 text-sm text-body">
        Trust classification describes the organization only; it says nothing
        about crisis relevance.
      </p>

      <ul className="mt-3 space-y-1 text-base text-body-strong">
        <li>Funds requested: {formatMoneyAmount(appeal.funding.requested)}</li>
        <li>Funds pledged: {formatMoneyAmount(appeal.funding.pledged)}</li>
        <li>Funds received: {formatMoneyAmount(appeal.funding.received)}</li>
        <li>
          Assistance delivered:{" "}
          {formatAssistanceDelivered(appeal.funding.assistanceDelivered)}
        </li>
      </ul>
      <p className="mt-2 text-sm text-body">
        A pledge or a click is never aid delivered. Reported amounts stay
        distinct from assistance delivered.
      </p>

      <p className="mt-3 text-base text-body-strong">
        <span className="font-semibold">Destination verification:</span>{" "}
        {capitalizeWord(appeal.destinationVerificationStatus)}
      </p>
      <p className="text-base text-body-strong">
        <span className="font-semibold">Destination last checked:</span>{" "}
        {formatDate(appeal.destinationLastCheckedAt)}
      </p>

      {specificDestination ? (
        <p className="mt-3">
          <a
            href={appeal.officialDestinationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-5 py-2 font-semibold text-on-primary hover:bg-primary-deep focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Donate through {organization.name} (external)
          </a>
          <span className="mt-2 block text-sm text-body">
            Official destination operated by {organization.name}. Donations are
            processed by the organization, never by SAVE THE WORLD. SAVE THE
            WORLD does not collect donations or store payment information, and
            no account is needed here.
          </span>
        </p>
      ) : (
        <p className="mt-3 text-base text-body-strong">
          Donation destination withheld: the recorded destination is the
          organization&apos;s generic homepage, not a specific verified donation
          destination. No donation link is shown.
        </p>
      )}

      {appeal.reportingUrls.length > 0 ? (
        <ul className="mt-3 space-y-1">
          {appeal.reportingUrls.map((url) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center font-semibold text-primary-deep underline hover:text-teal-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Organization reporting — {organization.name} (external)
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-3 text-sm text-muted">
        Source: {sourceNames} · Published{" "}
        {formatDate(appeal.attribution.publishedAt)} · Last reviewed{" "}
        {formatDate(appeal.attribution.reviewedAt)} · Confidence:{" "}
        {appeal.attribution.confidence} · Freshness: {capitalizeWord(freshness)}
      </p>
    </article>
  );
}
