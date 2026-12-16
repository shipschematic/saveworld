# Release verification and close-out record — Ticket #41

Final ticket of the #17 programme. This record verifies the release gates on
the final tree and gives the final disposition of all 47 audit issues
(building on the baseline in `docs/phase0-revalidation.md`, ticket #18).
It adds no product behaviour. The only code change in this ticket is to
test expectations in `e2e/crises.spec.ts`, each justified below with
evidence; no application code changed.

- Date: 2026-12-16
- Base: `5bd6b7a` (Ticket 40), verified ancestor of the working tree
- Programme tickets #19–#40: all closed. #13 and #14: closed NOT_PLANNED
  (verified with `gh issue view --json state,stateReason`).
- Parent #17 remains open for the orchestrator/user to close; this ticket
  does not modify it.

## Honesty statement

The application still renders the labelled sample dataset captured
15 June 2026. At the real December 2026 clock every sample record is
stale, and the UI says so. Nothing in this record presents sample data as
live, stale data as fresh, or missing listings as absence of need. Where
a gate or check could not be fully verified, this record says so.

## 1. Release gates (final tree)

| Gate                                                                         | Result                                 | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run typecheck`                                                         | PASS                                   | exit 0                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `pnpm run test` (Vitest/RTL)                                                 | PASS — 470 passed, 43 files            | non-failing `HTMLCanvasElement getContext not implemented` warnings only                                                                                                                                                                                                                                                                                                                                                            |
| `pnpm exec playwright test e2e/crises.spec.ts --workers=1`                   | PASS — 12 passed                       | see §2                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Full `pnpm run test:e2e` equivalent (both projects: chromium, mobile-chrome) | PASS — 211 passed, 1 skipped, 0 failed | run on isolated port 4174 with `--workers=2` via a temporary config (deleted before commit); log `evidence-41/logs/e2e-full.log`. The 1 skip is the chromium-project mobile-menu test, skipped by design (`testInfo.project.name !== "mobile-chrome"` guard) and passing on mobile-chrome. First clean full-suite run since the attempt deferred at #31; ticket #40 recorded 184 passed / 1 skipped / 3 failed in `crises.spec.ts`. |
| `pnpm run build`                                                             | PASS                                   | entry `assets/index-C6wNxTM-.js` (270.3 kB raw); lazy `GlobeCanvas` 902.3 kB and `CrisisMap` 1015.0 kB chunks off initial routes; Vite chunk-size warning only                                                                                                                                                                                                                                                                      |
| `cmp dist/index.html dist/200.html`                                          | IDENTICAL                              | Surge SPA fallback intact                                                                                                                                                                                                                                                                                                                                                                                                           |
| `pnpm run check:bundle`                                                      | PASS                                   | all chunks within existing budgets, unraised (`index` 270.3/300 kB, `GlobeCanvas` 902.3/1020 kB, `CrisisMap` 1015.0/1150 kB raw)                                                                                                                                                                                                                                                                                                    |

Core Web Vitals: **not measured** in this ticket (no valid measurement
was taken; none is claimed).

## 2. `e2e/crises.spec.ts` residual failures — root cause and fixes

Pre-fix evidence (isolated `--workers=1` run): **2 failed, 10 passed**.
Both projects failed the first test: Chromium timed out on the Europe
checkbox `.check()`, mobile-chrome on `.uncheck()`. Playwright reported
the element repeatedly "not stable", then "click action done" while the
controlled checkbox state never changed. The Chromium error-context
snapshot showed the end state the test wanted (Europe `[checked]`,
directory showing 1 of 4 crises, Ukraine card link
`/crises/ukraine-war?region=europe&crisis=ukraine-war`) — i.e. the click
was swallowed pre-hydration under map load, and the documented URL-carry
behaviour was already in effect.

Three test-side defects, all fixed in the test only:

1. **Swallowed pre-hydration clicks.** Applied the established
   bounded-retry pattern from tickets #31/#33
   (`e2e/shareable-crisis-discovery.spec.ts`, `e2e/journeys.spec.ts`:
   click until checked/unchecked within a bounded `toPass` window) to the
   Europe check/uncheck. After that fix an isolated rerun was
   3 failed / 9 passed: the Europe steps and profile link passed on both
   projects, and the remaining failures were downstream (breadcrumb URL
   on both projects; the Natural disaster check in test 2 on Chromium,
   same swallowed-click signature). The bounded-retry was then also
   applied to that checkbox, where the evidence shows the same defect.
2. **Stale profile-href expectation.** The test expected exactly
   `/crises/sudan-conflict`. Documented behaviour
   (`src/domain/filters.ts` `crisisProfileHref`, asserted in
   `src/domain/filters.test.ts`: "profile href names the crisis in the
   path and as the selection") appends `?crisis=<slug>` plus carried
   filters; the snapshot proved this live. Expectation corrected to
   `/^\/crises\/sudan-conflict\?crisis=sudan-conflict$/`.
3. **Stale breadcrumb-return expectation.** The test expected
   `/\/crises$/` after returning from the profile. Documented ticket-32
   behaviour carries selection and filters back
   (`CrisisProfilePage` breadcrumb via `crisisDiscoveryHref`, asserted in
   `CrisisProfilePage.test.tsx`), yielding `/crises?crisis=sudan-conflict`.
   Expectation corrected accordingly.

Final state: `e2e/crises.spec.ts` 12/12 isolated, and the full suite
211 passed / 1 skipped / 0 failed (§1). No residual failures.

## 3. Production verification (Surge)

`pnpm run deploy:surge` succeeded in this session (Surge authenticated;
credentials not recorded anywhere). Post-deploy live checks against
`https://saveworld.surge.sh`:

- All 16 probed routes returned HTTP 200 serving the deployed shell
  (1,860 bytes) referencing `assets/index-C6wNxTM-.js` — matching the
  local build asset hash exactly. Routes: `/`, `/explore`, `/crises`,
  `/crises/sudan-conflict`, `/needs`, `/organizations`, `/opportunities`,
  `/donate`, `/stories`, `/impact`, `/about`, `/methodology`, `/sources`,
  `/search?q=sudan`, `/organizations/red-cross-sample`, `/unknown-probe-41`.
- Asset headers: `cache-control: public, max-age=0, must-revalidate`
  with etag (same as recorded at #40; a Surge-level behaviour, see
  ISSUE-041 limitation).
- Direct-route refresh on `/crises/sudan-conflict` retains the profile.
- WebGL-disabled `/explore` (init-script nulling `webgl`/`webgl2`, the
  pattern from `e2e/explore-globe.spec.ts`): "3D globe unavailable"
  fallback visible, canvas count 0, crisis list equivalent.
- Tiles-blocked `/crises` (basemap hosts aborted): "Operational map
  unavailable" alert present and the directory remains fully usable.
- Gated donation state: `/donate` at the real December 2026 clock lists
  no eligible appeals, with the fail-closed explanation (unverified,
  UNVERIFIED, or expired-trust destinations withdrawn; generic homepage
  never a specific destination) and the explicit statement that missing
  listings never mean there is no need. This is correct behaviour for
  expired sample trust assessments, not a broken journey.
- Spec routes `/submit-organization`, `/submit-opportunity`, `/admin`
  render "Page not found" (ISSUE-009 unchanged). Unknown crisis and
  organization details render entity-specific not-found headings and
  titles (ISSUE-032 fixed).

Deployed state was verified only after this deploy, in the same session;
no unverified deployed state is claimed.

## 4. Visual evidence

25 screenshots stored **outside** the repo at
`/mnt/data/Liberary/opensource/evidence-41/screenshots/`:
home, explore, crises, crisis-profile, donate, needs (no-match query),
not-found — each at 1440 / 768 / 390 viewport widths — plus
`explore-webgl-disabled-1440.png` and globe-region shots
`explore-globe-{1440,768,390}.png` scrolled to the canvas. Logs in
`/mnt/data/Liberary/opensource/evidence-41/logs/`.

Visual comparison against the Phase 0 baseline finding (ISSUE-007):
the globe now renders as a complete sphere with restrained atmosphere,
latitude/longitude graticule, and front-facing markers with status rings
at all three widths (viewed at 1440 and 390) — no cropped featureless
sphere. The sample-data banner states capture date 15 June 2026 as
provenance only. Route titles are entity-aware (e.g. "Sudan conflict
(sample record) | SAVE THE WORLD"; unknown route "Page not found").

## 5. Final disposition of the 47 audit issues

Baseline (ticket #18 at `0efdb00`): 42 reproduced · 4 blocked · 1 deferred.
Final: **34 verified fixed · 8 addressed with a recorded limitation ·
4 still blocked · 1 still deferred** (= 47). "Addressed" is claimed only
where the verification above or the cited ticket's tests prove it.

### Verified fixed (34)

| Issue                                       | Ticket(s)        | Verification                                                                                                                                                                                                                                          |
| ------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ISSUE-001 dead global search                | #30              | functional grouped search; `e2e/search.spec.ts` green                                                                                                                                                                                                 |
| ISSUE-002 primary nav omissions             | #28              | complete nav on desktop/mobile/footer/home; e2e green                                                                                                                                                                                                 |
| ISSUE-003 empty homepage                    | #29              | homepage is a global entry surface with labelled selections                                                                                                                                                                                           |
| ISSUE-006 globe/map continuity              | #32              | selection+filters carry across globe/map/directory/profile; e2e continuity specs green                                                                                                                                                                |
| ISSUE-007 cropped featureless globe         | #34              | complete legible globe framing; §4 screenshots                                                                                                                                                                                                        |
| ISSUE-010 explore lacks controls            | #31              | shareable search/filter on explore, URL-backed                                                                                                                                                                                                        |
| ISSUE-011 non-shareable directory state     | #31, #33         | URL-backed state, refresh/back-safe on all directories; e2e green                                                                                                                                                                                     |
| ISSUE-012 profile CTA bypass                | #24              | opportunity CTAs route via internal detail; fail-closed reasons                                                                                                                                                                                       |
| ISSUE-013 no find on Stories/Impact/Sources | #36              | page-local find on all three; descriptive media; e2e green                                                                                                                                                                                            |
| ISSUE-015 no token layer                    | #37              | semantic tokens/primitives adopted on fenced pages (residual literals: ISSUE-014)                                                                                                                                                                     |
| ISSUE-016 uniform map markers               | #35              | category/status/severity encoding with legend matching directory                                                                                                                                                                                      |
| ISSUE-017 scroll/focus reset                | #38              | scroll restoration, entity titles, mobile-menu dismissal                                                                                                                                                                                              |
| ISSUE-018 stale absent from marker name     | #35              | accessible name includes category, status cue, severity, freshness ("stale record") — `map-marker-encoding.ts`                                                                                                                                        |
| ISSUE-019 homepage donation destinations    | #24              | specific verified destinations only; homepage-equal withheld with reasons; live gated state §3                                                                                                                                                        |
| ISSUE-023 incomplete opportunity records    | #24              | explicit unknowns for absent date/eligibility/time/safety; no false "currently open"                                                                                                                                                                  |
| ISSUE-024 reduced-motion fly-to             | #35, #39         | selection does not flyTo under reduced motion (`CrisisMap.tsx`)                                                                                                                                                                                       |
| ISSUE-026 no in-page navigation             | #26              | crisis profile "On page" contents navigation                                                                                                                                                                                                          |
| ISSUE-027 inconsistent facet derivation     | #33              | full-enum facets, one rule across directories ("no records in dataset" suffix)                                                                                                                                                                        |
| ISSUE-028 clear-control placement           | #33              | clear control reachable in-panel at zero results; distinct zero-match copy                                                                                                                                                                            |
| ISSUE-029 inconsistent not-found            | #38              | consistent entity not-found states (live-verified §3)                                                                                                                                                                                                 |
| ISSUE-030 mobile menu dismissal             | #38              | Escape/outside-click dismissal, focus managed; e2e green                                                                                                                                                                                              |
| ISSUE-031 sub-44px targets                  | #39, #40         | 44px filter rows proven by bounding-box test on all six directory routes                                                                                                                                                                              |
| ISSUE-032 slug-derived titles               | #38              | entity-aware titles; unknown detail titled as not-found (live-verified §3)                                                                                                                                                                            |
| ISSUE-033 dead code / stack mismatch        | #40 (+`628e23c`) | PlaceholderPage and dead artefacts removed; static-only stack documented (see deviations)                                                                                                                                                             |
| ISSUE-034 fixed 26px map areas              | #35              | fixed-pixel areas layer removed                                                                                                                                                                                                                       |
| ISSUE-035 minimal map legend                | #35              | full legend with scale/loading/expand                                                                                                                                                                                                                 |
| ISSUE-036 blank map, marker rebuild         | #35              | loading state until map load; no `THREE.Clock` references remain in globe/map components (grep this pass). The Phase 0 console-warning sub-claim was not re-captured, so it is recorded as no-longer-applicable-by-construction, not live-re-verified |
| ISSUE-037 mobile map fixed height           | #35              | expandable map pattern                                                                                                                                                                                                                                |
| ISSUE-038 pointer-only globe                | #39 (+#34)       | keyboard/AT/touch equivalence; list fallback equivalent                                                                                                                                                                                               |
| ISSUE-039 sole img renderer                 | #36              | descriptive alt, explicit dimensions, lazy loading; story media tests                                                                                                                                                                                 |
| ISSUE-040 missing head metadata             | #40              | favicon, manifest, theme-color, OG/Twitter, basemap preconnects; live head e2e green                                                                                                                                                                  |
| ISSUE-042 unreachable editorial URL         | #40              | corrected to Surge sources URL in seed/editorial records                                                                                                                                                                                              |
| ISSUE-043 duplicate-prone EmptyState id     | #37              | per-instance `useId` heading id (`States.tsx`, commented)                                                                                                                                                                                             |
| ISSUE-045 claim-less registry sources       | #40              | retained but labelled "Registry entry only — no displayed claim"                                                                                                                                                                                      |

### Addressed with a recorded limitation (8)

| Issue                                              | State                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ISSUE-004 donate journey empty / UI-API divergence | Divergence resolved by backend removal (`628e23c`); the journey is correctly fail-closed and empty at the real clock because sample trust assessments expired 2026-12-01 (live-verified §3). Empty is never presented as no need. Underlying cause is the sample dataset (ISSUE-008).                                                                                                   |
| ISSUE-005 freshness basis split                    | Contract fixed: single injectable reference instant (#19), capture-instant defaults removed (#22), all surfaces migrated (#20, #21). Limitation: the freshness threshold basis remains an editorial/sample decision; thresholds are applied consistently but their basis is not yet decided — still open (below).                                                                       |
| ISSUE-014 typography system                        | Semantic typography scale adopted (#37). Limitation: token literals remain in AppShell/globe/map/CrisisProfilePage, deferred per #40 register.                                                                                                                                                                                                                                          |
| ISSUE-020 editorial trust basis                    | Transparency fixed (#23): classification meaning, assessment state, and basis are labelled in text; platform-editorial sample evidence is labelled "sample editorial assessment, never independent verification". Limitation: in the sample data the basis itself remains editorial (tied to ISSUE-008).                                                                                |
| ISSUE-021 incomplete crisis records                | Presentation fixed (#26): summary names the last significant development from dated records or states explicit unknown; limitations section collects unknowns without inventing absence. Limitation: the sample records themselves still carry null last-development/statistics (ISSUE-008).                                                                                            |
| ISSUE-041 cache headers                            | Verified live at #40 and again §3: `max-age=0, must-revalidate` with etag. Limitation: behaviour is Surge-level; changing it needs a hosting decision, so it is documented, not fixed.                                                                                                                                                                                                  |
| ISSUE-044 coverage gaps                            | Narrowed in presentation (#26): crisis and organization profiles now list documented relationships from records, with an honest empty state when none exist; Gaza's seeded MSF relationship surfaces this way. Limitation: WHO and Myanmar still have no relationship records (4 pairs total in `seed-data.ts`, unchanged in seed), and coverage of a 4-crisis sample awaits ISSUE-008. |
| ISSUE-047 impact evidence links                    | Presentation fixed (#25): evidence trail with grouping and funding-stage distinction; records with no evidence are disclosed ("no evidence linked — not independently verified"), never upgraded. Limitation: both sample impact records still carry `evidenceIds: []`.                                                                                                                 |

### Still blocked (4) — unchanged, decisions outstanding

- **ISSUE-008** real-data pipeline: no live data path; labelled sample
  seed only. Blocked on the pipeline decision.
- **ISSUE-009** spec routes `/submit-organization`,
  `/submit-opportunity`, `/admin`: still undefined (live "Page not
  found", §3). Blocked by the approved scope exclusion under #17.
- **ISSUE-022** destination maximum-age gate: still no age threshold;
  eligibility requires verified status and a recorded last-checked date
  only. Blocked on the threshold decision.
- **ISSUE-046** fictional organization: still published, labelled
  sample/non-real and UNVERIFIED (therefore gated from donation
  destinations). Retain/remove undecided.

### Still deferred (1)

- **ISSUE-025** sorting/pagination: still deferred until dataset scale
  makes hard-coded orders a real burden. No silent assumption.

## 6. Deviations register (vs spec/#17 expectations)

1. **Surge static hosting instead of Cloudflare** — user decision,
   recorded in `AGENTS.md`. Frontend-only, API-free deployment.
2. **Dormant Worker/D1 backend removed, not activated** — `#13`/`#14`
   (API work) closed NOT_PLANNED by user decision (`628e23c`); the
   client reads the labelled sample seed directly. This resolves the
   ISSUE-033 orphan-backend sub-claim by removal.
3. **Sample seed data with a real-data pipeline still blocked**
   (ISSUE-008) — captured 2026-06-15, honestly labelled on every surface;
   freshness assessed at the current reference instant, so all sample
   records correctly read stale at the December 2026 real clock.
4. **Per-entity static Open Graph title limitation** — the SPA is not
   prerendered, so `og:title` is static while the document title is
   entity-aware (recorded at #40).
5. **Remaining token literals deferred** — AppShell/globe/map/
   CrisisProfilePage keep hardcoded values pending follow-up (ISSUE-014).
6. **Spec routes undefined** (ISSUE-009) and **sorting/pagination
   deferred** (ISSUE-025) — as dispositions above.

## 7. Open decisions carried forward (no silent assumptions)

1. Real-data pipeline: source, refresh cadence, replacement of the
   fixed sample seed (ISSUE-008).
2. Destination maximum-age threshold for donation/application
   destinations (ISSUE-022).
3. Fictional sample organization: retain or remove (ISSUE-046).
4. Freshness-threshold basis: what the stale/current thresholds rest on
   (ISSUE-005 residual).
5. Sorting/pagination trigger (dataset scale) (ISSUE-025).
6. Surge cache-header behaviour for hashed assets (ISSUE-041) — a
   hosting-level decision if `max-age=0` is judged wrong.
7. Token-literal adoption in AppShell/globe/map/CrisisProfilePage
   (ISSUE-014 residual).

Suggested next programme (for the orchestrator/user to scope, not
started here): a data-pipeline ticket superseding ISSUE-008, which
would also retire most §5 limitation rows; the three one-line decisions
(ISSUE-022 threshold, ISSUE-046 retain/remove, ISSUE-005 basis) need
owner decisions before any code change.

## 8. Method notes

- E2E was run on an isolated port (4174) with capped workers via a
  temporary Playwright config, deleted before commit; no temp config,
  cache, or test-result artefacts are committed. The standard config
  (port 4173) was used for the isolated `crises.spec.ts` runs.
- Screenshots and logs live outside the repo under
  `/mnt/data/Liberary/opensource/evidence-41/`; only this record and
  the `e2e/crises.spec.ts` fixes are committed.
- `dist/CNAME` written by the Surge deploy is a git-ignored deployment
  artefact and is not committed.
- Code review for this ticket: inline self-review (no sub-agent tool in
  this harness) — see the ticket report.
