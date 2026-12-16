# SAVE THE WORLD

Global humanitarian intelligence and action platform: discover humanitarian
emergencies, understand needs, find trustworthy organizations, and contribute
money, time, skills, or resources through official organizational channels.

Core journey: DISCOVER, UNDERSTAND, MATCH, ACT, MEASURE.

`spec.md` is the canonical product and engineering specification. Product
principles in `spec.md` take precedence over convenience.

## Status

Ticket 01 foundation: deployed app shell and project foundations. The global
shell (navigation, search entry point, footer, loading/error/empty states),
placeholder routes, test foundations, and Cloudflare Pages configuration are
in place. Crisis features, data, globe, map, directory, and profiles arrive in
later tickets; placeholder pages contain no crisis content.

Public discovery works without an account and without WebGL. The platform
never collects donations; contributions go directly to official organizations.

## Stack

- React + TypeScript + Vite, client-first, route-level code splitting
- React Router (stable shareable routes), Tailwind CSS
- Package manager: pnpm (lockfile committed, dependencies pinned)
- Testing: Vitest + React Testing Library, Playwright
- Deployment: Cloudflare Pages via Wrangler

## Prerequisites

- Node 24
- pnpm 12

## Data flow: frontend reads the D1-backed API (ticket 13)

Production pages fetch the whole public dataset from
`GET /v1/dataset` on the Workers read API (ticket 12; D1 `saveworld-db`
seeded from `src/domain/seed-data.ts`). The response is validated with
`domainDatasetSchema` before render; pending shows `LoadingState`,
failure shows `ErrorState` with retry. There is **no fallback to bundled
sample data** — an API failure never presents stale sample content as
live (spec §5). Freshness is still assessed client-side at
`dataset.capturedAt`, identical to the pre-migration behaviour.

- Base URL: `VITE_API_BASE_URL` (see `.env.example`); unset defaults to
  the deployed worker. Local: `pnpm run dev:api` serves the worker on
  `http://localhost:8787` — set `VITE_API_BASE_URL=http://localhost:8787`.
- Parity (ticket 13): live `/v1/dataset` was compared record-for-record
  against the seed — identical counts and attribution on every
  collection, except appeals for untrusted organizations, which the
  server-side visibility rules correctly exclude from public reads
  (e.g. `appeal-example-collective` for the untrusted example
  collective). Worker repo tests additionally prove the lossless
  seed → D1 → schema round trip.
- E2E stays hermetic: Playwright intercepts `**/v1/dataset` and fulfils
  it from the seed fixture (`e2e/fixtures.ts`), plus an API-failure
  spec proving the honest error state.
- Rollback: redeploy the previous Pages build (the worker/D1 seeding
  is unchanged and idempotent — `scripts/seed-d1.mjs` upserts);
  no data migration is needed to roll the frontend back.

## Commands

| Command                 | Purpose                                            |
| ----------------------- | -------------------------------------------------- |
| `pnpm install`          | Install pinned dependencies                        |
| `pnpm run dev`          | Start the Vite dev server                          |
| `pnpm run typecheck`    | TypeScript project check                           |
| `pnpm run test`         | Unit/component tests (Vitest + RTL)                |
| `pnpm run test:e2e`     | Browser smoke tests (Playwright, chromium + pixel) |
| `pnpm run build`        | Production build to `dist/`                        |
| `pnpm run preview`      | Preview the production build                       |
| `pnpm run deploy:pages` | Build and deploy to Cloudflare Pages               |

First Playwright run needs browsers: `pnpm exec playwright install chromium`.

## Deployment (Cloudflare Pages)

- Project name: `saveworld` (see `wrangler.toml`)
- Build command: `pnpm run build`
- Build output directory: `dist`
- SPA direct-route access is handled by `public/_redirects`
  (`/* /index.html 200`), copied into `dist/` at build time
- No secrets in source or browser bundles; use Cloudflare bindings later

Manual deploy from a machine with Wrangler credentials:

```sh
pnpm run deploy:pages
```

If the Pages project does not exist yet in the account, create it once
(Wrangler 4.173 delegates Pages commands to Workers; `--force` bypasses
that delegation for project creation only):

```sh
pnpm exec wrangler pages project create saveworld --production-branch main --force
```

## Structure

- `src/App.tsx` — routes (lazy, route-level code splitting)
- `src/components/layout/AppShell.tsx` — global shell: skip link, banner,
  primary navigation, search entry point, mobile menu, footer
- `src/components/states/` — loading, error, and empty states; error boundary
- `src/pages/` — home, placeholder pages, search placeholder, not found
- `e2e/` — Playwright smoke tests against the production build

## Domain data contract (`src/domain/`)

Shared, framework-light contract for globe (03), map/directory (04),
crisis profile (05), organizations (07), donate (10), and impact (11):

- `enums.ts` — status/category/trust/freshness vocabularies
- `schemas.ts` — strict Zod schemas and inferred types for Crisis,
  CrisisUpdate, Need, Organization, TrustAssessment, relationship,
  DonationAppeal, Opportunity, Source, EvidenceRecord, ImpactRecord,
  Story, and the whole `DomainDataset`
- `freshness.ts` — `computeFreshness` (current ≤30d, aging ≤90d,
  stale >90d, unknown when no usable date)
- `eligibility.ts` — trust eligibility: only a current VERIFIED or
  REVIEWED assessment counts; UNVERIFIED is never a trusted donation
  destination. Trust and crisis relevance are separate axes.
- `opportunity-gap.ts` — `assessOpportunityGap` returns independent
  evidence dimensions plus `under-addressed` / `sufficient-evidence` /
  `insufficient-evidence`; there is no composite score anywhere
- `filters.ts` — shared globe/map/directory filter state, selected
  crisis, and pure matchers (`createDefaultFilters`, `selectCrisis`,
  `applyCrisisFilters`, `applyOrganizationFilters`,
  `applyNeedFilters`, `applyOpportunityFilters`)
- `validate-dataset.ts` — referential and policy validation
  (`validateDataset` returns issues; empty means valid)
- `seed-data.ts` — `sampleDataset` (alias `SEED_DATASET`), a
  `kind: "sample"` curated dataset parsed at import. The frontend
  runtime no longer imports it (ticket 13): it remains the source for
  worker seeding (`worker/seed.ts`), worker/domain tests, and test
  fixtures. It is labelled illustrative sample data, never live crisis
  information. Unknown
  quantities stay `null` with `dataStatus: "unknown"`; missing data is
  never rendered as zero or absence of need. Funds requested, pledged,
  received, and assistance delivered are distinct fields on appeals.

Later tickets should import from `src/domain` (relative paths; there
is no `@/` alias) and must not invent parallel types or scores.
