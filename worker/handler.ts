import { z } from "zod";
import {
  APPEAL_STATUSES,
  APPEAL_TYPES,
  CONFIDENCE_LEVELS,
  CRISIS_CATEGORIES,
  CRISIS_STATUSES,
  DESTINATION_VERIFICATION_STATUSES,
  IMPACT_CATEGORIES,
  IMPACT_VERIFICATION_STATUSES,
  NEED_CATEGORIES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  ORGANIZATION_CRISIS_ROLES,
  ORGANIZATION_TYPES,
  PARTICIPATION_MODES,
  REGION_IDS,
  RELATIONSHIP_STATUSES,
  RESPONSE_PHASES,
  SEVERITY_LEVELS,
  SOURCE_TYPES,
  STORY_CATEGORIES,
  TRUST_CLASSIFICATIONS,
  URGENCY_LEVELS,
  VERIFICATION_STATUSES,
  EVIDENCE_VERIFICATION_STATUSES,
} from "../src/domain/enums";
import {
  crisisSchema,
  crisisUpdateSchema,
  needSchema,
  organizationSchema,
  trustAssessmentSchema,
  organizationCrisisRelationshipSchema,
  donationAppealSchema,
  opportunitySchema,
  sourceSchema,
  evidenceRecordSchema,
  impactRecordSchema,
  storySchema,
  domainDatasetSchema,
  type Crisis,
  type DomainDataset,
} from "../src/domain/schemas";
import {
  getTrustClassification,
  isTrustedDonationOrganization,
} from "../src/domain/eligibility";

/**
 * Public read API handler core (ticket 12).
 *
 * This module is deliberately framework-free and Cloudflare-free: it
 * speaks only the standard Fetch `Request`/`Response` types, so unit
 * tests run it directly against an in-memory repository. The Worker
 * entry (`worker/index.ts`) is a thin adapter that binds it to a D1
 * repository. Responses are validated against the domain Zod schemas
 * from `src/domain` before serialisation — the contract is never
 * redefined here.
 *
 * Public visibility (ticket: "only published, approved information"):
 * - crises, crisis updates, organizations, stories: `published` only
 *   (updates/children also require a published parent crisis/org);
 * - relationships: `active` only, with published org and crisis;
 * - appeals: `active` only, verified destination, published org, and
 *   the org currently a trusted donation destination as of the
 *   dataset `capturedAt` (the same "as-of" rule `validateDataset`
 *   uses — an API must not silently re-age a curated dataset);
 * - opportunities: `open` only (the domain schema already requires
 *   verified/reviewed status, an application URL and a last-checked
 *   date for open opportunities), with published org/crisis;
 * - needs, trust assessments, impacts: no publication field in the
 *   contract, so visibility follows the published parent org/crisis;
 * - evidence: only when the related entity is itself public;
 * - sources: the attribution registry, always public.
 */

export interface DatasetRepository {
  loadDataset(): Promise<DomainDataset>;
}

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
  };
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CollectionBody<T> {
  data: T[];
  pagination: Pagination;
}

/** Lighter crisis payload for map/bounding-box queries (ticket 12). */
export interface CrisisMapItem {
  id: string;
  slug: string;
  name: string;
  category: Crisis["category"];
  status: Crisis["status"];
  regionIds: Crisis["regionIds"];
  location: Crisis["location"];
  severity: {
    level: Crisis["severity"]["level"];
    confidence: Crisis["severity"]["confidence"];
  };
  affectedPeople: Crisis["affectedPeople"];
  attribution: {
    sourceIds: string[];
    reviewedAt: string;
    confidence: Crisis["attribution"]["confidence"];
  };
}

const CACHE_CONTROL = "public, max-age=60, stale-while-revalidate=300";
const MAX_PAGE_SIZE = 100;

class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function badRequest(
  details: Record<string, string>,
  message = "Invalid request parameters"
): ApiError {
  return new ApiError(400, "invalid_request", message, details);
}

function notFound(message: string): ApiError {
  return new ApiError(404, "not_found", message);
}

