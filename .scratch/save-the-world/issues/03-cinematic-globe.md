# 03: Cinematic globe crisis exploration

**What to build:** A visitor arriving at the homepage sees a cinematic, rotatable globe carrying crisis markers differentiated by situation, category, and severity, and can activate a marker to see a crisis preview (summary, status, freshness, and source) and continue to the full crisis profile. The globe is an exploration and storytelling surface, not the sole source of geographic truth, and it must never block access to crisis information: when WebGL is unavailable, the 3D library fails or loads slowly, or the visitor prefers reduced motion, an equivalent non-3D path to the crisis directory and operational map is offered instead. The globe loads lazily so the main interface is usable while it initialises.

**Blocked by:** 01 — Foundation: deployed app shell and project foundations; 02 — Domain data contract and curated sourced seed data

**Status:** ready-for-agent

- [ ] A visitor can rotate the globe, identify markers by crisis category and status using non-colour cues as well as colour, and activate a marker by pointer and keyboard.
- [ ] Activating a marker shows a crisis preview with summary, status, source attribution, and last-updated date, and links onward to the crisis profile.
- [ ] With WebGL unavailable or disabled in tests, the visitor still reaches the same crises through a directory or map link, with no blank or broken entry experience.
- [ ] Reduced-motion preference stops rotation and animation, and essential information is never hidden behind animation.
- [ ] Globe initialisation failure shows a recoverable error state while directory and map navigation remain available.
- [ ] Component tests cover marker selection, WebGL-unavailable fallback, and reduced-motion behaviour without depending on exact frame rendering.
