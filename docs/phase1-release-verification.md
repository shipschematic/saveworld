# Phase 1 release verification

**Ticket:** 16: Phase 1 release verification against spec acceptance criteria
(`.scratch/save-the-world/issues/16-release-verification.md`)

**Worktree / commit verified:** main @ `334dff7` (Merge ticket-15), clean at
start. **Live target:** https://saveworld.surge.sh (browser UA, Chromium via
Playwright, plus a WebGL-disabled pass).

**User decisions amending the spec (recorded as approved deviations, not
silent passes):**

1. Static-Surge-only deployment chosen over Cloudflare Pages. Ticket 13
   (API migration) is parked unmerged on `origin/ticket-13`; ticket 14
   (protected editorial/admin workflows) is SKIPPED.
2. The dataset is labelled sample seed data (`kind: "sample"`,
   capturedAt 2026-06-15). Phase 1 "real, attributable data" is therefore
   NOT MET for production (see verdicts).
3. Worker/D1 backend merged dormant (ticket 12) but the frontend does not
   call it (no `fetch`/API calls in `src/`; `worker/` +
   `migrations/0001_init.sql` present, unused in production).
4. Cloudflare cleanup pending on `cleanup-cloudflare` branch, merges after
   ticket-16. This verification added/removed no infrastructure.

## Gates (fresh evidence, `TMPDIR=/mnt/data/.tmp-saveworld`)

| Gate                    | Result                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `pnpm run typecheck`    | PASS (exit 0)                                                                                                              |
| `pnpm run test`         | PASS — 37 files, **296 passed \| 1 skipped** (297)                                                                         |
| `pnpm run test:e2e`     | PASS — **91 passed, 1 skipped** (chromium + mobile-chrome; skip = chromium accessibility mobile-menu test)                 |
| `pnpm run build`        | PASS; `dist/index.html` == `dist/200.html` (770 bytes, `cmp` identical; `scripts/prepare-surge.mjs` copies index→200.html) |
| `pnpm run check:bundle` | PASS — all chunks within budget (index 266.3 kB / 300 kB, GlobeCanvas 900.2 kB / 1020 kB, CrisisMap 1011.1 kB / 1150 kB)   |

Gates were green both before and after the defect fix below (the defect was
temporal — assessments expire 2026-12-01 — and no injected-`now` test had
covered the production default path; the live audit caught it).

## Defect found by live audit, fixed, redeployed, re-verified

**Defect:** trust-eligibility "now" was inconsistent. `DonatePage` and
`CrisisProfilePage` froze eligibility at the dataset capture instant
(2026-06-15), while organization/opportunity pages used the real clock.
Live on 2026-12-16, `/donate` and the Sudan profile still presented WFP /
UNHCR donation and opportunity CTAs although their trust assessments had
expired on 2026-12-01 and the same pages' organization profiles stated
"Assessment expired … not currently presented as a trusted donation
destination". Additional bypass: the crisis-profile opportunity CTA was
rendered whenever an application URL existed, with no trust/expiry gate.

**Fix (trivial, integrity path only):**

- `src/pages/donate/DonatePage.tsx` — default reference instant is now the
  real current instant (injectable `now` retained for tests); header
  comment updated.
- `src/pages/crisis-profile/CrisisProfilePage.tsx` — new `eligibilityDate`
  (real clock unless `now` injected) drives trust-line, relationship
  trusted-destination note, appeal eligibility and reasons; freshness
  _display_ stays frozen at the labelled capture date. Opportunity CTA now
  gated with `assessOpportunityAccess` (actionable only), with explicit
  "Applications are not currently open through this listing: …" reasons
  otherwise. Dead `referenceDate` declaration removed.
- `src/pages/crisis-profile/CrisisProfilePage.test.tsx` — test helper
  injects `now={dataset.capturedAt}` (same pattern as organization-profile
  tests) so tests evaluate at capture instant deterministically.
- `e2e/journeys.spec.ts` — ACT donate test now mirrors the existing
  opportunity gated-branch pattern: asserts the CTA (external, `_blank`,
  `noopener noreferrer`, last-checked) when eligible, else asserts the
  explicit "No eligible donation appeals are listed" empty state and zero
  donation links.