/** The public subset of a dataset; see module docstring for the rules. */
export function buildPublicDataset(dataset: DomainDataset): DomainDataset {
  const asOf = new Date(dataset.capturedAt);
  const crises = dataset.crises.filter(
    (c) => c.publicationStatus === "published"
  );
  const crisisIds = new Set(crises.map((c) => c.id));
  const organizations = dataset.organizations.filter(
    (o) => o.publicationStatus === "published"
  );
  const organizationIds = new Set(organizations.map((o) => o.id));
  const orgById = new Map(organizations.map((o) => [o.id, o]));

  const crisisUpdates = dataset.crisisUpdates.filter(
    (u) => u.publicationStatus === "published" && crisisIds.has(u.crisisId)
  );
  const needs = dataset.needs.filter((n) => crisisIds.has(n.crisisId));
  const trustAssessments = dataset.trustAssessments.filter((t) =>
    organizationIds.has(t.organizationId)
  );
  const organizationCrisisRelationships =
    dataset.organizationCrisisRelationships.filter(
      (r) =>
        r.status === "active" &&
        organizationIds.has(r.organizationId) &&
        crisisIds.has(r.crisisId)
    );
  const donationAppeals = dataset.donationAppeals.filter((a) => {
    if (a.status !== "active") return false;
    if (a.destinationVerificationStatus !== "verified") return false;
    if (a.crisisId !== null && !crisisIds.has(a.crisisId)) return false;
    const org = orgById.get(a.organizationId);
    if (!org) return false;
    return isTrustedDonationOrganization(org, dataset.trustAssessments, asOf);
  });
  const opportunities = dataset.opportunities.filter(
    (o) =>
      o.status === "open" &&
      organizationIds.has(o.organizationId) &&
      (o.crisisId === null || crisisIds.has(o.crisisId))
  );
  const impactRecords = dataset.impactRecords.filter(
    (i) =>
      organizationIds.has(i.organizationId) &&
      (i.crisisId === null || crisisIds.has(i.crisisId))
  );
  const stories = dataset.stories.filter(
    (s) =>
      s.publicationStatus === "published" &&
      (s.crisisId === null || crisisIds.has(s.crisisId))
  );

  const publicRelatedIds: Record<string, Set<string>> = {
    crisis: crisisIds,
    "crisis-update": new Set(crisisUpdates.map((u) => u.id)),
    need: new Set(needs.map((n) => n.id)),
    organization: organizationIds,
    "trust-assessment": new Set(trustAssessments.map((t) => t.id)),
    "donation-appeal": new Set(donationAppeals.map((a) => a.id)),
    opportunity: new Set(opportunities.map((o) => o.id)),
    "impact-record": new Set(impactRecords.map((i) => i.id)),
    story: new Set(stories.map((s) => s.id)),
  };
  const evidenceRecords = dataset.evidenceRecords.filter((e) =>
    publicRelatedIds[e.relatedEntityType]?.has(e.relatedEntityId)
  );

  return {
    kind: dataset.kind,
    label: dataset.label,
    capturedAt: dataset.capturedAt,
    crises,
    crisisUpdates,
    needs,
    organizations,
    trustAssessments,
    organizationCrisisRelationships,
    donationAppeals,
    opportunities,
    sources: [...dataset.sources],
    evidenceRecords,
    impactRecords,
    stories,
  };
}

// ---------------------------------------------------------------------
// Query parameter validation
// ---------------------------------------------------------------------

interface ListParamsConfig {
  enumFilters?: Record<string, readonly string[]>;
  boolFilters?: readonly string[];
  stringFilters?: readonly string[];
  sorts: ReadonlySet<string>;
  defaultSort: string;
  allowBbox?: boolean;
  allowQ?: boolean;
}

interface ListParams {
  page: number;
  pageSize: number;
  sortField: string;
  sortDir: 1 | -1;
  values: Map<string, string>;
  bbox?: [number, number, number, number];
}

