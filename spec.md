# SAVE THE WORLD

## Product & Engineering Specification

**Document type:** Single Source of Truth (SSOT)  
**Status:** Approved product direction — implementation specification  
**Product:** SAVE THE WORLD  
**Tagline:** The world needs help. You can make a difference.  
**Deployment target:** Cloudflare Pages  
**Primary stack:** React + TypeScript + Vite  
**Specification purpose:** This document defines the product, user experience, architecture, functional requirements, data principles, implementation decisions and testing expectations. It is the canonical reference for implementation.

---

# 1. Problem Statement

Humanitarian emergencies affect millions of people around the world, but the information and opportunities needed to respond are fragmented across news outlets, international organizations, local NGOs, charity directories, donation platforms and volunteer networks.

People who want to help face several problems:

1. They do not know where humanitarian assistance is most urgently needed.
2. They struggle to distinguish between emergencies receiving substantial international attention and crises that remain severely under-addressed.
3. They cannot easily identify which organizations are legitimate, accountable and actually working on a particular crisis.
4. They struggle to determine which organizations are best positioned to address a particular humanitarian need.
5. Donation opportunities are fragmented across hundreds of websites.
6. People with valuable professional skills often have no straightforward way to discover organizations that need their expertise.
7. Volunteering opportunities are difficult to discover and assess for legitimacy, suitability and safety.
8. Local humanitarian organizations are frequently less visible than large international organizations, even when they possess important local knowledge and operational capacity.
9. Existing platforms rarely connect humanitarian needs, trusted organizations, available human capabilities and measurable response in one coherent experience.
10. Humanitarian information is often presented through statistics and distressing imagery without giving people a clear, constructive next step.
11. People cannot easily understand whether their contributions have supported an organization, funded a programme, delivered assistance or achieved a verified outcome.
12. There is no single, accessible destination where an ordinary person can understand global humanitarian needs and discover meaningful ways to contribute.

The result is a fragmented humanitarian ecosystem in which willingness to help does not always translate into effective action.

## Product opportunity

Create a global public-interest platform that connects:

- Humanitarian emergencies and evolving crises.
- Verified information about affected communities and their needs.
- Trustworthy international and local organizations.
- Legitimate donation and volunteering opportunities.
- Professional expertise and practical resources.
- Collective humanitarian participation.
- Transparent reporting of response and verified outcomes.

The platform should make it significantly easier for people to understand where help is needed, identify credible ways to contribute and follow what happens afterward.

---

# 2. Solution

## 2.1 Product vision

SAVE THE WORLD is a global humanitarian intelligence and action platform.

It allows anyone to explore humanitarian emergencies, understand what affected communities need, discover organizations responding to those needs and find meaningful ways to contribute.

It combines three complementary product identities:

**A. The world's humanitarian command center**

A visually compelling global interface showing humanitarian emergencies, evolving conditions, geographic needs, organizations and response activity.

**B. The world's helping network**

A discovery and connection platform linking people, professional skills, resources and organizations to legitimate opportunities to help.

**C. A global movement for humanity**

A public record of collective humanitarian participation, verified contributions and meaningful progress.

The product must prioritize the command-center experience while building the foundations of a larger humanitarian ecosystem.

## 2.2 Core positioning

**SAVE THE WORLD — The world needs help. You can make a difference.**

Product description:

A global platform connecting humanitarian emergencies with people, organizations and resources capable of making a difference.

The product is not simply:

- A charity directory.
- A donation marketplace.
- A disaster news aggregator.
- A volunteering marketplace.
- A map with crisis markers.
- A statistics dashboard.

Its differentiator is the quality of the connections between humanitarian needs, trustworthy organizations and meaningful contributions.

## 2.3 Core user journey

The entire product should support five connected stages:

### DISCOVER

Discover humanitarian emergencies through an interactive global map, curated crisis information and editorial stories.

### UNDERSTAND

Understand what is happening, who is affected, what is needed, which organizations are responding and what gaps remain.

### MATCH

Find credible organizations and legitimate opportunities that correspond to the identified needs.

### ACT

Take meaningful action:

- Donate directly to an organization.
- Volunteer remotely.
- Volunteer locally or in person through legitimate organizations.
- Contribute professional expertise.
- Provide useful supplies or resources through established channels.
- Organize collective action.
- Share verified information.

### MEASURE

Understand what happened after contributing.

Show verified progress, organizational reporting, project completion and remaining challenges without exaggerating the platform's impact.

## 2.4 Target audiences

The product serves three equally important audiences.

**General public**

People who want to understand global humanitarian situations, discover important issues and follow developments.

**Contributors**

Donors, volunteers, professionals, skilled individuals, companies, universities and communities looking for ways to help.

**Organizations and partners**

International NGOs, local NGOs, humanitarian networks, professional volunteer organizations and institutional partners seeking visibility, volunteers, expertise and resources.

## 2.5 Product principles

All product and engineering decisions must follow these principles:

1. Humanity first: affected people must be represented with dignity.
2. Evidence before engagement: accuracy is more important than clicks, traffic or virality.
3. Trust before recommendations: unverified organizations must not be presented as trusted donation destinations.
4. Local organizations matter: local operational capacity must be discoverable.
5. Action over information overload: every important crisis page should provide meaningful next steps.
6. Transparency over artificial precision: uncertainty and missing information must be visible.
7. No exploitation: never gamify suffering or turn crises into entertainment.
8. No commercial influence over trust: organizations cannot buy verification or favorable rankings.
9. No false impact claims: clicks, pledges and donations must not be presented as aid delivered.
10. Sustainable growth: begin with credible coverage and expand as data quality and verification capacity improve.

---

# 3. User Stories

## 3.1 Global discovery and navigation

1. As a visitor, I want to see a global overview of humanitarian emergencies, so that I can understand where the world needs help.
2. As a visitor, I want to explore an interactive globe, so that I can discover crises geographically.
3. As a visitor, I want to transition from the globe to a detailed operational map, so that I can examine actual locations and humanitarian information.
4. As a visitor, I want to zoom into individual countries and regions, so that I can understand local situations.
5. As a visitor, I want to select a crisis marker, so that I can access its details.
6. As a visitor, I want to see crisis markers differentiated by situation and severity, so that I can understand the general context.
7. As a visitor, I want to filter crises by humanitarian category, so that I can focus on relevant needs.
8. As a visitor, I want to filter by geographic region, so that I can explore particular parts of the world.
9. As a visitor, I want to filter by crisis status, so that I can distinguish emerging emergencies, ongoing crises, deteriorating situations and recovery efforts.
10. As a visitor, I want to filter by available contribution opportunities, so that I can find situations where I can take action.
11. As a visitor, I want to identify crises with limited response capacity, so that I can discover situations that may be under-addressed.
12. As a visitor, I want to see which data layers are active, so that I understand what the map is showing.
13. As a visitor, I want to access a searchable crisis directory, so that I am not dependent on geographic navigation.
14. As a visitor, I want to see when crisis information was last updated, so that I can assess its freshness.
15. As a visitor, I want to understand where information came from, so that I can evaluate its credibility.
16. As a visitor, I want to access the platform without creating an account, so that discovering humanitarian information remains accessible.
17. As a visitor, I want the interface to work on mobile devices, so that I can explore and contribute from anywhere.
18. As a visitor, I want a useful experience even when advanced graphics are unavailable, so that the product remains accessible.