**Re-verification:** typecheck PASS; unit 296 passed \| 1 skipped; e2e
91 passed \| 1 skipped; build PASS, `200.html` identical; bundle PASS;
`pnpm run deploy:surge` → "Success! - Published to saveworld.surge.sh".
Live re-check after deploy: `/donate` shows the gated empty state with
zero "Donate through" links; `/crises/sudan-conflict` shows no
Donate-through or View-opportunity links, appeal section states "Not
presented as trusted donation destination" with reasons and no donation
link; opportunity detail gated-closed with reasons; example fictional org
unchanged (no donation CTA); WFP profile expired banner unchanged.

Minor residual wording note (not fixed, non-minimal): the Sudan appeal
reasons line reads "organization trust is VERIFIED" (classification) while
the preceding line correctly states it is not presented as a trusted
destination because the assessment expired. Honest, slightly terse.

## Live content audit (https://saveworld.surge.sh, browser UA)

All 22 audited routes returned HTTP 200 (SPA shell via `200.html`):
`/ /explore /crises /crises/myanmar-earthquake-2025 /crises/sudan-conflict
/organizations /organizations/example-community-relief-collective
/organizations/world-food-programme /donate /needs /opportunities
/opportunities/wfp-logistics-remote-sample /stories
/stories/ukraine-shelter-support-sample /impact /about /methodology
/sources /admin /submit-organization /submit-opportunity
/this-route-does-not-exist /search?q=sudan`.

| Check                              | Evidence                                                                                                                                                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose immediate, no account wall | Home H1 + purpose paragraph; Discover/Understand/Match/Act/Measure; "No account is needed"                                                                                                                                                                          |
| Sample-data label                  | Crisis/org/appeal/story records labelled "Sample data — illustrative only", captured 15 June 2026. Home asserts no crisis data and carries no sample label (nothing to misread as live)                                                                             |
| Unknown ≠ zero                     | Sudan affected/displaced/quantities "Unknown — not reliably reported. Unknown does not mean zero or no need"; funding requested/pledged/received distinct, all "Unknown / Not published" (seed `unknownMoney`)                                                      |
| Stale labelled stale               | Myanmar: "Freshness: Stale", "This profile is stale: information last reviewed 2 March 2026"                                                                                                                                                                        |
| Sources traceable                  | Sudan profile sources ReliefWeb / UNHCR / WFP with published/retrieved/reviewed dates + confidence                                                                                                                                                                  |
| UNVERIFIED fictional org           | Example Community Relief Collective: classification UNVERIFIED, no evidence, "No donation link is shown for this appeal", paused/unverified appeal shown without link; only external link is its labelled sample website (not a donation CTA)                       |
| Eligible VERIFIED appeals          | Pre-fix live: WFP + UNHCR external-only (wfp.org / unhcr.org), "Destination last checked: 12 June 2026", distinct Funds requested/pledged/received + Assistance delivered. Post-fix (assessments expired 2026-12-01): honestly gated closed with reasons, zero CTAs |
| No payment collection / no ranking | "does not collect or process donations … takes no commission … clicking never counts as a donation"; alphabetical neutral order, no purchased position                                                                                                              |
| No composite Opportunity Gap score | `/needs`: "no composite score and no ranking of suffering"; all seed needs "Insufficient evidence — gap cannot be confidently assessed"; no card claims "under-addressed" on seed evidence; methodology states no composite score                                   |
| Trust ≠ relevance                  | Crisis relationship sections show documented involvement separately from TrustBadge classification                                                                                                                                                                  |
| Stories / impact honesty           | Impact page keeps organization-reported strictly separate from verified; clicks/pledges never aid delivered; unknown quantity "not zero". Story detail: no exploitative imagery/media, sample summary, source attributed                                            |
| No-WebGL fallback                  | WebGL-disabled `/explore`: "3D globe unavailable (WebGL unavailable). The text list below gives the same crises" — full list works                                                                                                                                  |
| `/admin`, submissions              | Public "Page not found" (ticket 14 skipped; submissions are Phase 2 surfaces). No admin exposed                                                                                                                                                                     |
| `/search`                          | Honest foundation stub: "Search is not available yet … An empty result here does not mean there is no humanitarian need"                                                                                                                                            |

## Codebase audit

- **Routes vs spec §4.5** (`src/App.tsx`): `/ /explore /crises
/crises/:slug /organizations /organizations/:slug /needs /opportunities
/opportunities/:slug /donate /impact /stories /stories/:slug /about
/methodology /sources` plus `*` → NotFoundPage. Missing vs §4.5:
  `/submit-organization`, `/submit-opportunity` (Phase 2 surfaces, public
  404), `/admin` (ticket 14 skipped, public 404). Extra: `/search` honest
  stub. All public routes work directly and on refresh live (Surge
  `200.html` fallback; `cmp` identical).
