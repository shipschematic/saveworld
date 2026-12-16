# Phase 0 revalidation baseline and 47-issue disposition map

**Ticket:** #18 Phase 0 revalidation baseline and 47-issue disposition map
(parent spec: #17)

**Baseline verified:** main @ `0efdb00`, 2026-12-16. **Live target:**
https://saveworld.surge.sh (headless Chromium via Playwright, plus a
WebGL-disabled pass on `/explore`). This is a verification-only ticket: no
defect found here was fixed; every defect is recorded as a disposition for
later tickets (#19+).

**Disposition vocabulary (one per finding):**

- **reproduced** — finding still present on current code and/or live site,
  with current evidence below.
- **already-fixed-and-re-verified** — present at audit snapshot, absent now,
  re-verified in Phase 0.
- **not reproducible** — cannot be reproduced now.
- **deferred** — still present, but fix is explicitly deferred (for example
  triggered by dataset scale).
- **blocked** — cannot be fixed without an explicit product, data, or scope
  decision recorded in the open-decisions register.

Sub-claims inside a finding can change without the finding's primary
disposition changing; those cases are noted in the row.

## Gates (fresh evidence)

| Gate                    | Result                                                                                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run typecheck`    | PASS (exit 0)                                                                                                                                                                |
| `pnpm run test`         | PASS (exit 0) — 34 files, **256 passed** (256). Log contains repeated non-failing `HTMLCanvasElement getContext not implemented` warnings from the test environment.         |
| `pnpm run test:e2e`     | PASS (exit 0) — **91 passed, 1 skipped** (chromium + mobile-chrome), 29.3s                                                                                                   |
| `pnpm run build`        | PASS (exit 0) — 199 modules transformed; SPA fallback check PASS: `dist/index.html` == `dist/200.html` (`cmp` identical, 770 bytes each)                                     |
| `pnpm run check:bundle` | PASS (exit 0) — all chunks within budget: entry `index` 266.3 kB / 300 kB raw, `domain` 129.1 kB / 150 kB, `GlobeCanvas` 900.2 kB / 1020 kB, `CrisisMap` 1011.1 kB / 1150 kB |

Note on test counts: the Phase 1 verification record (ticket #16) recorded
37 files / 296 passed + 1 skipped. The reduction to 34 files / 256 passed is
explained by commit `628e23c` (merged `7308188`), which removed the dormant
Worker backend and its tests; there are no failing tests. E2E counts are
unchanged (91 passed, 1 skipped).

## Real-clock eligibility fix — regression check

The already-shipped ticket-#16 fix (donation and crisis-profile eligibility
evaluated at the real current instant by default, with an injectable instant
retained for tests) **has not regressed**:

- Live `/donate` on 2026-12-16 renders "No eligible donation appeals listed
  right now" with zero eligible appeals, because all four real-organization
  trust assessments expired 2026-12-01 — the same empty state recorded live
  in the audit. The full unit suite (256 passed) and E2E journeys (91
  passed) remain green.
- The freshness _display_ on crisis profiles remains anchored at the sample
  capture date (2026-06-15) by design of that fix; the resulting split
  against directory/map real-clock freshness is tracked separately as
  ISSUE-005 (reproduced).

## Live route recheck (https://saveworld.surge.sh)

Method: direct HTTPS probes of 24 URLs (all returned HTTP 200 with the
770-byte SPA shell, including undefined and unknown routes — status is
therefore not evidence of a defined route), plus a browser pass rendering
every defined page pattern, plus a WebGL-disabled pass on `/explore`
following the existing E2E pattern.

- All 17 defined page patterns render with correct document titles and
  headings; `/search` and `/search?q=sudan` both render "Search is not
  available yet"; `/admin`, `/submit-organization`,
  `/submit-opportunity`, and an unknown probe route all render the generic
  not-found page.
- The live entry asset (`index-DYpr9Q1x.js`, 272,655 bytes,
  `cache-control: public, max-age=0, must-revalidate`) matches the asset
  produced by the local Phase 0 build, so the deployed build corresponds to
  the verified baseline `0efdb00`.
- Freshness split re-verified in one browser session: `/crises` directory
  shows **Stale** while `/crises/sudan-conflict` shows **Current**
  (2026-06-15 capture basis) — ISSUE-005.
- `/explore` with WebGL enabled renders one canvas; with WebGL disabled the
  canvas count is 0 and the status text reads "3D globe unavailable (WebGL
  unavailable). The text list below gives the same crises and selection.",
  with the same crisis list operable. Public discovery without WebGL holds.
- Header navigation on every live page is exactly Home, Explore, Crises,
  Organizations, Opportunities, About — ISSUE-002.
- A desktop (1440px) and mobile (390px) screenshot of live `/explore`
  re-shows the featureless, vertically cropped sphere with no geography or
  markers visible — ISSUE-007.

### Route-count basis (18 vs 22) — reconciled

- **18** defined route patterns in the router (17 pages + wildcard
  not-found). This is the canonical counting basis adopted here.
- The audit route inventory (ROUTE-INVENTORY.csv) has 21 data rows (22 CSV
  lines including the header): the same 18 defined patterns plus 3
  undefined spec URLs probed at audit time (`/submit-organization`,
  `/submit-opportunity`, `/admin`).
- Phase 0 probed 24 URLs: the 21 inventory rows plus the search query
  variant and an unknown-route probe.

## Audit companion materials — presence and canonical copies

All materials named in the ticket are present on disk (2026-12-16):

| Material                         | Location                      | Canonical copy       |
| -------------------------------- | ----------------------------- | -------------------- |
| AUDIT-REPORT.md                  | `docs/audit-report/`          | On-disk local copy   |
| ISSUE-REGISTER.csv (47 findings) | `docs/audit-report/`          | On-disk local copy   |
| ROUTE-INVENTORY.csv              | `docs/audit-report/`          | On-disk local copy   |
| DATA-FRESHNESS.csv               | `docs/audit-report/`          | On-disk local copy   |
| TECHNICAL-FINDINGS.md            | `docs/audit-report/`          | On-disk local copy   |
| live-capture.json                | `docs/audit-report/`          | On-disk local copy   |
| EVIDENCE screenshots (28 PNGs)   | `docs/audit-report/EVIDENCE/` | On-disk local copies |

These are gitignored local working materials (ignored since commit
`0efdb00`); there is no tracked duplicate in the repository, so the on-disk
copies above are the canonical copies. They were treated as read-only
inputs and not modified. Phase 0 screenshots were kept outside the
repository.

## Disposition map — all 47 audit findings

Counts: **42 reproduced · 4 blocked · 1 deferred · 0
already-fixed-and-re-verified · 0 not reproducible** (as primary
dispositions). Two sub-claims were resolved by the backend-removal commits
`628e23c` / `7308188` and are noted in their rows (ISSUE-004, ISSUE-033);
no finding closed outright.

| ID        | Sev | Finding                                                                                                              | Disposition | Current evidence                                                                                                                                                                                                                                                              |
| --------- | --- | -------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ISSUE-001 | P1  | Global header search is a dead end — always empty                                                                    | reproduced  | Live `/search` and `/search?q=sudan` render "Search is not available yet"; header search still lands on an always-empty page.                                                                                                                                                 |
| ISSUE-002 | P1  | Primary navigation omits Donate, Needs, Impact, Stories                                                              | reproduced  | Live header nav on every page: Home, Explore, Crises, Organizations, Opportunities, About only.                                                                                                                                                                               |
| ISSUE-003 | P1  | Homepage contains no crisis/appeal/story/impact content                                                              | reproduced  | Live home renders static text and 4 journey links only (706 chars of main text); no dataset content.                                                                                                                                                                          |
| ISSUE-004 | P1  | Donation journey empty at audit date; UI/API eligibility diverge                                                     | reproduced  | Live `/donate`: "No eligible donation appeals listed right now" (trust expired 2026-12-01, real clock). Sub-claim changed: the API no longer exists (backend removed, `628e23c`), so the UI/API divergence is not reproducible; the empty journey is.                         |
| ISSUE-005 | P1  | Same crisis labelled Current on profile/globe and Stale on directory/map                                             | reproduced  | Live same-session split: `/crises` Stale vs `/crises/sudan-conflict` Current; profile/globe freshness still anchored at 2026-06-15 capture, directory/map at real clock.                                                                                                      |
| ISSUE-006 | P1  | Globe and map are separate routes with dropped selection and different marker semantics                              | reproduced  | `/explore` (globe) and `/crises` (map) remain separate routes; selection state does not carry between them (only `/crises` syncs a crisis parameter to the URL).                                                                                                              |
| ISSUE-007 | P1  | Globe default view: featureless cropped sphere; no geography; no markers visible                                     | reproduced  | Phase 0 live screenshots (1440px and 390px) again show a vertically cropped, featureless sphere with grid marks only.                                                                                                                                                         |
| ISSUE-008 | P2  | Entire application renders one fixed 4-crisis sample dataset; no live data path                                      | blocked     | Still true: sample seed captured 2026-06-15 is the only data source; no fetch-based data path exists in the client. Blocked on the real-data pipeline decision (register below).                                                                                              |
| ISSUE-009 | P2  | Spec routes /submit-organization, /submit-opportunity, /admin do not exist                                           | blocked     | Live probes of all three render the generic not-found page; routes remain undefined. Blocked by the approved scope exclusion recorded under #17.                                                                                                                              |
| ISSUE-010 | P2  | /explore has no search, filter, or sort controls                                                                     | reproduced  | Current `/explore` renders only the globe/list/preview; no search/filter/sort controls.                                                                                                                                                                                       |
| ISSUE-011 | P2  | Directory filter/search state is component-local — not shareable, not refresh/back-safe                              | reproduced  | Filter state remains in-component state on directory pages; only the `/crises` crisis-selection parameter is URL-backed.                                                                                                                                                      |
| ISSUE-012 | P2  | Crisis-profile opportunity CTAs bypass internal detail page straight to external application                         | reproduced  | Mitigated but structurally unchanged: the CTA is now gated by opportunity-access assessment with explicit reasons when closed, but when actionable it still links directly to the external application URL, bypassing the internal detail page.                               |
| ISSUE-013 | P2  | Stories, Impact, Sources have no search/filter/sort/pagination at all                                                | reproduced  | Current Stories, Impact, and Sources pages expose no search/filter/sort/pagination controls.                                                                                                                                                                                  |
| ISSUE-014 | P2  | No designed typography system — default sans only; hierarchy drifts by page                                          | reproduced  | No webfont or theme typography layer; pages still use the framework default sans stack with per-page heading classes.                                                                                                                                                         |
| ISSUE-015 | P2  | Colour defined in three unlinked places; no token layer; amber-note borders vary by page                             | reproduced  | Caution-note borders still use three different amber shades across pages (9× / 2× / 5× usages); globe colour remains a hardcoded hex value.                                                                                                                                   |
| ISSUE-016 | P2  | Map markers are uniform glyphs — category/status/severity collapse to stale/selected only                            | reproduced  | Map markers remain a single uniform glyph; only stale/selected state is encoded.                                                                                                                                                                                              |
| ISSUE-017 | P2  | Every route change (incl. Back/Forward) resets scroll and forces focus to main                                       | reproduced  | Route-change handling still scrolls to top and moves focus to the main landmark on every pathname change, including popstate navigations; no scroll-restoration handling exists.                                                                                              |
| ISSUE-018 | P2  | Stale map-marker state absent from accessible name                                                                   | reproduced  | Marker accessible name is still "Show {name} on map" with no stale-state wording.                                                                                                                                                                                             |
| ISSUE-019 | P2  | Eligible donation destinations recorded as organization homepages                                                    | reproduced  | Both eligible-class appeals still record the organization homepage (`wfp.org`, `unhcr.org`) as the official destination URL.                                                                                                                                                  |
| ISSUE-020 | P2  | Highest trust classifications rest on platform-editorial evidence alone                                              | reproduced  | VERIFIED/REVIEWED trust assessments still cite the platform-editorial source with the editorial team as reviewer.                                                                                                                                                             |
| ISSUE-021 | P2  | Crisis records incomplete/contradictory: null last-development despite updates; empty stats; unknown affected people | reproduced  | Seed still records null last-significant-development on all 4 crises, empty key statistics on 3, and unknown affected-people quantities on all 4.                                                                                                                             |
| ISSUE-022 | P2  | Donation/application destination freshness has no maximum-age gate                                                   | blocked     | Eligibility still requires only a recorded last-checked date and verified status — no maximum age. Blocked on the threshold decision (register below).                                                                                                                        |
| ISSUE-023 | P2  | Opportunity records incomplete: null closing dates; generic eligibility text; homepage application URLs              | reproduced  | All 3 opportunities still have null closing dates, generic "see listings" eligibility text, and organization-homepage application URLs.                                                                                                                                       |
| ISSUE-024 | P2  | Map selection fly-to animation ignores prefers-reduced-motion                                                        | reproduced  | Animated map fly-to on selection still runs without a reduced-motion check.                                                                                                                                                                                                   |
| ISSUE-025 | P3  | No user sorting or pagination on any list; all orders hard-coded                                                     | deferred    | Still true on all lists (e.g. organizations alphabetical). Deferred until dataset scale makes it necessary; no silent assumption recorded.                                                                                                                                    |
| ISSUE-026 | P3  | Long detail/transparency pages have no in-page navigation                                                            | reproduced  | Long pages have section heading ids (for labelling) but no in-page anchor navigation; the only fragment link is the skip link.                                                                                                                                                |
| ISSUE-027 | P3  | Filter facets inconsistently derived from present data vs full domain enum                                           | reproduced  | Organizations, Needs, Donate, and Opportunities facet options are still derived from values present in the current (unfiltered) dataset, while other surfaces use full enums.                                                                                                 |
| ISSUE-028 | P3  | "Clear search and filters" placement varies; vanishes at zero results on two pages                                   | reproduced  | Results-row clear control remains hidden at zero results on Organizations and Opportunities (rendered only when results are non-zero); a separate clear button exists only inside the empty state, so placement/discoverability still varies by page and state.               |
| ISSUE-029 | P3  | Not-found returns inconsistent across entity types and wildcard route                                                | reproduced  | Detail pages still render bespoke not-found copy that differs from the generic wildcard not-found page.                                                                                                                                                                       |
| ISSUE-030 | P3  | Mobile menu has no Escape-key or outside-click dismissal; focus not managed                                          | reproduced  | No Escape-key handling in the header/menu code; dismissal remains toggle-only.                                                                                                                                                                                                |
| ISSUE-031 | P3  | Interactive targets below the app's own 44px convention on discovery surfaces                                        | reproduced  | Preview CTA on `/explore` is still below the 44px convention (vertical padding only, no minimum-height styling). Narrowed: footer links now meet the 44px minimum height.                                                                                                     |
| ISSUE-032 | P3  | Document titles slug-derived; detail 404s titled as if found                                                         | reproduced  | Document title for detail paths is still derived by humanizing the slug, so an unknown detail slug is titled as if the entity were found.                                                                                                                                     |
| ISSUE-033 | P3  | Dead PlaceholderPage; orphan worker/API + wrapper indirection; documented stack ≠ implemented stack                  | reproduced  | Narrowed: the orphan Worker/API sub-claim is resolved — backend removed by `628e23c` (merged `7308188`). Still reproduced: an unreferenced PlaceholderPage component, thin wrapper pages, and documented-stack vs implemented-stack mismatch. Decision recorded below.        |
| ISSUE-034 | P3  | Map "approximate location areas" use fixed 26px screen radius                                                        | reproduced  | Location-area circles still use a fixed 26px screen radius; geographic meaning still varies with zoom.                                                                                                                                                                        |
| ISSUE-035 | P3  | Map controls/legend minimal: no scale control; single-sentence legend                                                | reproduced  | Map still has no scale control and the legend remains a single line.                                                                                                                                                                                                          |
| ISSUE-036 | P3  | Map blank during style/tile load; markers fully rebuilt on every moveend; console deprecation warning observed live  | reproduced  | Blank-slate panel and full marker teardown/rebuild on map-move events are still present in current code. The THREE.Clock deprecation console warning was not re-captured in Phase 0 (no console capture this pass); treat that sub-claim as not re-verified, not as resolved. |
| ISSUE-037 | P3  | Mobile map fixed 420px height; no full-screen/bottom-sheet pattern                                                   | reproduced  | Map panel height is still a fixed 420px with no full-screen or bottom-sheet pattern.                                                                                                                                                                                          |
| ISSUE-038 | P3  | Globe rotation pointer-only inside role=img wrapper; canvas aria-hidden                                              | reproduced  | Rotation remains pointer-driven inside an image-role wrapper with the canvas hidden from assistive technology; the crisis list is the operable equivalent.                                                                                                                    |
| ISSUE-039 | P3  | Sole img renderer: generic alt; no width/height/loading (latent)                                                     | reproduced  | Media renderer still uses generic "Media for: {title}" alt text with no width/height/loading attributes. Latent: bundled stories carry no media references, so it still renders nothing.                                                                                      |
| ISSUE-040 | P3  | Document head: no favicon/theme-color/OG/manifest; no preconnect for basemap origin                                  | reproduced  | Live document head still lacks favicon, theme-color, Open Graph, and manifest entries and any basemap preconnect; `/favicon.ico` returns 404 live.                                                                                                                            |
| ISSUE-041 | P3  | Content-hashed assets served max-age=0 must-revalidate                                                               | reproduced  | Live asset headers re-verified: `cache-control: public, max-age=0, must-revalidate` (etag + Surge cache HIT present).                                                                                                                                                         |
| ISSUE-042 | P3  | Seeded editorial source URL unreachable from audit environment                                                       | reproduced  | The seeded editorial source URL still fails from this environment on recheck (connection/TLS failure, curl exit 35 and 52), while the live site and a control host return 200. Environment-scoped: cannot distinguish a dead host from egress filtering for that host.        |
| ISSUE-043 | P3  | EmptyState hardcodes duplicate-prone aria id (latent)                                                                | reproduced  | Empty-state component still hardcodes a single shared heading id; latent while only one empty state renders per page.                                                                                                                                                         |
| ISSUE-044 | P3  | Coverage gaps: VERIFIED WHO has no crisis work; Myanmar/Gaza profiles have no org/appeal routes                      | reproduced  | Relationship records still cover only 4 organization–crisis pairs; WHO has none, and the Myanmar and Gaza crises still have no linked organizations or appeals.                                                                                                               |
| ISSUE-045 | P3  | Three source-registry entries support no displayed claim                                                             | reproduced  | The three registry-only sources (UNICEF, ICRC, UN OCHA) still appear only in their own source records and self-attribution — no displayed claim cites them.                                                                                                                   |
| ISSUE-046 | P3  | Fictional organization published in directory                                                                        | blocked     | Still published and live (labelled sample/not-a-real organization, UNVERIFIED so gated from donation destinations). Retain/remove decision open — see register.                                                                                                               |
| ISSUE-047 | P3  | Impact records carry no linked evidence                                                                              | reproduced  | Both impact records still carry empty evidence lists.                                                                                                                                                                                                                         |

## Open decisions register

| Decision                                                                           | Finding   | Status                 | Record                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------- | --------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real-data pipeline (source, refresh cadence, replacement of the fixed sample seed) | ISSUE-008 | **blocked**            | No pipeline decision exists; the app renders only the 2026-06-15 sample seed. No silent assumption: sample labelling remains until a pipeline is decided.                                                                                                       |
| Destination maximum-age threshold (donation/application destinations)              | ISSUE-022 | **blocked**            | No threshold has been set; current behaviour has no age gate (recorded last-checked date only). A threshold must be decided before any gate is added.                                                                                                           |
| Fictional organization retain/remove                                               | ISSUE-046 | **blocked**            | Retain/remove undecided. Current state: published, labelled as a sample non-real organization, UNVERIFIED and excluded from donation destinations.                                                                                                              |
| Dormant backend retain/remove                                                      | ISSUE-033 | **decided — executed** | Removal decided and carried out by `628e23c` (merged `7308188`): Worker, migrations, and API surface deleted; deployment is static-only. Residual ISSUE-033 items (dead placeholder component, wrapper pages, stack-document mismatch) remain reproduced above. |
| Sorting/pagination                                                                 | ISSUE-025 | **deferred**           | Deferred until dataset size makes unordered long lists a real burden; current hard-coded orders stand meanwhile.                                                                                                                                                |
| Freshness basis unification (capture-date display vs real-clock directory/map)     | ISSUE-005 | **deferred**           | Known inconsistency, reproduced live in Phase 0. Which single basis (or labelled dual basis) applies is not yet decided; fix belongs to a later ticket. No silent assumption in either direction — both bases are labelled on their surfaces today.             |
| Route-count basis (18 vs 22)                                                       | —         | **decided**            | Reconciled in Phase 0: canonical basis is 18 defined route patterns; 22 is the audit inventory's CSV line count (21 probed URLs + header). See live-route section.                                                                                              |
| Spec routes /submit-organization, /submit-opportunity, /admin                      | ISSUE-009 | **blocked**            | Excluded by the approved scope decision recorded under #17; live behaviour is the generic not-found page. Revisit only if that decision changes.                                                                                                                |

## Review of this record

Two-axis review of this change (the evidence record only; no code changed):

- **Standards:** record follows the Phase 1 verification record's structure
  (ticket header, gates table, live audit, verdicts) and repo formatting.
  Evidence references are finding IDs, gate names, URLs, and commit SHAs;
  code-level tokens were trimmed to plain descriptions during review.
- **Spec (#18):** all four acceptance items are covered — five gates rerun
  with the SPA-fallback equality check, a 47-row disposition map, the
  live-route and WebGL-disabled recheck with companion-material locations,
  and the open-decisions register. No unrelated defects were fixed.

## Overall verdict

Baseline is **reproducible and recorded**: all five gates pass on
`0efdb00`, the deployed site matches the local build, the ticket-#16
real-clock eligibility fix has not regressed, and the live site with WebGL
disabled remains fully operable. Of the 47 audit findings, **42 are
reproduced, 4 are blocked on explicit decisions, and 1 is deferred**; two
sub-claims (ISSUE-004 API divergence, ISSUE-033 orphan backend) were
resolved by the backend removal and are noted in their rows. No finding is
marked already-fixed-and-re-verified or not reproducible as a primary
disposition, because the application build itself is unchanged since the
audit snapshot. No code was changed by this ticket; fixes are scoped to
#19+.
