# 07: Organization directory, profiles, and trust

**What to build:** A visitor can search and filter organizations by name, humanitarian focus, and geography, distinguish international from local organizations, and open a profile showing registration and identity information, accountability documents where available, programmes and reported outcomes, geographic operations, the official website, and evidence-based related crises. Every profile shows an explicit trust classification — VERIFIED, REVIEWED, or UNVERIFIED — with the explanation and evidence behind it and the date it was last reviewed. Trust (is this organization legitimate and accountable?) is kept visibly separate from crisis relevance (is it positioned for this crisis or need?), and recommendation explanations state why an organization is suggested for a particular need.

**Blocked by:** 02 — Domain data contract and curated sourced seed data

**Status:** ready-for-agent

- [ ] A visitor can search organizations by name and filter by focus area and geography, including distinguishing local from international organizations, which are eligible for the same discovery process.
- [ ] Each profile shows registration jurisdiction, accountability links where available, programmes and reported outcomes, official website, and related crises only where supported by documented evidence.
- [ ] Trust classification (VERIFIED, REVIEWED, or UNVERIFIED) is shown with its explanation, supporting evidence, and last-reviewed date, without implying endorsement of every programme or outcome.
- [ ] Crisis-relevance explanations are separate from trust classification, so a legitimate organization is never presented as best for every crisis without documented presence, expertise, or active response evidence.
- [ ] UNVERIFIED organizations are never presented as trusted donation destinations or trusted recommendations, proven by domain eligibility tests including boundary cases.
- [ ] No organization can purchase a trust classification or favourable ranking anywhere in this surface.
- [ ] Component tests cover search, filters, trust indicators, and the trust-versus-relevance explanation.
