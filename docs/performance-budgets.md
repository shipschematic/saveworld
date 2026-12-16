# Performance budgets and measurements (ticket 15)

Recorded 2026-12-16 from the production build at `fa36e71` plus ticket-15
fixes. Enforced by `pnpm run check:bundle` (`scripts/bundle-budget.mjs`)
after `pnpm run build`. Budgets are raw sizes with ~10% headroom over the
baseline; exceeding a budget fails the script and needs a conscious
budget change here, never a silent bump.

## Baseline chunks (raw / gzip)

| Chunk                          | Raw            | Gzip     | Budget (raw)   | Loading               |
| ------------------------------ | -------------- | -------- | -------------- | --------------------- |
| `index` (entry)                | 273.8 kB       | 85.9 kB  | 300 kB         | initial load          |
| `domain` (seed + domain logic) | 129.2 kB       | 32.3 kB  | 150 kB         | initial load          |
| `GlobeCanvas` (three.js)       | 916.9 kB       | 241.0 kB | 1020 kB        | lazy, `/explore` only |
| `CrisisMap` (maplibre-gl)      | 1015.2 kB      | 268.7 kB | 1150 kB        | lazy, `/crises` only  |
| `CrisisMap` CSS                | 68.2 kB        | —        | 100 kB default | lazy with map chunk   |
| index CSS                      | 43.5 kB        | 8.9 kB   | 100 kB default | initial load          |
| all route chunks               | ≤ 18.1 kB each | —        | 60 kB default  | lazy per route        |

Re-measured 2026-12-17 after the Earth globe rendering upgrade
(`docs/earth-globe.md`); the `GlobeCanvas` row now includes the custom Earth,
cloud and atmosphere shaders.

Vite emits a >500 kB warning for the two lazy heavy chunks; that is
expected and acceptable because neither is on the initial-load path.
Splitting three.js/maplibre further was assessed and rejected as a risky
rewrite in this ticket: both are already route-lazy, and the list/text
fallbacks keep crisis information usable while they load or if WebGL is
disabled (proven by e2e, WebGL off).

## What is measured, and what is not

- Measured and enforced: production chunk sizes per route (above),
  initial-load payload (entry + domain + CSS), lazy boundaries for
  globe and map.
- Verified by e2e, not timed: route transitions, globe/map
  initialisation, and mobile-viewport journeys run on the Pixel 5
  project in Playwright; crisis information remains usable with WebGL
  disabled and while tiles are blocked.
- Not yet measured (recorded defect, not waived silently): field Core
  Web Vitals (LCP/INP/CLS) via Lighthouse or RUM. No Lighthouse harness
  exists in this repo; adding one is deferred to a release-readiness
  ticket. Until then the bundle budgets above are the regression gate
  for initial-load and route-transition cost.
