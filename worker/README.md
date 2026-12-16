# saveworld-api — Workers public read API + D1 model (ticket 12)

Expand step of the static-to-backend migration. The frontend still runs
100% on the seeded static dataset in `src/domain/seed-data.ts`; nothing
here is wired into the UI yet (ticket 13 switches domains independently).
This directory adds: a D1 relational model (`migrations/`), an idempotent
seed generated from the single domain contract, and a framework-minimal
Cloudflare Worker serving public **read-only** endpoints whose payloads
validate against the existing `src/domain` Zod schemas before serialising.

## Layout

| File                       | Role                                                                                                                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `worker/index.ts`          | Worker entrypoint: thin D1-binding adapter only.                                                                                                                              |
| `worker/handler.ts`        | Framework-free handler core (standard Fetch types). Routing, visibility, filtering/sorting/pagination/bbox, envelopes, errors, cache headers. Unit-tested without Cloudflare. |
| `worker/repo.ts`           | `D1DatasetRepository`: loads the full dataset from D1 rows via `mapping.ts`.                                                                                                  |
| `worker/mapping.ts`        | Domain entity <-> D1 row conversions (see column strategy below).                                                                                                             |
| `worker/seed.ts`           | `buildSeedSql(dataset)` / `applySeed(db, dataset)`: idempotent upserts by `id`.                                                                                               |
| `worker/seed.sql`          | Generated seed (do not edit; regenerate — see below).                                                                                                                         |
| `worker/d1.ts`             | Structural D1 interface (no `@cloudflare/workers-types` pin needed).                                                                                                          |
| `migrations/0001_init.sql` | D1 schema: 12 entity tables + `dataset_meta`.                                                                                                                                 |
| `wrangler.api.toml`        | Worker config. **Not** the root `wrangler.toml`: Pages deploys stay untouched.                                                                                                |

## Data model

Tables mirror the domain contract entity-for-entity (`crises`,
`crisis_updates`, `needs`, `organizations`, `trust_assessments`,
`organization_crisis_relationships`, `donation_appeals`, `opportunities`,
`sources`, `evidence_records`, `impact_records`, `stories`) plus a
`dataset_meta` singleton (`kind`, `label`, `captured_at`).

Column strategy (justification):

- **Scalar/filterable fields are real columns** — ids, slugs (UNIQUE),
  statuses, classifications, foreign keys, dates (ISO TEXT), and
  booleans (INTEGER 0/1, converted in `mapping.ts`).
- **`attribution` is flattened** to `attr_source_ids` (id list),
  `attr_published_at`, `attr_retrieved_at`, `attr_reviewed_at`,
  `attr_confidence` columns: every Phase-1 entity carries source/date/
  confidence attribution, and it must be queryable and preserved verbatim.
- **Crisis location/severity are flattened** (`latitude`, `longitude`,
  `location_precision`, `location_label`, `severity_level`,
  `severity_basis`, `severity_confidence`) so bounding-box map queries
  run in SQL and severity is filterable/sortable.
- **JSON TEXT columns only where the schema is genuinely nested or an
  array**: reported quantities, money/funding (requested/pledged/received/
  delivered kept distinct), key statistics, documented response,
  accountability links, programmes, decision history, evidence-id arrays,
  skills, region/focus arrays, media references, countries-served.
  These are payloads read whole with their entity, never filtered on.
- Foreign keys enforce parent existence (seed order is FK-safe);
  JSON arrays of ids (e.g. `attr_source_ids`) intentionally carry no FK.

## Endpoints (all GET/HEAD, read-only, no auth)

Base path is `/v1`. Detail routes are by `slug`, except appeals which
have no slug in the contract and are addressed by `id`.

| Endpoint                                               | Returns                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------- |
| `GET /health`                                          | `{ status: "ok" }`                                                  |
| `GET /v1/dataset`                                      | Whole public `DomainDataset` (identical shape to the seed contract) |
| `GET /v1/crises`, `GET /v1/crises/:slug`               | Crises; with `bbox` param returns lighter map items                 |
| `GET /v1/crisis-updates`                               | Crisis updates                                                      |
| `GET /v1/needs`                                        | Needs                                                               |
| `GET /v1/organizations`, `GET /v1/organizations/:slug` | Organizations                                                       |
| `GET /v1/trust-assessments`                            | Trust assessments                                                   |
| `GET /v1/organization-crisis-relationships`            | Org–crisis relationships                                            |
| `GET /v1/appeals`, `GET /v1/appeals/:id`               | Donation appeals                                                    |
| `GET /v1/opportunities`, `GET /v1/opportunities/:slug` | Opportunities                                                       |
| `GET /v1/sources`                                      | Sources                                                             |
| `GET /v1/evidence`                                     | Evidence records                                                    |
| `GET /v1/impact-records`                               | Impact records                                                      |
| `GET /v1/stories`, `GET /v1/stories/:slug`             | Stories                                                             |

