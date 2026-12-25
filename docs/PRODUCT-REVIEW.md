# Product review

**Date:** 2026-12-25 · **Perspective:** product management · **Based on:** the code, tests and running app (local, `feat/m25-ui-ux`), the MVP readiness assessment and roadmap, and `docs/MVP-STATUS.md`.

## Verdict

**A strong engineering foundation with a complete core loop, but not yet a product people can adopt.** The day-to-day workflow (plan, track, move, discuss) works well and is unusually well secured and tested. What is missing is mostly what turns software into a product: people cannot reach it or sign up, a few features users expect from day one are absent, and it does not yet say why anyone should choose it over Jira or Linear.

## Strengths

| Area | What exists | Why it matters |
|---|---|---|
| Core loop | Organizations, projects, five issue types with epic and sub-task hierarchy, configurable workflows, Kanban and Scrum boards, backlog, sprints, versions, comments, activity history, in-app notifications | A team can run real work on it today |
| Finding work | Full-text search, list filters kept in the URL (shareable), saved filters, bulk edits, project Summary page, org dashboard with real progress figures | People find and report on work without help |
| Security and multi-tenancy | Organization data isolated at the database level (row-level security) and covered by cross-tenant tests; CSRF protection, Argon2 passwords, rate limits, breached-password checks, audit log, sign-in activity | A credible selling point for business buyers |
| Reliability | Conflict detection when two people edit one issue, offline drafts, graceful session expiry, idempotent creates | Users do not lose work; rare at MVP stage |
| Quality | About 720 backend and 650 frontend tests, end-to-end journeys, visual QA across 3 themes and 3 screen sizes, full CI on every pull request | Changes ship with confidence |
| Performance | Reads at 10,000 issues per project: 146 ms p95 (after the M1 fix) | Holds up for larger teams |
| UX polish | Three themes, keyboard shortcuts, command palette, responsive layouts, accessibility checks; M2.5 brings one consistent enterprise look | Feels professional, works for keyboard and screen-reader users |

## Gaps, by impact on adoption

### 1. Launch blockers (nobody outside can use it yet)

| Gap | Detail | Roadmap |
|---|---|---|
| Not deployed | No public URL or demo | M3, M4 |
| No sign-up in production | Sign-up, invitations and password reset all need email; the free hosting plan does not run the email worker | M6 (free option: run the worker inside the API) |
| The name "Jira Project" | Jira is an Atlassian trademark; the product needs its own name before any public launch | New |
| No onboarding | No getting-started guide or sample project for a brand-new team | M9 |

### 2. Features users expect on day one

| Gap | Why it matters | Roadmap |
|---|---|---|
| Due dates | The most expected field in any task tracker; Kanban teams especially rely on them | M7 |
| Attachments | Screenshots on bugs are standard; needs a file-storage and security decision | New |
| @mentions and email notifications | Without them, people miss work unless the app is open | New |
| Issue links ("blocks", "relates to") | Teams track dependencies | New |
| Import (CSV, Jira export) | No team migrates by retyping its backlog; the biggest switching barrier | New |

### 3. Insight for team leads

- No agile reports: burndown, velocity, cumulative flow (backlog B2).
- No roadmap or timeline view of epics.
- No per-person workload view, and no export.

### 4. Ecosystem and scale (later)

- Integrations: no GitHub, GitLab or Slack, no webhooks, no API tokens (the API exists, but only for signed-in browser sessions).
- Enterprise: single sign-on, custom roles, custom fields, time tracking, billing.

### 5. Positioning

There is no stated reason to choose this product over Jira (feature depth) or Linear (speed and polish). The strongest angles are already in the code: **secure by default, simple, self-hostable.** Building on these is a better strategy than chasing Jira feature for feature.

## Recommended plan

| Phase | Work | Outcome |
|---|---|---|
| **Now: launch** | Finish M2.5; choose a new name; deploy with a demo login (M3, M4); getting-started page | People can see and try it |
| **Next: adoption** | Self-service sign-up via the free email worker (M6); due dates (M7); @mentions and email notifications; CSV import | Real teams can switch and stay |
| **Then: retention** | Issue links; attachments (after the storage decision); burndown and velocity reports | Team leads can plan and report |
| **Later: growth** | Webhooks and API tokens; GitHub and Slack integrations; roadmap view; single sign-on | Fits into teams' existing tools |

## Success metrics after launch

| Metric | Definition |
|---|---|
| Activation | Share of new organizations that create a project and 5 issues on day one |
| Engagement | Weekly active users; issues moved per week |
| Retention | Organizations still active after 4 weeks |
| Drop-off | Where new users stop: sign-up, empty board, or import |

## Decisions needed

1. A product name (before the public deployment).
2. Positioning: lead with "secure, simple, self-hostable", or another angle.
3. Whether attachments are in scope, and where files are stored (cost and security).
4. Which "Next" items join the first public release, and which follow it.

## Related documents

- `MVP_READINESS_ASSESSMENT.md` and `MVP_IMPLEMENTATION_ROADMAP.md` (repository root, not yet committed)
- `docs/MVP-STATUS.md`
- `qa/user-stories/` (expected behavior, with acceptance criteria)
