# Technical hardening record — ticket 40

Parent spec #17. Covers ISSUE-040 (document head), ISSUE-041 (asset
cache headers), ISSUE-042 (unreachable editorial source URL),
ISSUE-045 (claim-less source-registry entries), and the dead-code
sub-claim of ISSUE-033, plus adoption of the ticket-37 design tokens in
the pages #37 was fenced out of.

## Head / assets (ISSUE-040)

`index.html` now carries, in addition to the existing description:

- `favicon.svg` — a simple geometric site mark (teal rounded square,
  globe outline/meridians; no documentary imagery).
- `site.webmanifest` — name, short name, description, `standalone`
  display, theme/background colours, the SVG icon.
- `theme-color` `#115e59` (the `primary` token value, teal-800).
- Canonical URL and Open Graph / Twitter summary-card metadata
  (site-level title/description/URL; no `og:image`, as no approved
  share image asset exists).
- Preconnects for the basemap origins below.

Entity-aware share previews: runtime `document.title` is already
entity-aware per route (ticket 38, in the fenced `AppShell`, unchanged
here). Static social scrapers do not execute the SPA, so they receive
the site-level tags above; per-entity `og:title` would require
prerendering, which the static Surge deployment does not do. Recorded
as a limitation, not silently claimed.

Basemap origins (preconnected): the operational map style is
`https://basemaps.cartocdn.com/gl/positron-gl-style/style.json`
(`src/components/map/map-helpers.ts`, read-only during this ticket),
and that style's vector source tiles are served from
`https://tiles.basemaps.cartocdn.com/...` (live style JSON,
`sources.protomaps.tiles`, checked 2026-12-16). Both origins are
preconnected.

## Deployed cache headers (ISSUE-041) — verified live, recorded

Checked live on 2026-12-16 against the deployed Surge site:

- `GET https://saveworld.surge.sh/assets/index-DYpr9Q1x.js` →
  `cache-control: public, max-age=0, must-revalidate`, with an `etag`
  and `surge-cache: HIT`.
- `GET https://saveworld.surge.sh/sources` (the SPA shell) → same
  `cache-control` value.

So fingerprinted assets are **not** long-cached by the current Surge
deployment: browsers must revalidate, which the etag makes cheap
(conditional requests), but no immutable/max-age caching is in effect.
This repo's deploy path (`surge dist`, SPA fallback via `200.html`)
carries no header configuration, and none was invented here; changing
deployed cache behaviour would need a Surge-level decision. Recorded
as verified-live behaviour and a limitation.

## Dead code removed (ISSUE-033 sub-claim)

Each removal was grep-checked across `src`, `e2e`, `scripts`, config
and HTML before removal (counts are references outside the file's own
definition):

| Item                            | Evidence before removal                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/PlaceholderPage.tsx` | Only hit for `PlaceholderPage` anywhere was its own export line; zero importers.                                                                                                                |
| `public/_redirects`             | Cloudflare-style artefact; only repo hit was a comment in `scripts/prepare-surge.mjs` noting Surge ignores it. Surge SPA fallback is `200.html` (verified by build `cmp` and direct-route e2e). |
| `sampleNoticeClass` export      | Exactly one occurrence (its definition) in `src/pages/transparency/transparency-labels.ts`.                                                                                                     |
| `SEED_DATASET` alias            | Exactly one occurrence (its definition) in `src/domain/seed-data.ts`.                                                                                                                           |

Retained deliberately: `src/vite-env.d.ts` (TypeScript ambient entry,
not a component import); definition-only domain **type** exports
(e.g. `DataStatus`, `SeverityLevel` in `src/domain/enums.ts`) — type-only
domain vocabulary with no runtime reachability, kept for contract
consistency; and unused exports inside fenced globe/map files (an
unreferenced date-format helper in the globe preview, marker-encoding
types), deferred to ticket 39 rather than edited here.

## Source registry hygiene (ISSUE-042, ISSUE-045)

- Editorial source (`src-saveworld-editorial`): the seeded URL
  `https://saveworld-d4p.pages.dev/sources` failed recheck on
  2026-12-16 (`curl` exit 35, HTTP 000), matching ISSUE-042. Corrected
  to the deployed Surge registry URL
  `https://saveworld.surge.sh/sources` (HTTP 200).
