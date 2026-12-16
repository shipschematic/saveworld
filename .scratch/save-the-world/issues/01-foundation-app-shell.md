# 01: Foundation: deployed app shell and project foundations

**What to build:** A visitor can open the deployed SAVE THE WORLD application and use an accessible global shell (navigation, footer, search entry point, loading, error, and empty states) with stable shareable routes, without an account and without WebGL. This establishes the pinned React, TypeScript, and Vite foundation with Tailwind styling, routing, route-level code splitting, and stable mutually compatible dependencies committed in the lockfile; Vitest, React Testing Library, and Playwright foundations with typecheck, test, and build scripts; and a working Cloudflare Pages deployment. Once those scripts exist, the pre-commit hook and agent guide are updated to run typecheck and tests. No crisis features beyond the shell are included. Phases 2–4 described in the specification (contribution network, verified personal participation history, and global ecosystem expansion) are intentionally not ticketed here and must not be built early.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A visitor can open the deployed app on Cloudflare Pages and navigate the global shell on desktop and mobile, with direct-route refresh working for every shell route.
- [ ] Public discovery requires no account, and the shell remains usable when WebGL is unavailable or JavaScript-heavy features fail to initialise.
- [ ] Loading, error, and empty states are visible, keyboard accessible, and have visible focus and accessible names.
- [ ] Pinned dependencies and lockfile are committed, with typecheck, test, and production build scripts passing.
- [ ] The pre-commit hook runs typechecking and tests in addition to formatting once those scripts exist, and the agent guide documents the new commands.
- [ ] No secrets are present in source control or the browser bundle, and a foundation smoke test proves the empty deployed app renders.
