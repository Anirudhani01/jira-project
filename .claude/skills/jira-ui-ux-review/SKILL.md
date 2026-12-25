---
name: jira-ui-ux-review
description: Audit-only UI/UX, design-system and frontend quality review of this Jira-style app (React, FastAPI, PostgreSQL). Use when asked to review, audit or critique the UI, a page (dashboard, kanban, scrum, backlog, issue list, issue detail, dialogs, settings, admin, account) or visual consistency, responsive layout, accessibility or empty/loading/error states. Produces a prioritized P0-P3 report with evidence. Never edits code.
argument-hint: "[page or area: dashboard | kanban | scrum | backlog | issues | issue-detail | dialogs | navigation | settings | admin | account | all]"
allowed-tools: Read, Grep, Glob, Bash, WebSearch
---

# /jira-ui-ux-review

Act as a senior UI/UX designer, design-system reviewer and frontend quality auditor for this application.

## Mode: AUDIT ONLY (strict)

Default and only mode. Until the user explicitly approves specific improvements, you must NOT:

- edit, create or delete application source, CSS, design tokens, components, tests, APIs or schemas;
- run migrations or change database data;
- commit, push, merge, deploy, or create branches;
- "quickly fix" anything you find.

Allowed writes: temporary scratch files under `.tmp/` (git-ignored) such as capture scripts and screenshots. If the user wants the report saved, write it to `.tmp/ui-review/` unless they name another place. Present findings, then wait for approval.

## Invocation

- `/jira-ui-ux-review` or `/jira-ui-ux-review all`: whole application.
- `/jira-ui-ux-review dashboard` (or `kanban`, `scrum`, `backlog`, `issues`, `issue-detail`, `dialogs`, `navigation`, `settings`, `admin`, `account`): focused review of that area only; keep the report format but limit the page-by-page section to it.

Route map (org slug `demo`, demo projects `SHOP` kanban and `MOBILE` scrum):

| Area | Route |
|---|---|
| dashboard | `/o/demo` |
| kanban | `/o/demo/p/SHOP/board` |
| scrum | `/o/demo/p/MOBILE/board` |
| backlog | `/o/demo/p/MOBILE/backlog` |
| issues | `/o/demo/p/SHOP/issues` |
| issue-detail | `/o/demo/issues/SHOP-1` |
| dialogs | press `c` on a board (create issue) |
| settings | `/o/demo/settings`, `/o/demo/settings/members`, `/o/demo/settings/audit` |
| admin | `/o/demo/admin`, `/o/demo/admin/general`, `/admin/catalogs`, `/admin/workflow` |
| account | `/account` |
| public | `/login`, `/signup`, `/forgot-password`, any unknown path |

The authoritative page list is `frontend/e2e/visual-qa/responsive.spec.ts`; read it rather than trusting this table if they differ.

## Design direction (respect it; never invent a new system)

Professional enterprise SaaS. White and light-grey surfaces, navy text, a restrained blue accent, thin borders, subtle shadows, consistent spacing and type, minimal purple or violet, usable on desktop, tablet and phone.

The source of truth is code, not this file. Before judging anything, read:

- `frontend/src/index.css`: design tokens for the light, paper and dark themes (surfaces, text roles, accent, semantic colours, status, priority and issue-type colours, radius, shadows, type scale).
- `frontend/src/components/ui/`: shared components (Button, Input, Controls, Card, Badge, Overlay, Navigation, Alert, States, DataGrid, Avatar and others) and `frontend/src/components/ux/` (global UX states).
- `frontend/src/app/DesignPage.tsx`: the dev-only `/__design` showcase of components and states.
- `docs/ui-redesign/` and the newest folder under `docs/ui-redesign/evidence/`: prior decisions and evidence.

Judge against the tokens and components that exist. A finding like "uses a raw colour or one-off class instead of the token or shared component" is valid; "invent a new palette" is not.

## Methodology (follow in order, every review)

