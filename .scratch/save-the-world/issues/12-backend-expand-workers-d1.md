# 12: Backend expansion: Workers public read APIs and the D1 model

**What to build:** Expand step of the static-to-backend migration: the normalized relational model for all Phase 1 entities — Crisis, Crisis Update, Need, Organization, Trust Assessment, Organization–Crisis relationship, Donation Appeal, Opportunity, Source, Evidence Record, Impact Record, and Story — is created in Cloudflare D1, and Cloudflare Workers serve public read APIs behind the same client contracts established by the seeded data layer, so the existing interface can switch source per domain without UI changes. The seeded static data remains available during this step; nothing is retired yet. Public endpoints return only published, approved information, with pagination, explicit filtering and sorting, bounding-box queries for operational map data, consistent error responses, and server-side validation. Secrets live only in Cloudflare bindings, never in the browser bundle.

**Blocked by:** 02 — Domain data contract and curated sourced seed data; 07 — Organization directory, profiles, and trust; 08 — Donation discovery; 09 — Contribution Exchange opportunities; 10 — Humanity in Action and stories

**Status:** ready-for-agent

- [ ] The D1 model covers every Phase 1 entity with its source, date, confidence, and status fields preserved from the domain contract.
- [ ] Public read endpoints serve crises, needs, organizations, appeals, opportunities, stories, impact records, and sources/filtering identical in shape to the established client contracts.
- [ ] Unpublished or unapproved records are never returned by public endpoints, proven by API tests with isolated test data.
- [ ] Collection endpoints support pagination and explicit filter and sort parameters, and map queries accept a geographic bounding box returning lighter payloads than crisis profiles.
- [ ] Invalid requests return a stable error code and human-readable message without leaking internal exceptions, secrets, or personal information.
- [ ] The frontend remains fully green on the static seed source while each domain can be switched to the Workers source independently.