function parseListParams(
  searchParams: URLSearchParams,
  config: ListParamsConfig
): ListParams {
  const details: Record<string, string> = {};
  const allowed = new Set<string>([
    "page",
    "pageSize",
    "sort",
    ...Object.keys(config.enumFilters ?? {}),
    ...(config.boolFilters ?? []),
    ...(config.stringFilters ?? []),
    ...(config.allowBbox ? ["bbox"] : []),
    ...(config.allowQ ? ["q"] : []),
  ]);
  for (const key of searchParams.keys()) {
    if (!allowed.has(key)) {
      details[key] = `Unsupported query parameter "${key}"`;
    }
  }

  const values = new Map<string, string>();
  for (const [name, allowedValues] of Object.entries(
    config.enumFilters ?? {}
  )) {
    const raw = searchParams.get(name);
    if (raw === null) continue;
    if (!allowedValues.includes(raw)) {
      details[name] = `"${name}" must be one of: ${allowedValues.join(", ")}`;
    } else {
      values.set(name, raw);
    }
  }
  for (const name of config.boolFilters ?? []) {
    const raw = searchParams.get(name);
    if (raw === null) continue;
    if (raw !== "true" && raw !== "false") {
      details[name] = `"${name}" must be "true" or "false"`;
    } else {
      values.set(name, raw);
    }
  }
  for (const name of config.stringFilters ?? []) {
    const raw = searchParams.get(name);
    if (raw === null) continue;
    if (raw.trim() === "") {
      details[name] = `"${name}" must not be empty`;
    } else {
      values.set(name, raw);
    }
  }
  if (config.allowQ) {
    const raw = searchParams.get("q");
    if (raw !== null) {
      if (raw.trim() === "") details.q = `"q" must not be empty`;
      else values.set("q", raw);
    }
  }

  let bbox: [number, number, number, number] | undefined;
  if (config.allowBbox) {
    const raw = searchParams.get("bbox");
    if (raw !== null) {
      const parsed = parseBbox(raw);
      if (parsed === null) {
        details.bbox =
          `"bbox" must be "minLongitude,minLatitude,maxLongitude,maxLatitude" ` +
          `with longitudes in [-180, 180], latitudes in [-90, 90], min <= max`;
      } else {
        bbox = parsed;
      }
    }
  }

  const page = parseIntParam(searchParams, "page", 1, details);
  if (page !== null && page < 1)
    details.page = `"page" must be an integer >= 1`;
  const pageSize = parseIntParam(searchParams, "pageSize", 20, details);
  if (pageSize !== null && (pageSize < 1 || pageSize > MAX_PAGE_SIZE)) {
    details.pageSize = `"pageSize" must be an integer between 1 and ${MAX_PAGE_SIZE}`;
  }

  let sortField = config.defaultSort;
  let sortDir: 1 | -1 = 1;
  const rawSort = searchParams.get("sort");
  if (rawSort !== null) {
    const descending = rawSort.startsWith("-");
    const field = descending ? rawSort.slice(1) : rawSort;
    if (!config.sorts.has(field)) {
      details.sort = `"sort" must be one of: ${[...config.sorts].map((s) => `${s}, -${s}`).join(", ")}`;
    } else {
      sortField = field;
      sortDir = descending ? -1 : 1;
    }
  }

  if (Object.keys(details).length > 0) throw badRequest(details);
  return {
    page: page ?? 1,
    pageSize: pageSize ?? 20,
    sortField,
    sortDir,
    values,
    bbox,
  };
}

function parseIntParam(
  searchParams: URLSearchParams,
  name: string,
  fallback: number,
  details: Record<string, string>
): number | null {
  const raw = searchParams.get(name);
  if (raw === null) return fallback;
  if (!/^-?\d+$/.test(raw.trim())) {
    details[name] = `"${name}" must be an integer`;
    return null;
  }
  return Number.parseInt(raw, 10);
}

function parseBbox(raw: string): [number, number, number, number] | null {
  const parts = raw.split(",");
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => Number(p.trim()));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  const [minLon, minLat, maxLon, maxLat] = nums as [
    number,
    number,
    number,
    number,
  ];
  if (minLon < -180 || maxLon > 180 || minLat < -90 || maxLat > 90) return null;
  if (minLon > maxLon || minLat > maxLat) return null;
  return [minLon, minLat, maxLon, maxLat];
}

// ---------------------------------------------------------------------
// Sorting / pagination / search helpers
// ---------------------------------------------------------------------

const ENUM_SORT_FIELDS: Record<string, readonly string[]> = {
  severity: SEVERITY_LEVELS,
  urgencyLevel: URGENCY_LEVELS,
  classification: TRUST_CLASSIFICATIONS,
  confidence: CONFIDENCE_LEVELS,
  reliabilityClassification: CONFIDENCE_LEVELS,
};

function sortValue(item: object, field: string): unknown {
  if (field === "severity") {
    return (item as Crisis).severity?.level ?? null;
  }
  return (item as Record<string, unknown>)[field] ?? null;
}