- **Hard constraints:** never collects donations/payment (external-only
  CTAs, `target=_blank rel=noopener noreferrer`); UNVERIFIED never a
  trusted destination (eligibility domain helpers +
  `isTrustAssessmentExpired`); no bought trust/ranking (no purchase code
  path; neutral alphabetical ordering); requested/pledged/received/
  delivered distinguished, unknown stays `null` (seed `unknownQuantity` /
  `unknownMoney`); attribution + publication/retrieval/review dates and
  freshness preserved; dignity (no imagery/media in stories, no gamified
  suffering); no generative-AI crisis facts (curated seed only, labelled
  sample); public discovery without account and without WebGL (above).
- **WCAG:** `e2e/accessibility.spec.ts` runs axe (`@axe-core/playwright`,
  tags wcag2a/2aa/21a/21aa/22aa) inside the green 91-passed e2e suite.
- **Git hygiene:** no tracked `CNAME`, `.surge/`, or `CLAUDE.md`
  (`git ls-files` clean; `.gitignore` covers `CNAME`, `.surge/`, `dist/`,
  `node_modules/`, `.env*`). No `CLAUDE.md` created.
- **Lockfile/pinning:** `pnpm-lock.yaml` lockfileVersion 9.0; every
  dependency in `package.json` exact-pinned (no `^`/`~`/range).
- **Secrets:** pattern scan of `src/` + `dist/assets` (private keys,
  `sk-…`, `AKIA…`, `ghp_…`) — no matches; no `.env` tracked.
- **Worker dormancy:** `worker/` (handler, D1 repo/mapping, seed) +
  `worker/wrangler.api.toml` + `migrations/0001_init.sql` exist from
  ticket 12; frontend makes no API calls. `origin/ticket-13` confirmed
  not an ancestor of main (parked, unmerged; not merged here).
- **Editorial corrections:** `/sources` "Corrections and traceability"
  and `/methodology` "Limitations, uncertainty, and corrections" state
  corrections are never silently overwritten and records preserve
  publication/retrieval dates; evidence records are individually dated
  and confidence-rated. The seed contains no correction instances to
  display.

Known pre-existing inconsistency, disclosed not fixed (non-minimal):
crisis-directory freshness defaults to the real clock while crisis
profiles freeze freshness at the labelled capture date; both surfaces
label their basis, and directory freshness is not presented as live
crisis data.

## Verdicts

Legend: **PASS** / **FAIL** (defect, now fixed where noted) /
**DEVIATION** (user-approved decision amending spec) / **NOT MET**.

### Spec §8 — Product completeness (13)

| Criterion                                       | Verdict         | Evidence                                                                                                                                                                                                  |
| ----------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose understood immediately                  | PASS            | Home H1 + purpose paragraph (live)                                                                                                                                                                        |
| Explore emergencies globally                    | PASS            | `/explore` globe + map (live, e2e)                                                                                                                                                                        |
| Globe and map distinct purposes                 | PASS            | Cinematic globe exploration vs operational MapLibre map                                                                                                                                                   |
| Find a crisis without the globe                 | PASS            | Text-list fallback (WebGL-disabled audit) + `/crises` directory                                                                                                                                           |
| Every published crisis has a useful profile     | PASS            | All 4 seed crises have profiles (Sudan/Myanmar live-audited). Sample scope caveat under "real data"                                                                                                       |
| Traceable sources and dates                     | PASS            | Source records with published/retrieved/reviewed dates + confidence (live Sudan)                                                                                                                          |
| Discover relevant needs                         | PASS            | `/needs` cards with honest insufficient-evidence states                                                                                                                                                   |
| Discover responding organizations               | PASS            | `/organizations` directory + profiles (live)                                                                                                                                                              |
| Trust status visible and explained              | PASS            | TrustBadge, classification, evidence, explanation, expiry banner on profiles                                                                                                                              |
| Donation destinations official and checked      | PASS (post-fix) | External official destinations, verified + last-checked 2026-06-12; expired assessments now honestly withdraw CTAs. Pre-fix live state was FAIL (temporal defect above), fixed + redeployed + re-verified |
| Opportunities: eligibility + responsible orgs   | PASS            | Named org, eligibility text, last-checked; gated with reasons when trust expired                                                                                                                          |
| Stories/impact distinguish reported vs verified | PASS            | Impact page separation; story verificationStatus values                                                                                                                                                   |
| Methodology and limitations explained           | PASS            | `/methodology`, `/sources`, `/about` (live)                                                                                                                                                               |