## 3.2 Crisis information

19. As a visitor, I want every crisis to have a dedicated profile, so that I can understand its situation in one place.
20. As a visitor, I want to see a clear explanation of what happened, so that I can understand the background.
21. As a visitor, I want to see the affected geographic areas, so that I can understand the extent of the emergency.
22. As a visitor, I want to see who is affected, so that I can understand the human consequences.
23. As a visitor, I want to see the most important humanitarian needs, so that I understand what assistance is required.
24. As a visitor, I want to distinguish immediate emergency needs from longer-term recovery needs, so that I understand the different stages of response.
25. As a visitor, I want to see relevant statistics with sources and dates, so that I can assess the situation.
26. As a visitor, I want to see recent developments, so that I can understand how the situation is changing.
27. As a visitor, I want to see historical context, so that ongoing crises are not presented as isolated events.
28. As a visitor, I want to see what has already been accomplished, so that the situation is not represented only through suffering.
29. As a visitor, I want to see what remains unresolved, so that I understand where further help is required.
30. As a visitor, I want to see the organizations responding to the crisis, so that I can understand who is providing assistance.
31. As a visitor, I want to see the sources and publication dates for important claims, so that I can verify the information independently.
32. As a visitor, I want to see whether information is confirmed, estimated or uncertain, so that I am not misled by false precision.
33. As a visitor, I want to understand whether the crisis is emerging, ongoing, deteriorating or in recovery, so that I can interpret its current status.
34. As a visitor, I want to see when a crisis profile was last reviewed, so that I can assess whether its overall presentation remains current.

## 3.3 Humanitarian needs and the Opportunity Gap

35. As a visitor, I want to explore needs by category, so that I can identify specific humanitarian requirements.
36. As a visitor, I want to see food and nutrition needs, so that I can understand food insecurity.
37. As a visitor, I want to see water and sanitation needs, so that I can understand access to essential resources.
38. As a visitor, I want to see shelter and housing needs, so that I can understand displacement and recovery requirements.
39. As a visitor, I want to see medical and public health needs, so that I can understand healthcare requirements.
40. As a visitor, I want to see protection and education needs, so that I can understand non-material humanitarian challenges.
41. As a visitor, I want to see infrastructure and logistics requirements, so that I can understand the operational challenges of assistance.
42. As a visitor, I want to see which needs have active organizational responses, so that I can understand existing coverage.
43. As a visitor, I want to see needs with insufficient reported response, so that I can identify potential gaps.
44. As a visitor, I want to understand how reported needs compare with response capacity, so that I can distinguish severe crises from under-addressed needs.
45. As a visitor, I want to see where funding or other resources remain insufficient when reliable figures exist, so that I can understand unmet requirements.
46. As a visitor, I want to understand the evidence behind an identified gap, so that I can evaluate why additional attention may be valuable.
47. As a visitor, I want to see the date and confidence of gap assessments, so that I understand their limitations.
48. As a visitor, I want to discover lesser-publicized crises, so that media attention does not determine which emergencies receive visibility.

## 3.4 Organization discovery and trust

49. As a visitor, I want to discover organizations responding to a particular crisis, so that I can find relevant assistance providers.
50. As a visitor, I want to search organizations by name, so that I can find a specific organization.
51. As a visitor, I want to filter organizations by humanitarian focus, so that I can find specialists in particular needs.
52. As a visitor, I want to filter organizations by geographic operations, so that I can find organizations active in a relevant location.
53. As a visitor, I want to distinguish international organizations from local organizations, so that I can understand their different roles.
54. As a visitor, I want to see an organization's registration and identity information, so that I can assess its legitimacy.
55. As a visitor, I want to see its operational experience, so that I can understand whether it is relevant to a particular crisis.
56. As a visitor, I want to see financial disclosures and accountability documents where available, so that I can evaluate transparency.
57. As a visitor, I want to see an organization's programmes and reported outcomes, so that I can understand its work.
58. As a visitor, I want to see an explicit trust classification, so that I can distinguish verification levels.
59. As a visitor, I want to understand why an organization received its trust classification, so that the classification is meaningful.
60. As a visitor, I want to see when an organization was last reviewed, so that I can evaluate the currency of its verification.
61. As a visitor, I want to distinguish organizational legitimacy from relevance to a particular crisis, so that I do not mistake a legitimate organization for the best organization for every situation.
62. As a visitor, I want to access an organization's official website, so that I can independently verify its information.
63. As a visitor, I want to access an organization's official donation page, so that I can contribute directly.
64. As a visitor, I want to report inaccurate organization information, so that the platform can improve its records.

## 3.5 Donations

65. As a donor, I want to discover legitimate donation opportunities connected to a crisis, so that I can support relevant humanitarian work.
66. As a donor, I want to understand what an appeal is intended to fund, so that I can make an informed contribution.
67. As a donor, I want to see which organization operates the appeal, so that I know who receives my donation.
68. As a donor, I want to see whether an appeal is an emergency response, ongoing programme or recovery initiative, so that I understand its purpose.
69. As a donor, I want to see the official donation destination, so that I can donate directly.
70. As a donor, I want to be warned when a donation destination cannot be verified, so that I do not accidentally support an impersonator.
71. As a donor, I want to see the date on which the donation destination was last checked, so that I can assess its reliability.
72. As a donor, I want to understand the difference between funds requested, funds pledged, funds received and assistance delivered, so that I do not confuse financial activity with humanitarian outcomes.
73. As a donor, I want to see reported programme progress, so that I can understand what my contribution may support.
74. As a donor, I want to access the organization's own reporting, so that I can evaluate the outcome independently.
75. As a donor, I want to be able to donate without registering with SAVE THE WORLD, so that the contribution process remains simple.
76. As a donor, I want to understand clearly that SAVE THE WORLD does not collect or process my donation, so that the financial relationship is transparent.

## 3.6 Volunteering and professional contribution