function compareValues(field: string, a: unknown, b: unknown): number {
  const enumOrder = ENUM_SORT_FIELDS[field];
  if (enumOrder) {
    return enumOrder.indexOf(a as string) - enumOrder.indexOf(b as string);
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean")
    return Number(a) - Number(b);
  return String(a).localeCompare(String(b));
}

function applySort<T extends object>(
  items: readonly T[],
  field: string,
  dir: 1 | -1
): T[] {
  const sorted = [...items];
  sorted.sort((x, y) => {
    const av = sortValue(x, field);
    const bv = sortValue(y, field);
    if (av === null && bv === null) return compareIds(x, y);
    if (av === null) return 1;
    if (bv === null) return -1;
    const cmp = compareValues(field, av, bv) * dir;
    return cmp !== 0 ? cmp : compareIds(x, y);
  });
  return sorted;
}

function compareIds(a: object, b: object): number {
  return String((a as { id: unknown }).id).localeCompare(
    String((b as { id: unknown }).id)
  );
}

function applyQuery<T extends object>(
  items: readonly T[],
  getText: ((item: T) => string[]) | null,
  params: ListParams
): T[] {
  let result: T[] = [...items];
  const q = params.values.get("q");
  if (q !== undefined && getText) {
    const needle = q.toLowerCase();
    result = result.filter((item) =>
      getText(item).some((t) => t.toLowerCase().includes(needle))
    );
  }
  return applySort(result, params.sortField, params.sortDir);
}

function paginate<T>(
  items: readonly T[],
  params: ListParams
): CollectionBody<T> {
  const total = items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / params.pageSize);
  const start = (params.page - 1) * params.pageSize;
  return {
    data: [...items.slice(start, start + params.pageSize)],
    pagination: {
      page: params.page,
      pageSize: params.pageSize,
      total,
      totalPages,
    },
  };
}

function toMapItem(crisis: Crisis): CrisisMapItem {
  return {
    id: crisis.id,
    slug: crisis.slug,
    name: crisis.name,
    category: crisis.category,
    status: crisis.status,
    regionIds: crisis.regionIds,
    location: crisis.location,
    severity: {
      level: crisis.severity.level,
      confidence: crisis.severity.confidence,
    },
    affectedPeople: crisis.affectedPeople,
    attribution: {
      sourceIds: crisis.attribution.sourceIds,
      reviewedAt: crisis.attribution.reviewedAt,
      confidence: crisis.attribution.confidence,
    },
  };
}

function inBbox(
  crisis: Crisis,
  bbox: [number, number, number, number]
): boolean {
  if (crisis.location === null) return false;
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const { longitude, latitude } = crisis.location;
  return (
    longitude >= minLon &&
    longitude <= maxLon &&
    latitude >= minLat &&
    latitude <= maxLat
  );
}

// ---------------------------------------------------------------------
// Response plumbing
// ---------------------------------------------------------------------

function corsHeaders(): Record<string, string> {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, HEAD, OPTIONS",
    "access-control-allow-headers": "Content-Type, If-None-Match",
    "access-control-expose-headers": "ETag, Cache-Control, Content-Length",
    "access-control-max-age": "86400",
  };
}

/** Non-cryptographic content hash for ETag/conditional requests. */
function etagFor(body: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < body.length; i++) {
    hash ^= body.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `"${(hash >>> 0).toString(16)}-${body.length}"`;
}

