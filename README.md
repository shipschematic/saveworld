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

## Commands

| Command                 | Purpose                                              |
| ----------------------- | ---------------------------------------------------- |
| `pnpm install`          | Install pinned dependencies                          |
| `pnpm run dev`          | Start the Vite dev server                            |
| `pnpm run typecheck`    | TypeScript project check                             |
| `pnpm run test`         | Unit/component tests (Vitest + RTL)                  |
| `pnpm run test:e2e`     | Browser smoke tests (Playwright, chromium + pixel)   |
| `pnpm run build`        | Production build to `dist/`                          |
| `pnpm run preview`      | Preview the production build                         |
| `pnpm run deploy:pages` | Build and deploy to Cloudflare Pages                 |
| `pnpm run deploy:surge` | Build and deploy static site to `saveworld.surge.sh` |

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

## Deployment (Surge — static)

The frontend is a purely static site: pages render from the bundled seed
dataset (`src/domain/seed-data.ts`) and make no API calls, so it can also be
hosted on Surge without any backend:

```sh
pnpm run deploy:surge
```

This builds to `dist/` and deploys it to `saveworld.surge.sh` with the
Surge CLI (`surge` must be on PATH; otherwise use
`pnpm dlx surge dist saveworld.surge.sh`). Surge ignores the Cloudflare
`public/_redirects` file, so the build copies `dist/index.html` to
`dist/200.html` (`scripts/prepare-surge.mjs`), which Surge serves as the
SPA fallback for direct routes such as `/crises`. `CNAME` and `.surge/` in
the repo root are git-ignored local deployment artefacts — never commit
them. The Cloudflare Pages deploy above remains a valid alternative.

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
  `kind: "sample"` curated dataset parsed at import. It is labelled
  illustrative sample data, never live crisis information. Unknown
  quantities stay `null` with `dataStatus: "unknown"`; missing data is
  never rendered as zero or absence of need. Funds requested, pledged,
  received, and assistance delivered are distinct fields on appeals.

Later tickets should import from `src/domain` (relative paths; there
is no `@/` alias) and must not invent parallel types or scores.
