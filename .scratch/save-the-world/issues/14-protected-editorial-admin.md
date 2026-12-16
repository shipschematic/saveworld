# 14: Protected editorial and administration workflows

**What to build:** Editors, verifiers, and administrators can sign in to protected administration where they review and publish crises and their sources, review organizations and record trust assessments with evidence, reviewer, explanation, and next-review date, verify donation destinations, moderate opportunities, maintain stories and impact records, and handle corrections — with every administrative action recorded in an audit trail. Authorization is enforced by the backend with role-based permissions for organization representative, editor, verifier, administrator, and super administrator; hiding controls in the frontend is not enforcement, and a frontend-only or stub administration that fakes enforcement does not satisfy this ticket. Organization representatives can never approve their own trust assessments, and public discovery never requires an account.

**Blocked by:** 13 — Backend migration and contract: seeded data moves to D1

**Status:** ready-for-agent

- [ ] An authorized editor or verifier can review queues for crises, organizations, donation appeals, opportunities, sources, corrections, and stories, and publish or unpublish records through backend-validated operations.
- [ ] Recording a trust assessment captures classification, evidence references, assessment explanation, reviewer, and review expiry, and creates an audit record of the decision and its history.
- [ ] Donation-link review can verify a destination with its last-checked date or withdraw or flag an unverifiable appeal, and unpublished changes never appear on public endpoints.
- [ ] Unauthorized and under-privileged requests, including an organization representative attempting self-approval of a trust assessment, are rejected by the backend, proven by API and end-to-end tests.
- [ ] Administrative routes enforce authentication and role-based authorization server-side, secrets stay out of the browser, and sensitive decisions are fully auditable.
- [ ] Public visitors still browse, filter, and follow external official destinations with no account and no exposure to administrative data.