- Reachability recheck 2026-12-16 for the other nine registry URLs:
  200 for UNHCR Data Portal, ReliefWeb, WHO, UNICEF, ICRC, MSF and UN
  OCHA; WFP and UNHCR main returned 403 bot-protection responses
  (TLS-reachable, not dead hosts) — no URL change made on that basis.
- Claim-less entries: `src-unicef`, `src-icrc` and `src-unocha` each
  occurred exactly twice in the seed (their definition and their own
  self-attribution) — no evidence record or other record attribution
  cites them (ISSUE-045). They are **retained and explicitly labelled**:
  the Sources page now computes the cited-source set (evidence records
  plus every non-registry record attribution) and marks any uncited
  entry "Registry entry only — no displayed claim in this dataset cites
  this source yet", so no registry entry is presented as supporting
  evidence it does not support. The label is computed, not hand-written
  per entry, so it stays true if the dataset changes.

## Ticket-37 adoption in formerly fenced pages

Colour/token swaps to the `src/index.css` `@theme` tokens (identical
oklch values, so computed colours are unchanged), plus caution
unification where a page used the lighter `amber-300` border literal:

- `DonatePage` (+ `DonationAppealCard`): `pageTitleClass`, sample note
  now the shared `CautionNote` primitive (same `role="note"`), token
  colours throughout the filters/buttons/cards.
- `OpportunityDetailPage`: token colours; sample-note border unified
  to `border-caution-border`; sizes/weights/text unchanged.
- `NeedsPage` (+ `NeedGapCard`): token colours; under-addressed chip
  colours now the stale tokens (ring literal retained, see deferred).
- `CrisesPage` (+ `CrisisCard`, `CrisisFilters`): `pageTitleClass`;
  sample/unresolved notes' borders unified to `border-caution-border`;
  stale freshness badge now `bg-stale-bg`/`text-stale-text`, current
  badge and open-opportunities pill now the verified tokens — all with
  identical computed colours and unchanged geometry/text.
- `ExplorePage`: `pageTitleClass`; caution-note colours now the
  caution tokens (identical values); geometry unchanged.
- `OrganizationsDirectoryPage` and `OpportunitiesDirectoryPage`
  (the other directories): token colours throughout their filter
  controls and cards (identical values).

### Filter touch targets (#39 follow-up)

All directory filter checkbox rows now render at least 44px tall, with
the wrapping label as the target and the visible checkbox glyph left
at its symbolic 20px (hit-area/visual split, as for map markers).
Converted here: the shared `CrisisFilters` label rows (Crises +
Explore; previously 24px, `items-start` with no minimum height) and
the "Crisis locations" map-layer row on `CrisesPage`. Already compliant
and verified unchanged: Donate, Needs, Organizations and Opportunities
filter rows (`min-h-11` labels). Proven by an e2e bounding-box test
over all six directory routes on desktop and mobile projects. Inline
text links inside prose/card copy remain below 44px by design (they are
text links, not row controls) and are outside this item.

Deferred (report-only, no exact-value token exists or file fenced):
the red status badge and `bg-slate-100` surfaces in
`OpportunityDetailPage`; the `bg-teal-100` sample pill in `NeedsPage`;
emerald/red callout colours in `OpportunityApplicationCallout`; the
`sufficient-evidence` emerald chip and `ring-amber-300` in
`NeedGapCard`; `border-slate-400`, `text-teal-950`, and
`hover:text-teal-700` literals (no token maps to those values);
section-heading serif harmonisation where the primitive would also
change weight/colour (token colours swapped, type scale retained);
and all literals in fenced `AppShell`, globe/map components, and
`CrisisProfilePage` (`#26`/`#39` follow-ups).
