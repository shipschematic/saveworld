# 04: Operational map and crisis directory

**What to build:** A visitor can explore crises on an accurate operational map with zoom, pan, geographic layers, and interactive markers, and can find the same crises through a searchable crisis directory without using the globe or map at all. The operational map, the globe, and the directory share one selected-crisis and filter state established in the data contract, so switching surfaces preserves the visitor's context. Map data requests are scoped to the visible area and lighter than full crisis-profile payloads, and every crisis is reachable by a stable direct link.

**Blocked by:** 01 — Foundation: deployed app shell and project foundations; 02 — Domain data contract and curated sourced seed data

**Status:** ready-for-agent

- [ ] A visitor can zoom and pan the operational map, toggle named geographic layers, see which layers are active, and activate a crisis marker for a preview with source and freshness.
- [ ] A visitor can search and filter the crisis directory by category, region, crisis status, opportunity availability, and under-addressed state, with no globe or WebGL required.
- [ ] Selected crisis and active filters stay synchronised when moving between globe, operational map, and directory.
- [ ] Crisis cards show last-updated date and source attribution, and stale records are flagged rather than presented as live.
- [ ] Empty, loading, and data-loading-failure states explain what happened and how to recover, on mobile touch as well as desktop.
- [ ] A text alternative lists the crises available on the map for visitors unable to interact with geographic visualisation.
- [ ] Tests cover geographic filtering, marker selection, shared selection state, and the directory-without-globe journey.