function jsonResponse(
  request: Request,
  status: number,
  payload: unknown
): Response {
  const body = JSON.stringify(payload);
  const headers = new Headers(corsHeaders());
  headers.set("content-type", "application/json; charset=utf-8");
  let responseBody: BodyInit | null = body;

  if (status === 200) {
    const etag = etagFor(body);
    headers.set("etag", etag);
    headers.set("cache-control", CACHE_CONTROL);
    const ifNoneMatch = request.headers.get("if-none-match");
    if (ifNoneMatch !== null && ifNoneMatch.replace(/^W\//, "") === etag) {
      return new Response(null, { status: 304, headers });
    }
  }
  if (request.method === "HEAD") {
    headers.set(
      "content-length",
      String(new TextEncoder().encode(body).byteLength)
    );
    responseBody = null;
  }
  return new Response(responseBody, { status, headers });
}

function errorResponse(request: Request, error: ApiError): Response {
  const body: ErrorBody = {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  };
  const res = jsonResponse(request, error.status, body);
  if (error.status === 405) {
    const headers = new Headers(res.headers);
    headers.set("allow", "GET, HEAD, OPTIONS");
    return new Response(res.body, { status: res.status, headers });
  }
  return res;
}

/** Validate items against a domain schema before serialisation. */
function validated<T>(schema: z.ZodType<T>, items: readonly unknown[]): T[] {
  return items.map((item) => {
    const result = schema.safeParse(item);
    if (!result.success) {
      throw new ApiError(500, "internal_error", "Internal error");
    }
    return result.data;
  });
}

function listRaw<T extends object>(
  request: Request,
  items: readonly T[],
  params: ListParams,
  schema: z.ZodType,
  project?: (item: T) => unknown
): Response {
  const slice = paginate(items, params);
  const data = validated(schema, slice.data);
  const payload = project ? data.map((d) => project(d as T)) : data;
  return jsonResponse(request, 200, {
    data: payload,
    pagination: slice.pagination,
  });
}

function detail<T>(
  request: Request,
  schema: z.ZodType<T>,
  item: T | undefined,
  label: string,
  slug: string
): Response {
  if (!item) throw notFound(`${label} not found: "${slug}"`);
  const [validatedItem] = validated(schema, [item]);
  return jsonResponse(request, 200, { data: validatedItem });
}

// ---------------------------------------------------------------------
// Route handling
// ---------------------------------------------------------------------

export async function handleApiRequest(
  request: Request,
  repo: DatasetRepository
): Promise<Response> {
  try {
    return await dispatch(request, repo);
  } catch (error) {
    if (error instanceof ApiError) {
      // Header-carrying errors (405) are rebuilt with extra headers here.
      if (error.status === 405) {
        const res = errorResponse(request, error);
        return res;
      }
      return errorResponse(request, error);
    }
    console.error(
      "[saveworld-api]",
      error instanceof Error ? error.message : "unknown error"
    );
    return errorResponse(
      request,
      new ApiError(500, "internal_error", "Internal error")
    );
  }
}

async function dispatch(
  request: Request,
  repo: DatasetRepository
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (method !== "GET" && method !== "HEAD") {
    throw new ApiError(
      405,
      "method_not_allowed",
      "Only GET, HEAD and OPTIONS are supported"
    );
  }

  if (path === "/health") {
    return jsonResponse(request, 200, { status: "ok" });
  }

  const segments = path.split("/").filter(Boolean);
  if (segments[0] !== "v1" || segments.length < 2) {
    throw notFound(`No route for "${path}"`);
  }
  const resource = segments[1] as string;
  const slug = segments[2] as string | undefined;
  if (segments.length > 3) throw notFound(`No route for "${path}"`);

  const dataset = buildPublicDataset(await repo.loadDataset());
  const params = url.searchParams;

  switch (resource) {
    case "dataset": {
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      rejectParams(params, new Set());
      const validatedDataset = domainDatasetSchema.safeParse(dataset);
      if (!validatedDataset.success) {
        throw new ApiError(500, "internal_error", "Internal error");
      }
      return jsonResponse(request, 200, validatedDataset.data);
    }
    case "crises": {
      const listParams = parseListParams(params, {
        enumFilters: {
          status: CRISIS_STATUSES,
          category: CRISIS_CATEGORIES,
          region: REGION_IDS,
        },
        boolFilters: ["featured"],
        sorts: new Set([
          "name",
          "createdAt",
          "updatedAt",
          "severity",
          "status",
          "category",
        ]),
        defaultSort: "name",
        allowBbox: true,
        allowQ: true,
      });
      let items = dataset.crises;
      if (listParams.values.has("status"))
        items = items.filter(
          (i) => i.status === listParams.values.get("status")
        );
      if (listParams.values.has("category"))
        items = items.filter(
          (i) => i.category === listParams.values.get("category")
        );
      if (listParams.values.has("region"))
        items = items.filter((i) =>
          i.regionIds.includes(listParams.values.get("region") as never)
        );
      if (listParams.values.has("featured")) {
        const featured = listParams.values.get("featured") === "true";
        items = items.filter((i) => i.editorialFeatured === featured);
      }
      if (listParams.bbox)
        items = items.filter((i) =>
          inBbox(i, listParams.bbox as [number, number, number, number])
        );
      const sorted = applyQuery(
        items,
        (i) => [i.name, i.description],
        listParams
      );
      if (slug !== undefined) {
        rejectParams(params, new Set());
        return detail(
          request,
          crisisSchema,
          crisisBySlug(dataset.crises, slug),
          "Crisis",
          slug
        );
      }
      if (listParams.bbox) {
        return listRaw(request, sorted, listParams, crisisSchema, toMapItem);
      }
      return listRaw(request, sorted, listParams, crisisSchema);
    }
    case "crisis-updates": {
      const listParams = parseListParams(params, {
        stringFilters: ["crisisId"],
        enumFilters: { verificationStatus: EVIDENCE_VERIFICATION_STATUSES },
        sorts: new Set(["developmentAt", "headline"]),
        defaultSort: "developmentAt",
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.crisisUpdates;
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("verificationStatus"))
        items = items.filter(
          (i) =>
            i.verificationStatus === listParams.values.get("verificationStatus")
        );
      return listRaw(
        request,
        applyQuery(items, null, listParams),
        listParams,
        crisisUpdateSchema
      );
    }
    case "needs": {
      const listParams = parseListParams(params, {
        stringFilters: ["crisisId"],
        enumFilters: {
          category: NEED_CATEGORIES,
          urgencyLevel: URGENCY_LEVELS,
          responsePhase: RESPONSE_PHASES,
        },
        sorts: new Set(["category", "urgencyLevel", "responsePhase"]),
        defaultSort: "category",
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.needs;
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("category"))
        items = items.filter(
          (i) => i.category === listParams.values.get("category")
        );
      if (listParams.values.has("urgencyLevel"))
        items = items.filter(
          (i) => i.urgencyLevel === listParams.values.get("urgencyLevel")
        );
      if (listParams.values.has("responsePhase"))
        items = items.filter(
          (i) => i.responsePhase === listParams.values.get("responsePhase")
        );
      return listRaw(
        request,
        applyQuery(items, null, listParams),
        listParams,
        needSchema
      );
    }
    case "organizations": {
      const listParams = parseListParams(params, {
        enumFilters: {
          organizationType: ORGANIZATION_TYPES,
          region: REGION_IDS,
          focusArea: NEED_CATEGORIES,
          trustClassification: TRUST_CLASSIFICATIONS,
        },
        sorts: new Set(["name", "createdAt", "updatedAt", "organizationType"]),
        defaultSort: "name",
        allowQ: true,
      });
      if (slug !== undefined) {
        rejectParams(params, new Set());
        return detail(
          request,
          organizationSchema,
          organizationBySlug(dataset.organizations, slug),
          "Organization",
          slug
        );
      }
      let items = dataset.organizations;
      if (listParams.values.has("organizationType"))
        items = items.filter(
          (i) =>
            i.organizationType === listParams.values.get("organizationType")
        );
      if (listParams.values.has("region"))
        items = items.filter((i) =>
          i.geographicOperations.includes(
            listParams.values.get("region") as never
          )
        );
      if (listParams.values.has("focusArea"))
        items = items.filter((i) =>
          i.focusAreas.includes(listParams.values.get("focusArea") as never)
        );
      if (listParams.values.has("trustClassification")) {
        const wanted = listParams.values.get("trustClassification");
        items = items.filter(
          (i) => getTrustClassification(i, dataset.trustAssessments) === wanted
        );
      }
      return listRaw(
        request,
        applyQuery(items, (i) => [i.name, i.description], listParams),
        listParams,
        organizationSchema
      );
    }
    case "trust-assessments": {
      const listParams = parseListParams(params, {
        stringFilters: ["organizationId"],
        enumFilters: { classification: TRUST_CLASSIFICATIONS },
        sorts: new Set(["assessedAt", "classification"]),
        defaultSort: "assessedAt",
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.trustAssessments;
      if (listParams.values.has("organizationId"))
        items = items.filter(
          (i) => i.organizationId === listParams.values.get("organizationId")
        );
      if (listParams.values.has("classification"))
        items = items.filter(
          (i) => i.classification === listParams.values.get("classification")
        );
      return listRaw(
        request,
        applyQuery(items, null, listParams),
        listParams,
        trustAssessmentSchema
      );
    }
    case "organization-crisis-relationships": {
      const listParams = parseListParams(params, {
        stringFilters: ["organizationId", "crisisId"],
        enumFilters: {
          role: ORGANIZATION_CRISIS_ROLES,
          status: RELATIONSHIP_STATUSES,
        },
        sorts: new Set(["lastConfirmedAt", "role"]),
        defaultSort: "lastConfirmedAt",
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.organizationCrisisRelationships;
      if (listParams.values.has("organizationId"))
        items = items.filter(
          (i) => i.organizationId === listParams.values.get("organizationId")
        );
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("role"))
        items = items.filter((i) => i.role === listParams.values.get("role"));
      if (listParams.values.has("status"))
        items = items.filter(
          (i) => i.status === listParams.values.get("status")
        );
      return listRaw(
        request,
        applyQuery(items, null, listParams),
        listParams,
        organizationCrisisRelationshipSchema
      );
    }
    case "appeals": {
      const listParams = parseListParams(params, {
        stringFilters: ["organizationId", "crisisId"],
        enumFilters: {
          appealType: APPEAL_TYPES,
          status: APPEAL_STATUSES,
          destinationVerificationStatus: DESTINATION_VERIFICATION_STATUSES,
        },
        sorts: new Set(["title", "appealType", "status"]),
        defaultSort: "title",
        allowQ: true,
      });
      if (slug !== undefined) {
        rejectParams(params, new Set());
        // Donation appeals have no slug in the domain contract; detail is by id.
        return detail(
          request,
          donationAppealSchema,
          dataset.donationAppeals.find((i) => i.id === slug),
          "Donation appeal",
          slug
        );
      }
      let items = dataset.donationAppeals;
      if (listParams.values.has("organizationId"))
        items = items.filter(
          (i) => i.organizationId === listParams.values.get("organizationId")
        );
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("appealType"))
        items = items.filter(
          (i) => i.appealType === listParams.values.get("appealType")
        );
      if (listParams.values.has("status"))
        items = items.filter(
          (i) => i.status === listParams.values.get("status")
        );
      if (listParams.values.has("destinationVerificationStatus"))
        items = items.filter(
          (i) =>
            i.destinationVerificationStatus ===
            listParams.values.get("destinationVerificationStatus")
        );
      return listRaw(
        request,
        applyQuery(items, (i) => [i.title, i.description], listParams),
        listParams,
        donationAppealSchema
      );
    }
    case "opportunities": {
      const listParams = parseListParams(params, {
        stringFilters: ["organizationId", "crisisId", "skill"],
        enumFilters: {
          opportunityType: OPPORTUNITY_TYPES,
          participationMode: PARTICIPATION_MODES,
          verificationStatus: VERIFICATION_STATUSES,
          status: OPPORTUNITY_STATUSES,
        },
        sorts: new Set([
          "title",
          "closingAt",
          "lastCheckedAt",
          "opportunityType",
        ]),
        defaultSort: "title",
        allowQ: true,
      });
      if (slug !== undefined) {
        rejectParams(params, new Set());
        return detail(
          request,
          opportunitySchema,
          opportunityBySlug(dataset.opportunities, slug),
          "Opportunity",
          slug
        );
      }
      let items = dataset.opportunities;
      if (listParams.values.has("organizationId"))
        items = items.filter(
          (i) => i.organizationId === listParams.values.get("organizationId")
        );
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("skill")) {
        const skill = (listParams.values.get("skill") as string).toLowerCase();
        items = items.filter((i) =>
          i.skills.some((s) => s.toLowerCase().includes(skill))
        );
      }
      if (listParams.values.has("opportunityType"))
        items = items.filter(
          (i) => i.opportunityType === listParams.values.get("opportunityType")
        );
      if (listParams.values.has("participationMode"))
        items = items.filter(
          (i) =>
            i.participationMode === listParams.values.get("participationMode")
        );
      if (listParams.values.has("verificationStatus"))
        items = items.filter(
          (i) =>
            i.verificationStatus === listParams.values.get("verificationStatus")
        );
      if (listParams.values.has("status"))
        items = items.filter(
          (i) => i.status === listParams.values.get("status")
        );
      return listRaw(
        request,
        applyQuery(items, (i) => [i.title, i.description], listParams),
        listParams,
        opportunitySchema
      );
    }
    case "sources": {
      const listParams = parseListParams(params, {
        enumFilters: {
          sourceType: SOURCE_TYPES,
          reliabilityClassification: CONFIDENCE_LEVELS,
        },
        boolFilters: ["isOfficialSource"],
        sorts: new Set(["name", "reliabilityClassification", "sourceType"]),
        defaultSort: "name",
        allowQ: true,
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.sources;
      if (listParams.values.has("sourceType"))
        items = items.filter(
          (i) => i.sourceType === listParams.values.get("sourceType")
        );
      if (listParams.values.has("reliabilityClassification"))
        items = items.filter(
          (i) =>
            i.reliabilityClassification ===
            listParams.values.get("reliabilityClassification")
        );
      if (listParams.values.has("isOfficialSource")) {
        const official = listParams.values.get("isOfficialSource") === "true";
        items = items.filter((i) => i.isOfficialSource === official);
      }
      return listRaw(
        request,
        applyQuery(
          items,
          (i) => [i.name, i.publisher, i.description],
          listParams
        ),
        listParams,
        sourceSchema
      );
    }
    case "evidence": {
      const listParams = parseListParams(params, {
        stringFilters: ["sourceId", "relatedEntityId"],
        enumFilters: {
          verificationStatus: EVIDENCE_VERIFICATION_STATUSES,
          confidence: CONFIDENCE_LEVELS,
          relatedEntityType: [
            "crisis",
            "crisis-update",
            "need",
            "organization",
            "trust-assessment",
            "donation-appeal",
            "opportunity",
            "impact-record",
            "story",
          ],
        },
        sorts: new Set([
          "publishedAt",
          "retrievedAt",
          "verificationStatus",
          "confidence",
        ]),
        defaultSort: "publishedAt",
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.evidenceRecords;
      if (listParams.values.has("sourceId"))
        items = items.filter(
          (i) => i.sourceId === listParams.values.get("sourceId")
        );
      if (listParams.values.has("relatedEntityId"))
        items = items.filter(
          (i) => i.relatedEntityId === listParams.values.get("relatedEntityId")
        );
      if (listParams.values.has("relatedEntityType"))
        items = items.filter(
          (i) =>
            i.relatedEntityType === listParams.values.get("relatedEntityType")
        );
      if (listParams.values.has("verificationStatus"))
        items = items.filter(
          (i) =>
            i.verificationStatus === listParams.values.get("verificationStatus")
        );
      if (listParams.values.has("confidence"))
        items = items.filter(
          (i) => i.confidence === listParams.values.get("confidence")
        );
      return listRaw(
        request,
        applyQuery(items, null, listParams),
        listParams,
        evidenceRecordSchema
      );
    }
    case "impact-records": {
      const listParams = parseListParams(params, {
        stringFilters: ["organizationId", "crisisId"],
        enumFilters: {
          category: IMPACT_CATEGORIES,
          verificationStatus: IMPACT_VERIFICATION_STATUSES,
        },
        sorts: new Set(["publishedAt", "category", "verificationStatus"]),
        defaultSort: "publishedAt",
      });
      if (slug !== undefined) throw notFound(`No route for "${path}"`);
      let items = dataset.impactRecords;
      if (listParams.values.has("organizationId"))
        items = items.filter(
          (i) => i.organizationId === listParams.values.get("organizationId")
        );
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("category"))
        items = items.filter(
          (i) => i.category === listParams.values.get("category")
        );
      if (listParams.values.has("verificationStatus"))
        items = items.filter(
          (i) =>
            i.verificationStatus === listParams.values.get("verificationStatus")
        );
      return listRaw(
        request,
        applyQuery(items, null, listParams),
        listParams,
        impactRecordSchema
      );
    }
    case "stories": {
      const listParams = parseListParams(params, {
        stringFilters: ["crisisId", "organizationId"],
        enumFilters: { category: STORY_CATEGORIES },
        sorts: new Set(["publishedAt", "title", "category"]),
        defaultSort: "publishedAt",
        allowQ: true,
      });
      if (slug !== undefined) {
        rejectParams(params, new Set());
        return detail(
          request,
          storySchema,
          storyBySlug(dataset.stories, slug),
          "Story",
          slug
        );
      }
      let items = dataset.stories;
      if (listParams.values.has("crisisId"))
        items = items.filter(
          (i) => i.crisisId === listParams.values.get("crisisId")
        );
      if (listParams.values.has("organizationId"))
        items = items.filter((i) =>
          i.organizationIds.includes(
            listParams.values.get("organizationId") as string
          )
        );
      if (listParams.values.has("category"))
        items = items.filter(
          (i) => i.category === listParams.values.get("category")
        );
      return listRaw(
        request,
        applyQuery(items, (i) => [i.title, i.summary], listParams),
        listParams,
        storySchema
      );
    }
    default:
      throw notFound(`No route for "${path}"`);
  }
}

function rejectParams(
  searchParams: URLSearchParams,
  allowed: ReadonlySet<string>
): void {
  const details: Record<string, string> = {};
  for (const key of searchParams.keys()) {
    if (!allowed.has(key))
      details[key] = `Unsupported query parameter "${key}"`;
  }
  if (Object.keys(details).length > 0) throw badRequest(details);
}

function crisisBySlug(
  items: readonly Crisis[],
  slug: string
): Crisis | undefined {
  return items.find((i) => i.slug === slug);
}

function organizationBySlug<T extends { slug: string }>(
  items: readonly T[],
  slug: string
): T | undefined {
  return items.find((i) => i.slug === slug);
}

function opportunityBySlug<T extends { slug: string }>(
  items: readonly T[],
  slug: string
): T | undefined {
  return items.find((i) => i.slug === slug);
}

function storyBySlug<T extends { slug: string }>(
  items: readonly T[],
  slug: string
): T | undefined {
  return items.find((i) => i.slug === slug);
}
