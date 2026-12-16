/**
 * Ticket 38: slug -> entity-name map for centrally resolved document
 * titles in AppShell.
 *
 * The names are the dataset's published entity names (acronyms
 * intact). Kept as a tiny literal map instead of importing the full
 * dataset into the entry chunk (bundle budget). The drift-guard test
 * in detail-titles.test.ts fails if the sample dataset and this map
 * ever disagree, so a future data change cannot silently stale a
 * title. Publication rules mirror the detail pages: crises,
 * organizations and stories are titled only when published;
 * opportunities are titled by slug regardless of status.
 */

export const DETAIL_TITLE_NAMES: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  "/crises/": {
    "sudan-conflict": "Sudan conflict (sample record)",
    "ukraine-war": "Ukraine war (sample record)",
    "gaza-humanitarian-emergency":
      "Gaza humanitarian emergency (sample record)",
    "myanmar-earthquake-2025": "Myanmar earthquake 2025 (sample record)",
  },
  "/organizations/": {
    "world-food-programme": "World Food Programme",
    unhcr: "UNHCR",
    "medecins-sans-frontieres": "Médecins Sans Frontières",
    "world-health-organization": "World Health Organization",
    "example-community-relief-collective":
      "Example Community Relief Collective (sample organization — not a real organization)",
  },
  "/stories/": {
    "ukraine-shelter-support-sample":
      "Shelter support in Ukraine: what agencies report (sample summary)",
    "myanmar-earthquake-recovery-sample":
      "Myanmar earthquake recovery: early shelter efforts (sample summary)",
  },
  "/opportunities/": {
    "wfp-logistics-remote-sample":
      "Logistics support roles (sample record — verify at WFP)",
    "msf-healthcare-expertise-sample":
      "Healthcare expertise roles (sample record — verify at MSF)",
    "unhcr-shelter-support-sample":
      "Shelter support volunteering (sample record — verify at UNHCR)",
  },
};

export const DETAIL_NOT_FOUND_TITLES: Readonly<Record<string, string>> = {
  "/crises/": "Crisis not found",
  "/organizations/": "Organization not found",
  "/stories/": "Story not found",
  "/opportunities/": "Opportunity not found",
};
