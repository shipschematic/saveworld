import {
  getAttributionFreshnessAtReferenceInstant,
  isTrustAssessmentExpiredAtReferenceInstant,
  resolveReferenceInstant,
  type ReferenceInstantInput,
} from "./reference-instant";
import { getCurrentTrustAssessment } from "./eligibility";
import type { FreshnessStatus, TrustClassification } from "./enums";
import type { DomainDataset } from "./schemas";

/**
 * Functional global search over the published sample dataset
 * (ticket 30, spec #17 draft 13).
 *
 * Matching/ranking lives here, at domain level, so the header search
 * component stays a thin view and later page-local find (#36) can reuse
 * `normalizeSearchText`, `matchesSearchQuery` and `scoreSearchFields`
 * without re-implementing token semantics.
 *
 * Honesty rules enforced here:
 * - Only published crises/organizations/stories are indexed; needs,
 *   opportunities and sources have no publicationStatus field, so
 *   withdrawn opportunities are excluded and closed ones carry their
 *   status label — nothing unpublished is presented as current fact.
 * - Ranking is text relevance only (title-weighted, phrase bonus,
 *   then alphabetical). Trust classification, severity dimensions and
 *   editorial featuring never influence order, and cannot be bought.
 * - Donation appeals, impact records, evidence records and crisis
 *   updates are deliberately NOT indexed: appeals have no internal
 *   destination (eligibility is decided on Donate), and impact/evidence
 *   claims must never be surfaced as search findings. The results page
 *   states this limitation instead of faking coverage.
 * - Freshness and trust expiry follow the reference-instant seam
 *   (#19); production defaults to the real clock.
 */

export type SearchResultType =
  "crisis" | "organization" | "need" | "opportunity" | "story" | "source";

export const SEARCH_INDEXED_TYPES: readonly SearchResultType[] = [
  "crisis",
  "organization",
  "need",
  "opportunity",
  "story",
  "source",
] as const;

export const SEARCH_TYPE_LABELS: Record<SearchResultType, string> = {
  crisis: "Crises",
  organization: "Organizations",
  need: "Needs",
  opportunity: "Opportunities",
  story: "Stories",
  source: "Sources",
};

export interface SearchTrustInfo {
  classification: TrustClassification | null;
  assessedAt: string | null;
  reviewExpiresAt: string | null;
  expired: boolean;
}

export interface SearchResult {
  type: SearchResultType;
  id: string;
  title: string;
  summary: string;
  href: string;
  freshness: FreshnessStatus;
  reviewedAt: string | null;
  /** Organizations only; null for every other type. */
  trustAssessment: SearchTrustInfo | null;
  /** Short honest status line (crisis status, opportunity open/closed…). */
  statusLabel: string | null;
  score: number;
}

export interface SearchDatasetResult {
  query: string;
  results: SearchResult[];
  byType: Record<SearchResultType, SearchResult[]>;
  counts: Record<SearchResultType, number>;
  total: number;
  /** Indexed (published/eligible) records considered, across all types. */
  indexedCount: number;
}

export interface SearchField {
  text: string;
  /** Relative weight: title fields weigh more than body fields. */
  weight: number;
}

/** Unicode-fold text for matching: lowercase, strip diacritics/punctuation. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function queryTokens(query: string): string[] {
  const normalized = normalizeSearchText(query);
  return normalized ? normalized.split(" ") : [];
}

/** AND semantics: every token must appear in at least one field. */
export function matchesSearchQuery(
  fields: readonly string[],
  query: string
): boolean {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return false;
  const haystack = normalizeSearchText(fields.join(" "));
  return tokens.every((token) => haystack.includes(token));
}

/**
 * Relevance score, or -1 when the query does not match (AND semantics).
 * Per token: sum of weights of fields containing it, plus a phrase
 * bonus when the whole normalized query appears in a single field.
 * Field weight is the only input — trust/severity/featuring are never
 * passed in, so they cannot affect ordering.
 */