77. As a potential volunteer, I want to discover legitimate volunteering opportunities, so that I can contribute my time safely.
78. As a potential volunteer, I want to filter opportunities by remote or in-person participation, so that I can find opportunities compatible with my circumstances.
79. As a potential volunteer, I want to filter by location, so that I can find suitable local opportunities.
80. As a potential volunteer, I want to filter by skills, so that I can find opportunities matching my capabilities.
81. As a potential volunteer, I want to see the organization offering the opportunity, so that I can assess its legitimacy.
82. As a potential volunteer, I want to see eligibility and qualification requirements, so that I can determine whether I am suitable.
83. As a potential volunteer, I want to see time commitments and expected responsibilities, so that I understand what participation involves.
84. As a potential volunteer, I want to see safety and training requirements, so that I do not undertake unsuitable work.
85. As a potential volunteer, I want to apply through the responsible organization, so that screening and supervision remain with the appropriate organization.
86. As a professional, I want to discover opportunities matching my expertise, so that I can contribute useful professional services.
87. As a professional, I want to discover opportunities in software engineering, design, cybersecurity, data, healthcare, translation, logistics, finance, legal work and other relevant disciplines, so that my professional capabilities can be used effectively.
88. As a professional, I want to see clearly defined organizational requests, so that I understand what work is required.
89. As a professional, I want to understand whether an assignment is remote or location-dependent, so that I can assess feasibility.
90. As a professional, I want to contribute as an individual or part of a team, so that collective professional contributions are possible.
91. As a professional, I want to apply through the responsible organization, so that the platform does not become an unvetted services marketplace.
92. As an organization, I want to publish legitimate volunteer and professional opportunities, so that suitable people can discover them.

## 3.7 Supplies, resources and collective action

93. As a potential contributor, I want to discover legitimate requests for supplies and resources, so that I can provide something useful.
94. As a potential contributor, I want to understand which items are actually requested, so that I do not send unwanted or unusable donations.
95. As a potential contributor, I want to see which organization is coordinating the resource request, so that delivery and distribution are handled responsibly.
96. As a company, I want to discover opportunities to contribute professional capabilities, so that my employees can support humanitarian organizations.
97. As a university, I want to organize group contributions, so that students and staff can participate in meaningful initiatives.
98. As a community organizer, I want to share verified humanitarian opportunities, so that more people can participate.
99. As a fundraiser, I want to access verified organizational donation destinations, so that fundraising directs people to legitimate recipients.
100.  As a contributor, I want to understand what type of contribution is currently useful, so that I can avoid creating additional burdens for responders.

## 3.8 Humanity in Action and impact

101. As a visitor, I want to see positive humanitarian response stories, so that I can understand that meaningful progress is possible.
102. As a visitor, I want to discover completed humanitarian projects, so that I can see tangible outcomes.
103. As a visitor, I want to see verified volunteer participation, so that I can understand collective effort.
104. As a visitor, I want to see reported professional contributions, so that I can understand the role of skilled volunteers.
105. As a visitor, I want to see organizational progress reports, so that I can understand what has been accomplished.
106. As a visitor, I want to distinguish verified outcomes from self-reported activity, so that impact is not overstated.
107. As a visitor, I want to see the geographic distribution of humanitarian participation, so that I can understand global engagement.
108. As a contributor, I want to understand how my participation is recorded when an organization confirms it, so that my contribution is recognized accurately.
109. As a visitor, I want to discover stories of recovery and resilience, so that affected communities are not represented only through their suffering.
110. As a visitor, I want to see what challenges remain after reported progress, so that success stories do not imply that a crisis has ended.

## 3.9 Editorial and content integrity

111. As a visitor, I want humanitarian stories to represent affected people respectfully, so that the platform preserves human dignity.
112. As a visitor, I want lesser-publicized crises to receive editorial attention, so that visibility is not determined exclusively by media coverage.
113. As a visitor, I want important claims to link to their sources, so that I can verify information.
114. As a visitor, I want content to show publication and update dates, so that I can distinguish current information from historical reporting.
115. As a visitor, I want corrections to be reflected transparently, so that errors are not silently concealed.
116. As a visitor, I want to distinguish official reports, independent reporting and platform editorial analysis, so that I can understand the nature of each statement.
117. As a visitor, I want to see when information is incomplete or uncertain, so that missing evidence is not mistaken for evidence that a need does not exist.

## 3.10 Organization participation and administration

118. As an organization representative, I want to submit my organization's information, so that it can be considered for inclusion.
119. As an organization representative, I want to provide registration and accountability documents, so that the platform can assess our legitimacy.
120. As an organization representative, I want to submit programmes and crisis-response information, so that relevant work becomes discoverable.
121. As an organization representative, I want to publish donation appeals and official donation destinations, so that potential donors can reach us.
122. As an organization representative, I want to publish volunteer opportunities, so that qualified people can find us.
123. As an organization representative, I want to publish professional resource requests, so that relevant specialists can offer help.
124. As an organization representative, I want to submit progress reports, so that our work can be represented accurately.
125. As an organization representative, I want to request corrections to public information, so that our profile remains accurate.
126. As an administrator, I want to review organization submissions, so that only appropriately assessed organizations receive trusted classifications.
127. As an administrator, I want to review donation destinations, so that fraudulent or misleading links are not promoted.
128. As an administrator, I want to review volunteer opportunities, so that unsafe or illegitimate requests are not published.
129. As an administrator, I want to maintain crisis records and their sources, so that public information remains reliable.
130. As an administrator, I want to review reports and corrections, so that the platform can respond to inaccurate information.
131. As an administrator, I want to track verification decisions and their evidence, so that trust classifications remain auditable.
132. As an administrator, I want to suspend or withdraw an organization's trusted status, so that outdated or invalid assessments do not remain visible.

---

# 4. Implementation Decisions

## 4.1 Technology stack

The application will use a client-first React architecture.

| Concern                      | Decision                                                |
| ---------------------------- | ------------------------------------------------------- |
| Framework                    | React                                                   |
| Language                     | TypeScript                                              |
| Build system                 | Vite                                                    |
| Rendering                    | Client-side application with route-level code splitting |
| 3D engine                    | Three.js                                                |
| React 3D integration         | React Three Fiber                                       |
| 3D helpers                   | Drei where appropriate                                  |
| Geographic maps              | MapLibre GL JS                                          |
| Advanced geospatial overlays | deck.gl when required                                   |
| Animation                    | Motion                                                  |
| Styling                      | Tailwind CSS                                            |
| UI primitives                | shadcn/ui and Radix UI                                  |
| Data fetching                | TanStack Query                                          |
| Client state                 | Zustand                                                 |
| Charts                       | Apache ECharts                                          |
| Form validation              | React Hook Form and Zod                                 |
| Routing                      | React Router                                            |
| Testing                      | Vitest, React Testing Library and Playwright            |
| Package management           | pnpm                                                    |
| Deployment                   | Cloudflare Pages                                        |
| Server-side capabilities     | Cloudflare Workers                                      |
| Relational database          | Cloudflare D1                                           |
| Object storage               | Cloudflare R2                                           |
| Background processing        | Cloudflare Queues                                       |

Use stable, mutually compatible package versions. Pin dependencies and commit the lockfile. Do not introduce beta packages into the production foundation without an explicit decision.

## 4.2 Application architecture

Separate the application into five conceptual layers.

**Presentation layer**

Responsible for visual components, layouts, navigation, typography, interaction and responsive behavior.

**Experience layer**