### Spec §8 — Trust and integrity (8)

| Criterion                                            | Verdict | Evidence                                                                                                                                        |
| ---------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| UNVERIFIED not trusted destinations                  | PASS    | Fictional UNVERIFIED org: no donation CTA, explicit text (live)                                                                                 |
| No purchased favorable trust                         | PASS    | No purchase mechanism anywhere; neutral ordering; methodology states it                                                                         |
| Trust and relevance separate                         | PASS    | Relationship sections vs TrustBadge (live)                                                                                                      |
| No unsupported impact claims                         | PASS    | Unknown≠zero discipline; reported vs verified separation                                                                                        |
| Missing data ≠ absence of need                       | PASS    | "Unknown does not mean zero or no need" (live, all profiles)                                                                                    |
| Old data not presented as live                       | PASS    | Myanmar "Freshness: Stale" (live); sample capturedAt labelled. Home carries no crisis data                                                      |
| Donation/volunteer links reviewed before publication | PASS    | Published links carry `verified` status + last-checked dates or are gated closed. (Publication _workflow tooling_ = ticket 14, see Phase 1 #18) |
| Editorial corrections traceable                      | PASS    | `/sources` + `/methodology` corrections policy; dated evidence records; no seed correction instances                                            |

### Spec §8 — Technical completeness (11)

| Criterion                                   | Verdict                   | Evidence                                                                                                                                                                        |
| ------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production build succeeds                   | PASS                      | Fresh build exit 0                                                                                                                                                              |
| TypeScript checks pass                      | PASS                      | `tsc -b` exit 0                                                                                                                                                                 |
| Automated tests pass                        | PASS                      | 296 passed \| 1 skipped; e2e 91 passed \| 1 skipped                                                                                                                             |
| Public routes direct and on refresh         | PASS                      | All 22 audited routes HTTP 200 live; `200.html` identical                                                                                                                       |
| Administrative routes enforce authorization | DEVIATION (user-approved) | No `/admin` route exists (ticket 14 SKIPPED); public 404 live. No admin surface is exposed, so no authorization boundary exists to enforce — recorded, not waived silently      |
| No secrets in browser                       | PASS                      | Bundle/src secret-pattern scan clean; env files gitignored                                                                                                                      |
| DB/API validation server-side               | DEVIATION (user-approved) | Static-only deployment; Worker/D1 (ticket 12) merged dormant, frontend calls no API. Server-side validation code exists in `worker/` but is not in the deployed production path |
| Deploys to Cloudflare Pages                 | DEVIATION (user-approved) | Deployed to Surge (`saveworld.surge.sh`) instead; `deploy:pages` script remains pending `cleanup-cloudflare` branch                                                             |
| Usable without WebGL                        | PASS                      | WebGL-disabled live audit: full text list                                                                                                                                       |
| Mobile and desktop functional               | PASS                      | e2e chromium + mobile-chrome projects green                                                                                                                                     |
| Critical accessibility met                  | PASS                      | axe WCAG 2.0/2.1/2.2 A+AA suite green in e2e                                                                                                                                    |

### Spec §8 — Experience quality (7)

Assessor-confirmed by live walkthrough + e2e journeys (subjective items
recorded as judgment, not measurement):

| Criterion                                               | Verdict                                                                               |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Globe memorable first impression                        | PASS (assessor judgment)                                                              |
| Map genuinely useful for exploration                    | PASS                                                                                  |
| Crisis details readable and actionable                  | PASS (CTAs honest post-fix)                                                           |
| Important information never hidden behind animation     | PASS (content present in DOM text; full list without WebGL; JS-required SPA inherent) |
| Opportunities discoverable without unnecessary friction | PASS (no account; directory + detail)                                                 |
| Not a generic dashboard template                        | PASS (assessor judgment)                                                              |
| Consistent visual identity across routes                | PASS                                                                                  |

### Phase 1 must-include (spec.md Phase 1, items 1–18)

| #   | Item                                                          | Verdict                                                                                                                      |
| --- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | Distinctive global homepage                                   | PASS                                                                                                                         |
| 2   | Interactive globe                                             | PASS                                                                                                                         |
| 3   | Functional operational map                                    | PASS                                                                                                                         |
| 4   | Curated crisis directory                                      | PASS                                                                                                                         |
| 5   | Crisis detail pages                                           | PASS                                                                                                                         |
| 6   | Crisis categories and filters                                 | PASS                                                                                                                         |
| 7   | Humanitarian needs                                            | PASS                                                                                                                         |
| 8   | Source attribution and freshness information                  | PASS                                                                                                                         |
| 9   | Organization directory                                        | PASS                                                                                                                         |
| 10  | Organization profiles                                         | PASS                                                                                                                         |
| 11  | Initial trust classifications                                 | PASS (5 orgs classified with evidence/explanations; all sample assessments expired 2026-12-01 and are now displayed as such) |
| 12  | Official donation destinations                                | PASS (official, verified, last-checked; currently gated closed live due to expiry — honest empty state)                      |
| 13  | Opportunity discovery with curated external application links | PASS                                                                                                                         |
| 14  | Humanity in Action editorial section                          | PASS                                                                                                                         |
| 15  | Methodology and transparency pages                            | PASS                                                                                                                         |
| 16  | Responsive layouts                                            | PASS                                                                                                                         |
| 17  | Accessible non-WebGL experience                               | PASS                                                                                                                         |
| 18  | Basic protected editorial and data-management workflows       | DEVIATION (user-approved) — ticket 14 SKIPPED; `/admin` public 404                                                           |

Plus the Phase 1 data requirement ("must use real, attributable data …
Sample data … must never be mistaken for live information in production"):
**NOT MET** — production dataset is labelled sample seed (kind `sample`,
capturedAt 2026-06-15, every record visibly labelled, no invented
quantities). It is never mistaken for live information, but it is not real
production crisis data. Recorded honestly per the user decision; no real
crisis data was invented to paper over this.

### Ticket 16 own criteria (6)

| Criterion                                                                                                 | Verdict                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build/TS/tests pass; deploys to Cloudflare Pages; routes direct/refresh                                   | DEVIATION (user-approved) — build/TS/tests PASS (296/1, 91/1), routes PASS on Surge; Cloudflare Pages replaced by Surge per decision (1)                                                                      |
| Trust/integrity evidenced                                                                                 | PASS (post-fix; temporal eligibility defect found by live audit, fixed, redeployed, re-verified)                                                                                                              |
| Technical: backend-enforced admin, server-side validation, no secrets, real data, no-WebGL mobile/desktop | NOT MET as a whole — no-secrets PASS, no-WebGL PASS; admin authorization DEVIATION (absent, ticket 14 skipped), server validation DEVIATION (dormant backend), real production data NOT MET (labelled sample) |
| Product completeness walkthrough-verified                                                                 | PASS                                                                                                                                                                                                          |
| Experience quality confirmed                                                                              | PASS (assessor-confirmed)                                                                                                                                                                                     |
| Unmet criteria block release declaration, recorded not waived                                             | PASS (this report)                                                                                                                                                                                            |

## Code review of the fix (two axes)

- **Standards:** reuses the established injectable-`now` pattern and the
  existing expiry-aware domain helpers (`isEligibleDonationDestination`,
  `isTrustedDonationOrganization`, `assessOpportunityAccess`); e2e mirrors
  the pre-existing gated-branch pattern used for opportunities; unit-test
  helper change matches the organization-profile test convention. No new
  dependencies, no style departures.
- **Spec:** aligns production behaviour with AGENTS.md hard constraints
  and §8 trust items (expired assessment ⇒ not a trusted destination);
  freshness display unchanged (labelled capture snapshot). Residual risks
  noted above (Sudan reasons wording terseness; directory/profile
  freshness-basis difference) — disclosed, not hidden.

## Overall verdict

**NOT READY: 1 not-met item** for a spec-complete Phase 1 release
declaration — production data is labelled sample data, not real
attributable crisis data (spec Phase 1 data requirement; ticket-16
technical criterion). In addition, **3 user-approved deviation themes**
are recorded: (1) Surge static deployment instead of Cloudflare Pages;
(2) ticket 14 skipped — no protected editorial/admin workflows, no admin
authorization surface; (3) dormant Worker/D1 backend — no server-side
validation in the deployed path.

Everything else passes: all §8 product, trust/integrity and experience
items; technical build/test/routes/secrets/WebGL/mobile/accessibility
items; 17 of 18 Phase 1 must-include items (item 18 = approved
deviation). One live-audit defect (temporal trust-eligibility
inconsistency) was found, fixed, redeployed to Surge, and re-verified
live.

As an explicitly labelled sample-data foundation release on Surge, the
current production build faithfully implements what it claims — but it
must not be declared a spec-complete Phase 1 release until the not-met
data item is resolved (real attributable data via ticket 13 / editorial
workflows), which remains parked/skipped by user decision.