Collection envelope: `{ data: [...], pagination: { page, pageSize, total, totalPages } }`.
Detail envelope: `{ data: {...} }`. Error envelope:
`{ error: { code, message, details? } }` with stable codes
`not_found` (404), `invalid_request` (400), `method_not_allowed` (405),
`internal_error` (500, never leaks exception text).

Query parameters (per collection, allowlisted — unknown params are 400):

- `page` (>=1), `pageSize` (1–100, default 20)
- `sort=<field>` / `sort=-<field>` (allowlisted per collection, nulls last, id tie-break)
- `q=<text>` case-insensitive substring search where offered
  (crises, organizations, appeals, opportunities, sources, stories)
- entity filters matching the contract fields (e.g. `status`,
  `region`, `organizationId`, `crisisId`, `skill`, `category`,
  `trustClassification`); enum filters are validated
- crises only: `bbox=minLon,minLat,maxLon,maxLat` — returns the lighter
  map payload (`id/slug/name/category/status/regionIds/location/
severity{level,confidence}/affectedPeople/attribution`, no narrative)

Public visibility — unpublished/unapproved records are **never** returned:

- crises, crisis updates, organizations, stories: `published` only
  (children also require a published parent)
- relationships: `active` only, published org + crisis
- appeals: `active` only, verified destination, published org, and the
  org is a trusted donation destination (VERIFIED/REVIEWED, unexpired)
  **as of the dataset `capturedAt`** — the same as-of rule the domain
  validator uses, so serving never silently re-ages curated data
- opportunities: `open` only, published org/crisis
- needs/trust/impacts follow their published parent; evidence follows
  the visibility of the entity it supports; sources are always public

Headers: `Content-Type: application/json`, CORS `Access-Control-Allow-Origin: *`
(GET/HEAD/OPTIONS), `Cache-Control: public, max-age=60, stale-while-revalidate=300`,
strong-ish quoted `ETag` with `If-None-Match` -> 304. HEAD omits the body.

## Local development

Requires the pinned wrangler (repo devDependency). No secrets are needed;
if you ever add any, use `.dev.vars` locally (git-ignored) — never commit them.

```sh
pnpm install
pnpm run db:migrate:local   # wrangler d1 migrations apply (local D1)
pnpm run db:seed:local      # idempotent seed into local D1 (safe to re-run)
pnpm run dev:api            # wrangler dev with local D1

curl http://localhost:8787/health
curl "http://localhost:8787/v1/crises?pageSize=2"
curl "http://localhost:8787/v1/crises?bbox=30,15,31,16"
curl http://localhost:8787/v1/organizations/unhcr
curl http://localhost:8787/v1/dataset
```

`wrangler dev` uses a local D1 by default, so the placeholder
`database_id` in `wrangler.api.toml` is fine locally.

## Remote provisioning (done in ticket 12)

Database `saveworld-db` (`714ffcc3-06ac-4870-8223-2f8681280743`) was
created, migrated, and seeded; the worker is deployed at
https://saveworld-api.shipblueprint.workers.dev (version
`c3603946-e4eb-46c8-93b9-d950f1bb85b0` at ticket-12 verification). The
steps below reproduce that from scratch if the database is ever recreated.

```sh
pnpm exec wrangler d1 create saveworld-db
# paste the printed database_id into wrangler.api.toml (replace placeholder)
pnpm run db:migrate:remote
pnpm run db:seed:remote     # idempotent; safe to re-run
pnpm run deploy:api
```

`deploy:pages` is unchanged and still deploys only the frontend.

## Regenerating the seed

`worker/seed.sql` is generated from `sampleDataset` by `worker/seed.ts`.
After any seed-data change:

```sh
SAVEWORLD_GENERATE_SEED_SQL=1 pnpm exec vitest run worker/repo.test.ts -t generates
```

A drift test fails CI if the committed `seed.sql` differs from a fresh
generation. `worker/repo.test.ts` also proves, against a real in-memory
SQLite with foreign keys on: migration + double-seed idempotency, and a
lossless dataset -> rows -> repository -> `domainDatasetSchema` round-trip.

## Tests

```sh
pnpm exec vitest run worker/   # handler core + mapping + repo/seed
pnpm run typecheck             # includes tsconfig.worker.json
```
