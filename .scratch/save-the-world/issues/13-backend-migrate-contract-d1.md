# 13: Backend migration and contract: seeded data moves to D1

**What to build:** Migrate and contract steps of the static-to-backend migration: every seeded record accumulated across the public slices is imported into D1 through a reviewed, repeatable import that preserves source attribution, publication and retrieval dates, confidence, and freshness exactly, and production public reads switch to the Workers APIs. Parity between the seeded source and D1 is verified record-for-record before the static production seed is retired; development fixtures may remain only if clearly labelled as sample data. The Phase 1 interface, filters, globe, map, and profiles continue working unchanged against the new source, with a documented rollback path if parity fails.

**Blocked by:** 12 — Backend expansion: Workers public read APIs and the D1 model

**Status:** ready-for-agent

- [ ] All seeded Crisis, Need, Organization, Trust Assessment, appeal, opportunity, story, impact, source, and evidence records are present in D1 with attribution, dates, confidence, and status intact.
- [ ] Parity checks compare counts and key fields between the seeded source and D1, and duplicate-record handling is tested.
- [ ] Production public reads are served by the Workers APIs with the interface unchanged and the full automated suite green through the switch.
- [ ] The static production seed is retired only after parity passes, and any remaining development sample data is visibly labelled and unreachable as live production content.
- [ ] Stale-data flags and freshness classification behave identically against D1-backed reads.
- [ ] A rollback to the static source is documented and rehearseable if migration defects appear after cutover.
