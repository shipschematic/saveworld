# SAVE THE WORLD — Agent Guide

## Source of truth

Read `spec.md` before implementing major functionality. It is the canonical
product and engineering specification. If an implementation detail conflicts
with the product principles in `spec.md`, the product principles take
precedence.

Do not invent new product behaviour without documenting the decision.

## Product summary

SAVE THE WORLD is a global humanitarian intelligence and action platform:
help people discover humanitarian emergencies, understand needs, find
trustworthy organizations, and contribute money, time, skills, or resources
through official organizational channels.

Core journey: DISCOVER, UNDERSTAND, MATCH, ACT, MEASURE.

## Stack (per spec.md §4.1)

- React + TypeScript + Vite, client-first, route-level code splitting
- Package manager: pnpm (lockfile committed, dependencies pinned)
- Deployment target: Surge static hosting (frontend only, API-free; user
  decision — deviates from the Cloudflare target in `spec.md` §4.1/§4.15,
  deviation recorded here)
- Globe: React Three Fiber / Three.js; operational map: MapLibre GL JS
- Styling: Tailwind CSS, shadcn/ui, Radix UI
- Data: TanStack Query; client state: Zustand; routing: React Router
- Charts: Apache ECharts; forms: React Hook Form + Zod
- Animation: Motion
- Testing: Vitest, React Testing Library, Playwright

Use stable, mutually compatible versions. Do not introduce beta packages
into the production foundation without an explicit decision.

## Repository rules

- Public GitHub repository: https://github.com/shipschematic/saveworld
- `.surge/` and `CNAME` are git-ignored deployment artefacts. Never commit them.
- No secrets in source control or browser bundles.
- This file (`AGENTS.md`) is the agent entry point. Do not create a `CLAUDE.md`.

## Commands

- `pnpm install` — install pinned dependencies (Node 24, pnpm 12)
- `pnpm run dev` — start the Vite dev server
- `pnpm run typecheck` — TypeScript project check (`tsc -b`)
- `pnpm run test` — unit/component tests (Vitest + React Testing Library)
- `pnpm run test:e2e` — browser smoke tests (Playwright; builds and previews)
- `pnpm run build` — production build to `dist/`
- `pnpm run preview` — preview the production build locally
- `pnpm run deploy:surge` — build and deploy `dist/` to
  `saveworld.surge.sh` with the Surge CLI (needs `surge` on PATH, or use
  `pnpm dlx surge`). The build copies `dist/index.html` to `dist/200.html`
  (`scripts/prepare-surge.mjs`), Surge's SPA fallback for direct routes;
  `CNAME` and `.surge/` are git-ignored local deployment artefacts

## Pre-commit

Husky + lint-staged + Prettier are set up:

- `.husky/pre-commit` runs `pnpm exec lint-staged`, then
  `pnpm run typecheck`, then `pnpm run test`
- `.lintstagedrc` runs Prettier on staged files
- `.prettierrc` holds the formatting defaults

Do not bypass the hook with `--no-verify`; fix failures instead.

## Hard constraints from the specification

- Never collect donations or payment information. Link only to official,
  verified organization donation destinations, with last-checked dates.
- Unverified organizations must not be presented as trusted donation destinations.
- Trust classification and crisis relevance are separate concepts.
- No organization can buy verification or a favourable ranking.
- Distinguish funds requested, pledged, received, and assistance delivered.
  Never present clicks or pledges as aid delivered or lives saved.
- Preserve source attribution, publication dates, and freshness status.
  Never present stale information as live, or missing data as absence of need.
- Represent affected people with dignity. No exploitative imagery or gamified suffering.
- Do not use generative AI as an authoritative source of crisis facts.
- Public discovery must work without an account and without WebGL.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (`shipschematic/saveworld`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default triage label vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.