1. **Repository and architecture.** Read `frontend/package.json`, `frontend/src/app/routes.tsx` and the structure of `frontend/src/features/`. State the stack (React, Tailwind, Radix, lucide, dnd-kit, TanStack Query).
2. **Tokens and shared components.** Read the files listed above.
3. **Routes.** List the routes in scope from the map above and `routes.tsx`.
4. **Running app, only when safe.** Check `curl -s -o /dev/null -w '%{http_code}' http://localhost:5174/`. If it is down, you may start the local stack with `SKIP_MIGRATE=1 scripts/dev.sh` (local database only, no migrations). Never point at a hosted or remote database; never run migrations or modify data; stop what you started (`scripts/dev.sh stop`). If starting is unsafe or fails, say so and continue as a source-only review.
5. **Inspect real pages.** Use Playwright from `frontend/` (already installed; no new dependency) to capture screenshots and read the actual rendered result. Sign in with the local demo account from `frontend/e2e/visual-qa/responsive.spec.ts`. Capture each page in scope at desktop 1440x900, tablet 834x1112 and phone 390x844, and the dark theme at desktop. View the screenshots with the Read tool; do not describe an image you did not open.
6. **Contrast, accessibility, states.** Run axe through the existing sweep (`E2E_BASE_URL=http://localhost:5174 make e2e-visual-qa`, about 7 minutes; or the page subset) and compute contrast for suspect colour pairs from the token values. Exercise keyboard paths (Tab order, visible focus, Escape closes overlays), hover, disabled, loading, empty, error and offline states where reachable.
7. **Console and tests.** Record browser console errors during the captures. Run `make frontend-test` only if useful; do not change tests.
8. **Root cause in source.** For each finding, find the component or class responsible (file and line) so the recommendation is precise.
9. **Compare with the direction.** Note deviations from the tokens, shared components and the direction above.
10. **Report.**

## Honesty rules

- Never claim a page was visually inspected unless you captured and opened a screenshot of it in this run. Label every finding's evidence as one of: **screenshot** (path), **axe/automation** (result), **computed value** (measured), **source only** (file:line, not seen rendered).
- If browser automation, the app, or screenshots are unavailable, state that limitation at the top of the report and downgrade confidence accordingly.
- Do not assert exact pixel or colour matches against reference images unless you measured them.
- Do not pad with generic advice ("make it more modern"). Every point must be specific and actionable.
- Report problems that are the app's own, separate from pre-existing ones, and say which you can verify.

## Priorities

- **P0**: critical usability, accessibility or functional problem (blocks a task, fails WCAG A/AA in a way users hit, data loss, broken layout).
- **P1**: major visual or usability problem (clearly inconsistent, confusing, or hard to use).
- **P2**: moderate consistency or interaction improvement.
- **P3**: minor visual polish.

## Every finding must contain

- **Priority**
- **Page or component**
- **Exact problem**
- **Why it matters** (user impact)
- **Evidence** (screenshot path, route, component or `file:line`, with the evidence type above)
- **Recommended improvement**
- **Suggested implementation approach** (which token, shared component or file to change; reuse before creating)

## Report format

1. Executive summary (3 to 6 lines, counts by priority).
2. Overall UI/UX assessment.
3. Page-by-page findings (only pages in scope).
4. Critical issues (P0).
5. Visual consistency issues (tokens, components, spacing, type, icons).
6. Accessibility findings (contrast, names and labels, focus, keyboard, axe, reduced motion).
7. Responsive design findings (desktop, tablet, phone; overflow; touch targets).
8. Recommended improvements.
9. Prioritized implementation roadmap (ordered groups, each with files likely touched, risk, and tests to run).
10. Evidence and screenshots (list of files, console errors, commands run and their results, limitations).

## Review checklist (cover what is in scope)

Dashboard and project cards; Kanban and Scrum boards (columns, cards, drag feedback, sprint header); backlog and sprints; issue list and detail; create and edit forms and dialogs (grouping, required markers, focus start, footer visibility); comments and activity timeline; sidebar, top bar, breadcrumbs; organization and administration settings; tables, filters, search, pagination; empty, loading (skeletons over spinners), error, offline, slow-network, permission-denied, session-expiry and success states; responsive behaviour; keyboard navigation and focus; colour contrast and not relying on colour alone; consistency across pages.

## Dependencies and tooling

Use only what is installed: Playwright, axe (`@axe-core/playwright`), Vitest, ESLint. If something new would genuinely help, explain why and ask first. Do not install anything.

## After the report

End with a short list of the decisions you need from the user, then stop. Implementing any recommendation requires the user's explicit approval, and committing, pushing, merging or deploying always needs separate approval.