Responsible for the globe, maps, filters, visualizations, transitions and interactive storytelling.

**Domain layer**

Responsible for humanitarian concepts and business rules:

- Crises.
- Needs.
- Organizations.
- Trust assessments.
- Appeals.
- Opportunities.
- Contributions.
- Impact records.
- Sources and evidence.

**Data layer**

Responsible for fetching, caching, validating and transforming external and internal data.

**Service layer**

Responsible for administrative operations, ingestion, verification, scheduled updates and protected data access.

The presentation and domain layers must not be tightly coupled to individual external data providers.

## 4.3 Rendering strategy

Use two distinct geographic experiences.

**Cinematic globe**

React Three Fiber and Three.js.

Responsibilities:

- Main visual identity.
- Rotatable Earth.
- Atmospheric effects.
- Geographic highlights.
- Crisis markers and connections.
- Selected-location highlighting.
- Animated transitions into exploration.
- Responsive rendering and performance fallbacks.

The globe is an exploration and storytelling interface, not the sole source of geographic truth.

**Operational map**

MapLibre GL JS.

Responsibilities:

- Accurate geographic navigation.
- Crisis locations and geographic boundaries.
- Zoom and pan.
- Interactive markers.
- Geographic layers.
- Map filtering.
- Organization and opportunity locations.
- Data-driven overlays.

MapLibre should own operational geographic interactions. Do not recreate a full geographic mapping system in Three.js.

**Shared geographic state**

Both experiences should use a common selected crisis, selected region and filter model. Switching between the globe and map must preserve the user's context where possible.

## 4.4 Main application modules

Build the following modules as independent functional areas.

### A. Global shell and navigation

Provides:

- Global navigation.
- Responsive layouts.
- Main application routing.
- Search entry point.
- Global filter state where appropriate.
- Footer and institutional information.
- Accessibility controls.
- Loading, error and empty states.

### B. World Monitor

Provides:

- Cinematic globe.
- Operational map.
- Crisis markers.
- Geographic layers.
- Geographic search.
- Region selection.
- Crisis filters.
- Crisis directory.
- Selected crisis preview.

### C. Crisis Intelligence

Provides:

- Crisis profiles.
- Situation summaries.
- Affected areas.
- Humanitarian needs.
- Key statistics.
- Timeline and developments.
- Source attribution.
- Information freshness.
- Uncertainty indicators.
- Crisis lifecycle status.

### D. Opportunity Gap

Provides:

- Reported needs.
- Response capacity.
- Known funding gaps.
- Reported coverage.
- Data confidence.
- Under-addressed crisis discovery.
- Evidence-based explanations.

Do not implement a misleading universal crisis score.

Present the dimensions independently wherever possible. Any future composite indicator requires a separately documented methodology, evidence requirements and validation.

### E. Organization Directory

Provides:

- Organization search.
- Organization profiles.
- Geographic operations.
- Focus areas.
- Verification status.
- Accountability information.
- Official websites.
- Programmes.
- Related crises.
- Official donation destinations.

### F. Donation Discovery

Provides:

- Crisis-related donation appeals.
- Organization-linked appeals.
- Purpose and destination.
- Official donation URLs.
- Link verification.
- Last checked dates.
- Reporting and transparency information.

The application must redirect donors to official organization donation destinations.

### G. Contribution Exchange

Provides:

- Remote opportunities.
- In-person opportunities.
- Professional skill requests.
- Supplies and resource requests.
- Eligibility requirements.
- Time commitments.
- Safety information.
- Organization application links.
- Group contribution opportunities.

This is a curated opportunity discovery platform, not an open marketplace.

### H. Humanity in Action

Provides:

- Humanitarian response stories.
- Verified completed projects.
- Confirmed volunteer activity.
- Professional contribution records.
- Organization-reported progress.
- Recovery initiatives.
- Collective participation statistics.

### I. Source and Evidence Registry

Provides:

- Source identity.
- Source category.
- Source URL.
- Publication date.
- Retrieval date.
- Applicable geographic area.
- Data attribution.
- Confidence and verification status.
- Source history.
- Correction history.

### J. Administration and Editorial

Provides protected workflows for:

- Crisis management.
- Organization review.
- Trust assessment.
- Opportunity review.
- Donation-link review.
- Editorial publishing.
- Source management.
- Corrections.
- Audit history.

### K. User participation

The first public release should not require registration for discovery, browsing, donations or external applications.

An optional account system may be added when saved crises, personal contribution history and organization participation become functional requirements. Do not build a superficial account system just to make the application appear complete.

---

## 4.5 Application routes and information architecture

Use clear, shareable URLs.

Suggested route structure:

| Route                  | Purpose                               |
| ---------------------- | ------------------------------------- |
| `/`                    | Main global command center            |
| `/explore`             | Operational crisis explorer           |
| `/crises`              | Crisis directory                      |
| `/crises/:slug`        | Crisis profile                        |
| `/organizations`       | Organization directory                |
| `/organizations/:slug` | Organization profile                  |
| `/needs`               | Humanitarian needs discovery          |
| `/opportunities`       | Contribution opportunity discovery    |
| `/opportunities/:slug` | Opportunity details                   |
| `/donate`              | Donation discovery                    |
| `/impact`              | Humanity in Action                    |
| `/stories`             | Editorial and response stories        |
| `/stories/:slug`       | Individual story                      |
| `/about`               | Mission, methodology and principles   |
| `/methodology`         | Editorial, trust and data methodology |
| `/sources`             | Source transparency                   |
| `/submit-organization` | Organization submission               |
| `/submit-opportunity`  | Opportunity submission                |
| `/admin`               | Protected administration              |

Use stable slugs and shareable deep links.

An individual crisis, organization or opportunity must be accessible without first navigating through the globe.

## 4.6 Data architecture

Use a normalized relational data model in D1.

The primary domain entities are:

### Crisis

Fields:

- ID.
- Slug.
- Name.
- Crisis type.
- Description.
- Status.
- Country and region references.
- Geographic coordinates or geographic area reference.
- Start date, when known.
- Last significant development.
- Featured status.
- Editorial priority.
- Created and updated timestamps.

### Crisis update

Fields:

- ID.
- Crisis ID.
- Headline.
- Description.
- Development date.
- Publication date.
- Source references.
- Editorial status.
- Verification status.

### Need

Fields:

- ID.
- Crisis ID.
- Need category.
- Description.
- Geographic scope.
- Urgency classification.
- Reported quantity, when available.
- Measurement unit.
- Reported unmet requirement, when available.
- Source references.
- Confidence.
- Last updated date.

Need categories include:

- Food and nutrition.
- Water and sanitation.
- Shelter and housing.
- Healthcare.
- Public health.
- Protection.
- Education.
- Logistics.
- Infrastructure.
- Displacement support.
- Recovery and reconstruction.
- Other documented humanitarian needs.

### Organization

Fields:

- ID.
- Name.
- Slug.
- Description.
- Organization type.
- Registration jurisdiction.
- Official website.
- Geographic operations.
- Focus areas.
- Contact details where publicly appropriate.
- Publication status.
- Created and updated timestamps.

### Trust assessment

Fields:

- ID.
- Organization ID.
- Trust classification.
- Assessment date.
- Review expiry or next-review date.
- Evidence references.
- Reviewer.
- Assessment explanation.
- Decision history.

Trust classifications:

- VERIFIED.
- REVIEWED.
- UNVERIFIED.

Definitions:

**VERIFIED**

Established identity and credible independent evidence of registration, accountability and relevant operational activity.

**REVIEWED**

Credible identity, documentation and evidence of operations, but potentially less extensive independent verification or financial reporting.

**UNVERIFIED**

Insufficient evidence to establish an acceptable trust level.

UNVERIFIED organizations must not receive trusted donation recommendations.

Trust classification is not an endorsement of every programme or a guarantee of outcomes.

### Organization-crisis relationship

Fields:

- Organization ID.
- Crisis ID.
- Role.
- Geographic area.
- Focus areas.
- Evidence references.
- Active status.
- Last confirmed date.

A verified organization should not automatically be described as active in a crisis without supporting evidence.

### Donation appeal

Fields:

- ID.
- Organization ID.
- Optional crisis ID.
- Title.
- Description.
- Appeal purpose.
- Official donation URL.
- Destination verification status.
- Last checked date.
- Appeal status.
- Reporting references.

### Opportunity

Fields:

- ID.
- Organization ID.
- Optional crisis ID.
- Title.
- Description.
- Opportunity type.
- Skills.
- Geographic location.
- Remote or in-person classification.
- Eligibility.
- Required qualifications.
- Time commitment.
- Safety and training requirements.
- Application URL.
- Verification status.
- Closing date, if applicable.
- Last checked date.

Opportunity types include:

- Remote volunteering.
- Local volunteering.
- In-person volunteering.
- Professional expertise.
- Supplies and resources.
- Logistics.
- Fundraising.
- Organizational support.

### Source

Fields:

- ID.
- Name.
- Source type.
- Publisher.
- URL.
- Description.
- Reliability classification.
- Official source indicator.

### Evidence record

Fields:

- ID.
- Source ID.
- Related entity type.
- Related entity ID.
- Claim or data description.
- Source publication date.
- Retrieved date.
- Applicable geographic scope.
- Verification status.
- Confidence.
- Original reference or document URL.

### Impact record

Fields:

- ID.
- Organization ID.
- Optional crisis ID.
- Related programme or project.
- Impact category.
- Reported result.
- Quantity and unit, when applicable.
- Reporting period.
- Verification status.
- Evidence references.
- Publication date.

Never treat an organization-reported result as independently verified unless the evidence supports that classification.

### Story

Fields:

- ID.
- Slug.
- Title.
- Summary.
- Body.
- Story category.
- Related crisis.
- Related organizations.
- Media references.
- Sources.
- Publication status.
- Publication date.
- Last reviewed date.

### Submission and audit records

Provide records for:

- Organization submissions.
- Opportunity submissions.
- Correction requests.
- Moderation decisions.
- Verification changes.
- Administrative actions.

Administrative changes must have an audit trail.

---

## 4.7 Data ingestion and source strategy

The product must use attributable, structured humanitarian information.

Initial source candidates:

- UN OCHA.
- ReliefWeb.
- IFRC GO.
- Humanitarian Data Exchange.
- Relevant UN agencies.
- Official government and humanitarian authority publications.
- Established international humanitarian organizations.
- Credible local humanitarian organizations.

Sources are not interchangeable. Each source has different coverage, update frequency, geographic accuracy and authority.

The platform must preserve the identity of the original source rather than presenting aggregated information as independently generated facts.

### Data ingestion principles

1. Prefer official APIs and structured data.
2. Use documented source terms and permitted usage.
3. Preserve original publication dates.
4. Record retrieval dates.
5. Validate incoming data.
6. Normalize data into the internal domain model.
7. Maintain source attribution.
8. Flag stale or incomplete information.
9. Avoid silently overwriting editorial corrections.
10. Do not describe old information as live.
11. Do not infer the absence of a humanitarian need from missing data.
12. Do not use generative AI as an authoritative source of crisis facts.

External source ingestion and public presentation must remain separate. Raw imported records should not automatically become published crisis information.

### Data freshness

Every time-sensitive crisis record should expose:

- Source publication date.
- Last retrieved date.
- Last reviewed date.
- Freshness status.

The interface must distinguish current information from older information.

An outdated record should be flagged rather than silently displayed as current.

### Initial source coverage

Start with a curated selection of major humanitarian emergencies supported by credible source information.

Do not claim comprehensive global coverage until the data and verification process supports that claim.

Expand coverage as reliable sourcing and editorial capacity grow.

---

## 4.8 Opportunity Gap methodology

The Opportunity Gap is a signature product feature.

Its purpose is to reveal where humanitarian needs may be insufficiently addressed.

It should consider:

- Severity of the reported situation.
- Scale of affected populations.
- Deterioration or escalation.
- Reported unmet needs.
- Existing organizational response.
- Response capacity.
- Available resources and funding information.
- Geographic accessibility.
- Data completeness and confidence.

Do not reduce these dimensions to an unexplained numerical ranking.

The interface should show:

1. What the need is.
2. How severe it is according to the available evidence.
3. What response is documented.
4. What remains unmet.
5. What information is missing.
6. Why the platform identifies it as a potential gap.
7. When the assessment was last updated.

Where evidence is insufficient, show that the gap cannot be confidently assessed.

A crisis with lower media visibility but substantial documented unmet needs must remain discoverable.

Do not confuse low reporting volume with low humanitarian need.

---

## 4.9 Organization trust and recommendation methodology

Trust and relevance must be separate concepts.

**Trust answers:** Is this organization sufficiently legitimate and accountable to be presented as a credible organization?

**Relevance answers:** Is this organization appropriately positioned to address this particular crisis or need?

Recommendation eligibility should consider:

- Trust classification.
- Documented geographic presence.
- Relevant humanitarian expertise.
- Active programme or response evidence.
- Current official appeal.
- Available accountability information.
- Source freshness.

No organization may purchase a higher trust classification or paid recommendation position.

Local organizations must be eligible for the same discovery and recommendation processes as international organizations.

The platform should explain why an organization appears in a recommendation.

---

## 4.10 Donation behavior

Donation handling is strictly external.

SAVE THE WORLD must:

- Link directly to official organizational donation destinations.
- Display the intended recipient.
- Display the purpose of the appeal.
- Verify donation URLs before publication.
- Record when a destination was last checked.
- Clearly disclose that donations are processed by the external organization or its payment provider.
- Never collect donations on behalf of organizations in the initial product.
- Never store payment information.
- Never imply that clicking a link means a donation occurred.
- Never claim that a donation produced a specific outcome without supporting evidence.