export function scoreSearchFields(
  fields: readonly SearchField[],
  query: string
): number {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return -1;
  const normalizedFields = fields.map((f) => ({
    text: normalizeSearchText(f.text),
    weight: f.weight,
  }));
  const haystack = normalizedFields.map((f) => f.text).join(" ");
  if (!tokens.every((token) => haystack.includes(token))) return -1;

  let score = 0;
  for (const token of tokens) {
    for (const field of normalizedFields) {
      if (field.text.includes(token)) score += field.weight;
    }
  }
  const phrase = tokens.join(" ");
  if (tokens.length > 1) {
    for (const field of normalizedFields) {
      if (field.text.includes(phrase)) score += field.weight * 2;
    }
  }
  return score;
}

function compareResults(a: SearchResult, b: SearchResult): number {
  if (b.score !== a.score) return b.score - a.score;
  const byTitle = a.title.localeCompare(b.title, "en-GB");
  if (byTitle !== 0) return byTitle;
  return a.id.localeCompare(b.id);
}

function crisisName(dataset: DomainDataset, crisisId: string): string {
  return (
    dataset.crises.find((c) => c.id === crisisId)?.name ?? "Related crisis"
  );
}

function humanize(value: string): string {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * Search every indexed type in `dataset` for `query`.
 *
 * `instant` is the #19 reference instant: pass a fixed instant in tests,
 * omit in production for the real clock. Freshness is computed from
 * each record's attribution reviewedAt at that instant.
 */
export function searchDataset(
  dataset: DomainDataset,
  query: string,
  instant?: ReferenceInstantInput
): SearchDatasetResult {
  const reference = resolveReferenceInstant(instant);
  const results: SearchResult[] = [];
  let indexedCount = 0;

  const push = (result: SearchResult) => {
    indexedCount += 1;
    if (result.score >= 0) results.push(result);
  };

  for (const crisis of dataset.crises) {
    if (crisis.publicationStatus !== "published") continue;
    push({
      type: "crisis",
      id: crisis.id,
      title: crisis.name,
      summary: crisis.description,
      href: `/crises/${crisis.slug}`,
      freshness: getAttributionFreshnessAtReferenceInstant(
        crisis.attribution,
        reference
      ),
      reviewedAt: crisis.attribution.reviewedAt,
      trustAssessment: null,
      statusLabel: humanize(crisis.status),
      score: scoreSearchFields(
        [
          { text: crisis.name, weight: 3 },
          {
            text:
              crisis.countries.map((c) => c.name).join(" ") + " " + crisis.slug,
            weight: 2,
          },
          { text: crisis.description, weight: 1 },
        ],
        query
      ),
    });
  }

  for (const org of dataset.organizations) {
    if (org.publicationStatus !== "published") continue;
    const assessment = getCurrentTrustAssessment(org, dataset.trustAssessments);
    push({
      type: "organization",
      id: org.id,
      title: org.name,
      summary: org.description,
      href: `/organizations/${org.slug}`,
      freshness: getAttributionFreshnessAtReferenceInstant(
        org.attribution,
        reference
      ),
      reviewedAt: org.attribution.reviewedAt,
      trustAssessment: assessment
        ? {
            classification: assessment.classification,
            assessedAt: assessment.assessedAt,
            reviewExpiresAt: assessment.reviewExpiresAt,
            expired: isTrustAssessmentExpiredAtReferenceInstant(
              assessment,
              reference
            ),
          }
        : {
            classification: null,
            assessedAt: null,
            reviewExpiresAt: null,
            expired: false,
          },
      statusLabel: null,
      score: scoreSearchFields(
        [
          { text: org.name, weight: 3 },
          { text: org.slug, weight: 2 },
          { text: org.description, weight: 1 },
          { text: org.focusAreas.join(" "), weight: 1 },
        ],
        query
      ),
    });
  }

  for (const need of dataset.needs) {
    const crisis = crisisName(dataset, need.crisisId);
    push({
      type: "need",
      id: need.id,
      title: humanize(need.category) + " — " + crisis,
      summary: need.description,
      href: "/needs#" + need.id,
      freshness: getAttributionFreshnessAtReferenceInstant(
        need.attribution,
        reference
      ),
      reviewedAt: need.attribution.reviewedAt,
      trustAssessment: null,
      statusLabel: "Urgency: " + humanize(need.urgencyLevel),
      score: scoreSearchFields(
        [
          { text: need.category.replace(/-/g, " ") + " " + crisis, weight: 3 },
          {
            text:
              need.description +
              " " +
              need.geographicScope +
              " " +
              need.urgencyLevel.replace(/-/g, " "),
            weight: 1,
          },
        ],
        query
      ),
    });
  }

  for (const opportunity of dataset.opportunities) {
    if (opportunity.status === "withdrawn") continue;
    const org =
      dataset.organizations.find((o) => o.id === opportunity.organizationId)
        ?.name ?? "Organization";
    const relatedCrisis = opportunity.crisisId
      ? crisisName(dataset, opportunity.crisisId)
      : "";
    push({
      type: "opportunity",
      id: opportunity.id,
      title: opportunity.title,
      summary: opportunity.description,
      href: "/opportunities/" + opportunity.slug,
      freshness: getAttributionFreshnessAtReferenceInstant(
        opportunity.attribution,
        reference
      ),
      reviewedAt: opportunity.attribution.reviewedAt,
      trustAssessment: null,
      statusLabel: humanize(opportunity.status) + " · " + org,
      score: scoreSearchFields(
        [
          { text: opportunity.title, weight: 3 },
          {
            text:
              org +
              " " +
              relatedCrisis +
              " " +
              opportunity.skills.join(" ") +
              " " +
              opportunity.opportunityType.replace(/-/g, " "),
            weight: 2,
          },
          { text: opportunity.description, weight: 1 },
        ],
        query
      ),
    });
  }

  for (const story of dataset.stories) {
    if (story.publicationStatus !== "published") continue;
    push({
      type: "story",
      id: story.id,
      title: story.title,
      summary: story.summary,
      href: "/stories/" + story.slug,
      freshness: getAttributionFreshnessAtReferenceInstant(
        story.attribution,
        reference
      ),
      reviewedAt: story.attribution.reviewedAt,
      trustAssessment: null,
      statusLabel: humanize(story.category),
      score: scoreSearchFields(
        [
          { text: story.title, weight: 3 },
          { text: story.summary, weight: 1 },
          { text: story.body, weight: 1 },
        ],
        query
      ),
    });
  }

  for (const source of dataset.sources) {
    push({
      type: "source",
      id: source.id,
      title: source.name,
      summary: source.description,
      href: "/sources#source-" + source.id,
      freshness: getAttributionFreshnessAtReferenceInstant(
        source.attribution,
        reference
      ),
      reviewedAt: source.attribution.reviewedAt,
      trustAssessment: null,
      statusLabel: humanize(source.sourceType) + " · " + source.publisher,
      score: scoreSearchFields(
        [
          { text: source.name, weight: 3 },
          { text: source.publisher, weight: 2 },
          { text: source.description, weight: 1 },
        ],
        query
      ),
    });
  }

  results.sort(compareResults);

  const byType: Record<SearchResultType, SearchResult[]> = {
    crisis: [],
    organization: [],
    need: [],
    opportunity: [],
    story: [],
    source: [],
  };
  for (const result of results) byType[result.type].push(result);

  const counts = Object.fromEntries(
    SEARCH_INDEXED_TYPES.map((type) => [type, byType[type].length])
  ) as Record<SearchResultType, number>;

  return {
    query: query.trim(),
    results,
    byType,
    counts,
    total: results.length,
    indexedCount,
  };
}
