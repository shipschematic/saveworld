# 02: Domain data contract and curated sourced seed data

**What to build:** A visitor-facing public read layer can supply curated, real, attributable Crisis, Need, Organization, Source, and Evidence records (plus Organization–Crisis relationships and Trust Assessment records), with contract shapes also defined for Donation Appeal, Opportunity, Story, and Impact Record so later slices add records without redesigning the model. Every seeded record is validated at runtime, carries source attribution with publication, retrieval, and review dates plus confidence and freshness, and is clearly labelled as sample data if used in development so it is never mistaken for live information in production. A shared filter and selected-crisis model (category, region, crisis status, opportunity availability, under-addressed) is established here for reuse by the globe, operational map, and directory. Later backend migration must be able to replace the seeded source behind this same contract without UI changes.

**Blocked by:** 01 — Foundation: deployed app shell and project foundations

**Status:** ready-for-agent

- [ ] Every seeded Crisis and Need validates against the domain contract and carries a named Source, publication date, retrieval or review date, confidence, geographic scope, and need category.
- [ ] Invalid or incomplete records (missing source, date, or confidence) are rejected by validation tests rather than silently published.
- [ ] Freshness classification flags stale records as stale, and missing data is represented as unknown or incomplete, never as absence of need.
- [ ] Sample or development data is visibly labelled and cannot be presented as live production information.
- [ ] The shared filter and selected-crisis model supports filtering by category, region, status, opportunity availability, and under-addressed state, and is consumable by globe, map, and directory alike.
- [ ] Domain tests cover crisis status, need categorisation, and source freshness, including missing-data boundary cases.