The platform does not take a donation commission.

If an official destination becomes unavailable or cannot be verified, the appeal must be withdrawn or flagged.

---

## 4.11 Volunteer and professional contribution behavior

The platform is a discovery and referral layer.

Applications are handled by the responsible organization.

Every published opportunity should include:

- Responsible organization.
- Clear work description.
- Location or remote classification.
- Skills and eligibility.
- Time commitment.
- Required qualifications.
- Safety requirements.
- Training requirements where relevant.
- Application destination.
- Last verification date.

Physical volunteering in conflict zones or other dangerous environments must never be encouraged without appropriate organizational screening, training, supervision and safety arrangements.

The platform must not present untrained visitors as suitable humanitarian responders.

Supplies and resource requests must be specific and coordinated by an identifiable organization. Avoid encouraging unsolicited shipments.

---

## 4.12 Editorial philosophy

The editorial system must balance:

- Severity.
- Scale.
- Deterioration.
- Unmet needs.
- Response gaps.
- Under-reported emergencies.
- Information reliability.

Editorial visibility must not be determined solely by media coverage, public interest, donations or social engagement.

Stories must preserve human dignity.

Use documentary material responsibly, with proper image rights, consent and context.

Avoid:

- Sensationalist imagery.
- Dehumanizing language.
- Images that exploit suffering.
- Misleading before-and-after comparisons.
- Unverified casualty or displacement figures.
- Artificially generated crisis imagery presented as documentary evidence.

Each published story must have an identifiable editorial source and review status.

---

## 4.13 Humanity in Action and impact integrity

The platform should celebrate collective participation without turning humanitarian suffering into a competition.

Appropriate indicators include:

- Verified volunteer engagements.
- Confirmed professional contributions.
- Completed projects.
- Organizationally reported assistance.
- Independently verified outcomes.
- Geographic participation.
- Recovery milestones.

Always distinguish:

- Pledged donations.
- Confirmed donations, where confirmation is available.
- Reported organizational funding.
- Assistance delivered.
- Independently verified outcomes.

Do not create country rankings based on donations or suffering.

Do not equate clicks, shares, sign-ups or pledges with lives saved.

Any public impact figure must have a clear definition, reporting period and evidence status.

---

## 4.14 API and service boundaries

The browser must not connect directly to private database operations or expose administrative credentials.

Use Cloudflare Workers for protected operations.

Suggested API groups:

**Public read APIs**

- Crisis discovery.
- Crisis profiles.
- Geographic data.
- Needs.
- Organization discovery.
- Organization profiles.
- Donation appeals.
- Opportunities.
- Stories.
- Impact records.
- Methodology and sources.

**Submission APIs**

- Organization submission.
- Opportunity submission.
- Correction requests.
- Editorial feedback.

**Administrative APIs**

- Crisis publishing and editing.
- Organization review.
- Trust assessment.
- Donation-link verification.
- Opportunity moderation.
- Editorial publishing.
- Source management.
- Audit history.

All write operations must be validated server-side.

Public endpoints should return only published, approved information.

Administrative endpoints must require authentication and role-based authorization.

### API response conventions

Use consistent response envelopes and predictable error handling.

A successful response should contain the requested data and relevant metadata.

A failed response should contain:

- Stable error code.
- Human-readable message.
- Optional validation details.
- Request correlation identifier where appropriate.

Do not leak internal exceptions, secrets or personal information.

### API performance

- Paginate collection endpoints.
- Support filtering and sorting through explicit query parameters.
- Cache appropriate public GET responses.
- Avoid fetching entire crisis datasets for every map interaction.
- Use geographic bounding-box queries for operational map data when appropriate.
- Avoid N+1 data retrieval patterns.
- Keep map payloads smaller than detailed crisis-profile payloads.

---

## 4.15 Cloudflare deployment architecture

Use Cloudflare Pages for frontend hosting.

Use Cloudflare Workers for backend services where required.

Use D1 for relational application data.

Use R2 for media and document storage.

Use Queues for asynchronous data ingestion and background processing where required.

Do not introduce a separate server infrastructure without a clear product need.

The frontend should be independently deployable from backend services.

Environment-specific configuration must be separated for development, staging and production.

Secrets must be managed through Cloudflare environment bindings and must never be committed to source control.

The initial product should remain deployable as a static React application with API services added progressively.

---

## 4.16 Authentication and roles

Public discovery does not require authentication.

When administrative and organization participation features are implemented, use authenticated roles.

Initial role model:

- Public visitor.
- Organization representative.
- Editor.
- Verifier.
- Administrator.
- Super administrator.

Permissions must be enforced by the backend, not merely hidden in the frontend.

Organization representatives must not be able to approve their own trust assessments.

Verification decisions must be performed by authorized reviewers.

A future personal account may support saved crises, followed organizations and verified contribution history. These capabilities are not prerequisites for the initial public discovery experience.

---

## 4.17 Design and visual direction

The product must have a distinctive visual identity.

It should feel like a premium global humanitarian intelligence platform with a strong editorial dimension.

The visual language combines:

- Cinematic global visualization.
- Clear information architecture.
- Documentary storytelling.
- Precise data visualization.
- Accessible action-oriented interfaces.

The globe must be visually memorable but not dominate every screen.

The operational map must remain practical and legible.

Use animation to communicate geographic movement, transitions, changing information and interaction feedback.

Avoid decorative animation that interferes with reading, navigation or performance.

### Visual experience priorities

1. Strong and immediately recognizable global entry experience.
2. Excellent typography and information hierarchy.
3. High-quality map interactions.
4. Clear crisis and organization profiles.
5. Human-centered documentary storytelling.
6. Beautiful but comprehensible data visualization.
7. Consistent responsive behavior.
8. Accessible controls and readable contrast.

### Responsive behavior

Desktop:

- Full cinematic globe and expansive map.
- Multi-panel exploration.
- Detailed information side panels.
- Rich data visualization.

Tablet:

- Adapted globe and map layouts.
- Collapsible filters.
- Responsive information panels.

Mobile:

- Fast-loading entry experience.
- Touch-friendly geographic controls.
- Full-screen map exploration when appropriate.
- Bottom sheets or compact detail panels.
- Clear contribution actions.
- No essential information dependent on hover.

### Performance

- Lazy-load 3D and heavy visualization dependencies.
- Load only the assets required by the active route.
- Optimize globe textures and map assets.
- Use compressed, appropriately sized images.
- Avoid unnecessary animation loops.
- Respect reduced-motion preferences.
- Provide a non-WebGL fallback.
- Monitor Core Web Vitals.
- Avoid blocking the main interface while the globe initializes.

---

## 4.18 Security and privacy

The platform must follow privacy-by-design principles.

