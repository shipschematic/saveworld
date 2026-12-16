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
