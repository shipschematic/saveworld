# 15: Accessibility, performance hardening, and end-to-end journeys

**What to build:** Every Phase 1 surface is hardened so the product is genuinely usable by keyboard, screen-reader, touch, reduced-motion, and low-power WebGL-off visitors, while staying fast on mobile. This is a verification-focused slice over the finished surfaces: accessibility defects are fixed wherever they are found, heavy globe and map code stays lazy-loaded per route, and the essential end-to-end journeys are automated — exploring the globe, opening a crisis profile, filtering crises and an under-addressed need, reviewing an organization's trust, opening its official donation destination and a volunteering opportunity's application destination, reading a story and an impact record's evidence, completing an administrator review, and confirming an unauthorized administrative attempt is refused, including on a mobile viewport and with WebGL disabled.

**Blocked by:** 03 — Cinematic globe crisis exploration; 04 — Operational map and crisis directory; 05 — Crisis profile page; 06 — Opportunity Gap discovery; 07 — Organization directory, profiles, and trust; 08 — Donation discovery; 09 — Contribution Exchange opportunities; 10 — Humanity in Action and stories; 11 — Transparency and methodology pages; 14 — Protected editorial and administration workflows

**Status:** ready-for-agent

- [ ] Keyboard navigation, visible focus, semantic structure, accessible names, screen-reader-compatible controls, contrast, responsive text and control sizing, and non-colour status indicators meet WCAG 2.2 AA checks on all public surfaces.
- [ ] Reduced-motion preferences are respected across globe, map, and transitions, and text alternatives exist for globe and map content.
- [ ] Production bundle and route loading stay within agreed budgets with route-level code splitting and lazy-loaded 3D and map dependencies, and Core Web Vitals are measured and recorded for initial load, globe and map initialisation, route transitions, and mobile performance.
- [ ] Crisis information remains usable while the globe loads slowly or fails, proven with WebGL disabled and with simulated slow loading.
- [ ] Playwright journeys cover homepage-to-profile, crisis and need filtering, under-addressed discovery, organization trust review, external donation and application destinations, story and impact evidence, administrator review, unauthorized-admin refusal, and a mobile viewport.
- [ ] Accessibility and performance findings are fixed or explicitly recorded as release-blocking defects rather than waived silently.