- Public visitors should not need accounts to explore.
- Collect the minimum personal information necessary for optional submissions.
- Never expose private organizational contact details without permission.
- Protect administrative operations.
- Validate uploaded files.
- Sanitize untrusted content.
- Protect against malicious URLs and impersonation.
- Rate-limit public submission endpoints.
- Keep secrets out of browser bundles.
- Record sensitive administrative decisions in an audit trail.
- Define retention policies for submissions and personal information.
- Do not sell user data.
- Do not build behavioral advertising into the product.

---

# 5. Release Scope and Priorities

The product vision is ambitious. Implementation must be phased so that the first release is credible and useful.

## Phase 1 — Public Humanitarian Command Center

This is the first public release.

Must include:

1. Distinctive global homepage.
2. Interactive globe.
3. Functional operational map.
4. Curated crisis directory.
5. Crisis detail pages.
6. Crisis categories and filters.
7. Humanitarian needs.
8. Source attribution and freshness information.
9. Organization directory.
10. Organization profiles.
11. Initial trust classifications.
12. Official donation destinations.
13. Opportunity discovery with curated external application links.
14. Humanity in Action editorial section.
15. Methodology and transparency pages.
16. Responsive layouts.
17. Accessible non-WebGL experience.
18. Basic protected editorial and data-management workflows.

Phase 1 must use real, attributable data for its published crisis coverage. Sample data may be used in development but must never be mistaken for live information in production.

## Phase 2 — Contribution Network

Add:

1. Organization self-submission.
2. Organization verification workflow.
3. Opportunity submissions.
4. Professional skills matching.
5. Remote and local volunteering discovery.
6. Supplies and resource requests.
7. Group contribution opportunities.
8. More complete editorial workflows.
9. Improved organization reporting.
10. More sophisticated Opportunity Gap analysis.

## Phase 3 — Humanity in Action

Add:

1. Verified contribution records.
2. Organization-confirmed participation.
3. Project completion records.
4. Structured impact reporting.
5. Verified outcome records.
6. Personal contribution history.
7. Organizational dashboards.
8. Collective participation visualizations.
9. Recovery and reconstruction tracking.

## Phase 4 — Global Humanitarian Ecosystem

Potential longer-term capabilities:

1. Institutional partnerships.
2. Professional volunteer networks.
3. Company and university participation programmes.
4. Expanded international and local organization coverage.
5. More comprehensive humanitarian data integration.
6. Advanced geographic and temporal analysis.
7. Additional languages.
8. Regional editorial partnerships.
9. Global participation campaigns.

Do not build Phase 4 functionality prematurely.

---

# 6. Testing Decisions

## 6.1 Testing philosophy

Tests must verify observable behavior rather than implementation details.

A good test should answer:

- Can the user perform the intended action?
- Does the application display the correct information?
- Does the system handle missing or invalid data safely?
- Are permissions enforced?
- Are trust and verification rules respected?
- Does the experience remain usable across devices and accessibility settings?
- Does the system communicate errors and uncertainty clearly?

Avoid tests that merely assert internal component state, implementation-specific CSS classes or private function calls.

Test the public contract and externally observable behavior.

## 6.2 Unit and domain tests

Use Vitest for domain logic.

Test:

- Crisis status classification.
- Need categorization.
- Trust classification eligibility.
- Organization recommendation eligibility.
- Opportunity filtering.
- Source freshness classification.
- Evidence confidence handling.
- Impact verification classification.
- Editorial publication eligibility.
- API validation.
- Geographic query parameter validation.

Test boundary cases and missing data explicitly.

## 6.3 Component and interaction tests

Use React Testing Library.

Test:

- Navigation.
- Search.
- Filters.
- Crisis cards.
- Organization cards.
- Trust indicators.
- Donation actions.
- Opportunity details.
- Empty states.
- Error states.
- Loading states.
- Source disclosures.
- Responsive interaction patterns.

Tests should interact with the UI as a visitor would.

## 6.4 Geographic experience tests

Test:

- Globe initialization.
- Graceful fallback when WebGL is unavailable.
- Crisis marker selection.
- Map navigation.
- Geographic filtering.
- Synchronization of selected crisis between globe and map.
- Selected crisis detail display.
- Geographic data loading failures.
- Mobile map interactions.
- Reduced-motion behavior.

Do not make tests dependent on exact frame rendering or fragile visual implementation details.

## 6.5 API and database tests

Test externally observable service behavior.

Test:

- Published versus unpublished data access.
- Pagination.
- Filtering.
- Invalid request handling.
- Unauthorized administrative requests.
- Role-based permissions.
- Organization submission.
- Trust assessment changes.
- Donation URL verification.
- Opportunity moderation.
- Audit record creation.
- Data ingestion validation.
- Duplicate record handling.
- Source attribution preservation.

Use isolated test data and a controlled test database.

## 6.6 End-to-end tests

Use Playwright.

Essential user journeys:

1. A visitor opens the homepage and explores the globe.
2. A visitor selects a crisis and opens its profile.
3. A visitor filters crises by need.
4. A visitor explores an under-addressed humanitarian need.
5. A visitor discovers a relevant organization.
6. A visitor reviews its trust information.
7. A visitor opens its official donation destination.
8. A visitor discovers a suitable volunteering opportunity.
9. A visitor reviews the organization's application destination.
10. A visitor explores a humanitarian response story.
11. A visitor reviews an impact record and its evidence.
12. An organization submits information for review.
13. An administrator reviews an organization submission.
14. An unauthorized user attempts to access an administrative action.
15. A visitor uses the site on a mobile viewport.

## 6.7 Accessibility testing

Check:

- Keyboard navigation.
- Visible focus.
- Semantic page structure.
- Accessible names.
- Screen-reader-compatible controls.
- Contrast.
- Reduced-motion preferences.
- Non-color indicators for important statuses.
- Map alternatives for users unable to interact with geographic visualization.
- Responsive text and control sizing.

Aim for WCAG 2.2 AA.

## 6.8 Performance testing

Monitor:

- Initial page load.
- JavaScript bundle size.
- Globe initialization.
- Map initialization.
- Route transitions.
- Image loading.
- API response time.
- Mobile performance.
- Core Web Vitals.

The public crisis information must remain usable even if the 3D globe fails or loads slowly.

## 6.9 Test prior art

If the codebase already contains comparable tests, reuse their established conventions and fixtures.

If no existing test suite exists, establish the Vitest, React Testing Library and Playwright foundation before implementing extensive functionality.

Do not assume prior art exists where it has not been inspected.

---

# 7. Out of Scope

The following are explicitly excluded from the initial implementation.

## Financial processing

- Accepting donations.
- Holding donations.
- Processing payments.
- Managing charity funds.
- Taking donation commissions.
- Issuing donation receipts.

Donations always go directly to official organizational destinations.

## Unrestricted volunteering marketplace

- Open, unmoderated volunteer listings.
- Unvetted travel into dangerous areas.
- Direct deployment of untrained volunteers.
- Unmoderated professional services transactions.
- Uncoordinated physical supply shipments.

## Artificial intelligence as an authority

- Generating unverified crisis facts.
- Automatically assigning trusted status to organizations.
- Publishing AI-generated humanitarian needs without review.
- Inventing impact statistics.
- Presenting AI-generated images as real documentary material.

AI may be considered for internal editorial assistance or data classification in the future, but it must never replace evidence and human verification.

## Harmful gamification

- Ranking crises by suffering.
- Public donation competitions.
- Country rankings based on humanitarian generosity.
- Points for clicks or shares presented as humanitarian impact.
- Leaderboards that exploit affected communities.

## Premature complexity

- Native mobile applications.
- Cryptocurrency donation systems.
- Blockchain-based humanitarian tracking.
- Complex social networks.
- User-generated public crisis reporting without moderation.
- Fully automated global crisis coverage.
- Large-scale personal contribution profiles before verified contribution reporting exists.
- Paid organization ranking or placement.

## Commercial conflicts

- Selling user data.
- Selling verification.
- Paid trust classifications.
- Paid priority recommendations.
- Commission-based donation routing.

---

# 8. Acceptance Criteria

The first release is considered complete only when all of the following conditions are satisfied.

## Product completeness

- A visitor can understand the product's purpose immediately.
- A visitor can explore humanitarian emergencies globally.
- The globe and operational map serve distinct, useful purposes.
- A visitor can find a crisis without using the globe.
- Every published crisis has a useful profile.
- Published crisis information has traceable sources and dates.
- A visitor can discover relevant humanitarian needs.
- A visitor can discover responding organizations.
- Organization trust status is visible and explained.
- Donation destinations are official and appropriately checked.
- Opportunities have clear eligibility and responsible organizations.
- Response stories and impact information distinguish reported from verified outcomes.
- The platform explains its methodology and limitations.

## Trust and integrity

- Unverified organizations are not recommended as trusted donation destinations.
- No organization can purchase a favorable trust classification.
- Trust and crisis relevance are represented separately.
- No unsupported claims of humanitarian impact are published.
- Missing data is not represented as an absence of need.
- Old data is not presented as live.
- Donation and volunteer links are reviewed before publication.
- Editorial corrections are traceable.

## Technical completeness

- Production build succeeds.
- TypeScript checks pass.
- Automated tests pass.
- Public routes work directly and on refresh.
- Administrative routes enforce authorization.
- No secrets are exposed to the browser.
- Database and API validation are enforced server-side.
- The application deploys successfully to Cloudflare Pages.
- The application remains usable without WebGL.
- Mobile and desktop layouts are functional.
- Critical accessibility requirements are met.

## Experience quality

- The globe creates a memorable first impression.
- The map is genuinely useful for exploration.
- Crisis details are readable and actionable.
- Important information is never hidden behind animation.
- Contribution opportunities are discoverable without unnecessary friction.
- The application does not feel like a generic dashboard template.
- The interface maintains a consistent visual identity across all routes.

---

# 9. Further Notes

## 9.1 The product's defining advantage

The platform's competitive advantage is not the number of crisis markers, the amount of data or the number of organizations listed.

It is the connection between:

**A documented humanitarian need → a relevant and trustworthy organization → a legitimate contribution opportunity → an evidenced result.**

Every major feature should strengthen this connection.

## 9.2 The two sides of humanitarian reality

The platform must always communicate two complementary perspectives.

**THE NEED**

- What is happening?
- Who is affected?
- What is required?
- What remains unresolved?
- Where are the gaps?

**THE RESPONSE**

- Who is helping?
- What is being done?
- What resources are required?
- How can people contribute?
- What progress has been achieved?

The product must not become visually dominated by disasters and suffering. It should also show resilience, solidarity, recovery and meaningful action.

## 9.3 The most important product experience

The most important interaction is not simply selecting a crisis on the map.

It is helping a visitor answer:

**"I want to help. What is the most meaningful thing I can do?"**

The platform should progressively make this answer easier to find.

A future guided contribution experience should help visitors discover relevant opportunities based on:

- Their location.
- Their available time.
- Their professional skills.
- Their preferred contribution type.
- Their ability to contribute financially.
- Their preferred geographic focus.

It should recommend legitimate opportunities rather than make unsupported claims about which contribution will save the most lives.

## 9.4 Organization ecosystem

SAVE THE WORLD should complement existing humanitarian organizations, not replace them.

International organizations contribute established programmes and operational experience.

Local organizations contribute contextual knowledge, local relationships and implementation capacity.

Professional networks contribute specialized skills.

The platform connects these participants and makes their work more discoverable.

## 9.5 Sustainability

Preferred long-term funding sources:

- Philanthropic grants.
- Institutional partnerships.
- Transparent corporate sponsorship.
- Carefully governed paid organization tools in the future.

The funding model must not compromise independent trust assessments or recommendations.

The platform's own operating costs must be transparently distinguished from donations made to humanitarian organizations.

## 9.6 Product success metrics

Measure product usefulness rather than superficial engagement.

Potential metrics:

**Discovery**

- Crisis profiles meaningfully explored.
- Searches resulting in useful discoveries.
- Source transparency engagement.
- Coverage of under-reported crises.

**Action**

- Visits to verified donation destinations.
- Visits to legitimate volunteer applications.
- Qualified professional opportunity referrals.
- Organization submissions accepted.
- Group contribution initiatives established.

**Trust**

- Percentage of published crisis records with current sources.
- Percentage of donation destinations reviewed.
- Verification review completion.
- Correction response time.
- Stale information detection and resolution.

**Impact**

- Organization-confirmed contributions.
- Verified project completion records.
- Reported and independently verified outcomes.
- Participation in recovery initiatives.

A referral click is a platform action, not proof of a donation or humanitarian result.

## 9.7 Implementation governance

This specification is the canonical reference for the product.

Coding agents and developers must:

1. Read and follow this document before implementing major functionality.
2. Preserve the defined product principles.
3. Avoid inventing new product behavior without documenting the decision.
4. Keep data and source provenance intact.
5. Never weaken trust or safety rules for convenience.
6. Implement in the defined release order.
7. Maintain automated tests as functionality is added.
8. Update this specification when an approved product or architectural decision changes.
9. Document material deviations and their rationale.
10. Avoid unnecessary dependencies and premature infrastructure.

If an implementation detail conflicts with the product principles, the product principles take precedence.

If a requirement is ambiguous, prefer the option that maximizes humanitarian integrity, information accuracy, accessibility and long-term maintainability.

---

# 10. Final Product Definition

SAVE THE WORLD is a global humanitarian intelligence and action platform that helps people understand where the world needs help, discover trustworthy organizations, contribute their money, time, skills and resources, and follow verified humanitarian progress.

Its defining experience is a cinematic global visualization connected to a practical humanitarian discovery system.

Its defining purpose is to transform awareness into meaningful action.

**DISCOVER. UNDERSTAND. MATCH. ACT. MEASURE.**

**SAVE THE WORLD**

_The world needs help. You can make a difference._
