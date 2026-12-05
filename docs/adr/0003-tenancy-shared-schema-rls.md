# ADR 0003 — Shared-schema tenancy with PostgreSQL RLS

- Status: Accepted (decision A3)
- **Verification: NOT verified.** M0 contains no tenant tables. Cross-tenant isolation is
  unverified until the M3 cross-tenant suite (plan R3.5) is implemented and passes in CI.
  Verified in M0: runtime-role safety and tenant-context helper behavior only.
- M1 status: `users` has forced RLS (visible only as the bound user or the bound auth-lookup
  email; the org-membership branch arrives in M3). Tested in
  `tests/integration/test_identity_db.py`. This is still not cross-tenant verification:
  no tenant tables exist yet.
- M3 status: tenant tables (`organizations`, `org_memberships`, `issue_types`, `priorities`,
  `audit_events`) and the outbox have forced RLS, and the R3.5 suite applicable to M3 is
  implemented in `backend/tests/integration/security/` (restricted roles only). **Still
  "not verified"** until that suite passes in GitHub Actions; even then the claim covers
  only the M3 tables, and every later tenant table must pass the catalog/matrix tests.
  Membership-aware policies and the SECURITY DEFINER helpers are described in ADR 0010.
- Plan reference: R3 (authoritative), V2.7, V3.2

## Decision
- Every tenant-owned row carries `org_id`; every tenant table has `UNIQUE (org_id, id)` and
  references other tenant rows with **composite foreign keys that include `org_id`**
  (FK checks bypass RLS, so composite FKs — not RLS — are the mechanism intended to
  prevent cross-tenant references; to be verified by the M3+ FK-cross tests).
- Row-level security is **enabled and forced** on every tenant table, with policies that
  compare `org_id` to `app_current_org()`.
- Tenant context is bound per transaction by `app/db/tenant.py::bind_tenant` using
  transaction-local `set_config(..., true)`. Missing context ⇒ helpers return NULL ⇒ no rows
  (fail closed). An architecture test confines `set_config('app.…')` to that module.

## Database roles (provisioned by `infra/postgres/init/01-roles.sh` in dev/CI, IaC in prod)
| Role | Used by | Key properties |
|---|---|---|
| `app_owner` | Alembic only | Owns schema objects and the database; never used at runtime |
| `app_rw` | API | NOSUPERUSER, NOBYPASSRLS, NOCREATEDB, NOCREATEROLE, NOINHERIT; DML via default privileges in `public` only |
| `app_worker` | Worker (M2+) | Same attributes as `app_rw` |

The API refuses to start in staging/prod if its role is a superuser, has BYPASSRLS, owns
objects or the database, can create in `public`, or is a member of `app_owner`
(`app/db/role_check.py`); in dev it logs the violations.

## Trust boundaries — what RLS does NOT protect against
- SQL injection (any SQL as `app_rw` can call `set_config`) → parameterized queries only.
- Compromised application code or stolen runtime credentials.
- A bug that binds the wrong org → covered by membership-resolution tests (M3).
- Owner/superuser access; global tables without org scope (protected by module boundaries).

RLS is defense in depth. Each property counts as verified only when its test passes
(cross-tenant suite in plan R3.5, starting M3).

## Addendum (2026-12-05): project visibility is evaluated once per query

**Context.** The SELECT policies of `issues`, `labels`, `sprints`, `versions` and `project_settings`
(migrations 0007, 0008, 0011, 0017, 0023) tested `app_can_view_project(project_id)`. The function is
`STABLE SECURITY DEFINER`, which Postgres cannot inline, so it ran once for every row a query
touched: about 30 µs per row, roughly 320 ms for a 10,000-issue project
(`docs/runbooks/performance-baseline.md`).

**Change (migration 0028).** A new `STABLE SECURITY DEFINER` function, `app_visible_project_ids()`,
returns the projects of the bound org that the caller may view. The five policies now test
`org_id = app_current_org() AND project_id IN (SELECT app_visible_project_ids())`, which Postgres
plans as a hashed subplan evaluated once per statement. Policy names, roles (`TO app_rw`) and the
write policies are unchanged.

**The rule does not change.** The function applies the same rule as `app_can_view_project`
(org owner or admin, or an active org member who is a member of the project), restricted to the
bound org, which the policies already required. No org bound gives an empty set (fail closed). It
is executable by `app_rw` only. `app_can_view_project` is kept as the reference:
`tests/integration/security/test_project_visibility.py` asserts that both functions return the
same, explicitly expected, set for owners, org admins and members, project admins, members and
viewers, removed members, outsiders, unknown users and another org's owner, including archived
projects, and that the five policies use the new function. The cross-tenant and RLS suites run
unchanged.

**Trade-off.** Visibility work now scales with the number of projects in the org (once per
statement) instead of the number of rows read. That suits the expected shape (tens to hundreds of
projects, thousands of issues each); orgs with many thousands of projects would warrant another look.
The remaining per-row cost in the read path after this change was in the lookup-table policies;
see the next addendum.

## Addendum (2026-12-05): org membership is evaluated once per query in lookup-table policies

**Context.** After migration 0028 the issue list and board still spent about 22 of their 35 ms in
row-level security: the SELECT policies of `priorities`, `issue_types`, `workflow_statuses` and
`projects` (migration 0006) tested `org_id = app_current_org() AND app_is_org_member(org_id)`, and
the list and board join `priorities` once per issue, so a 10,000-issue page made about 10,000
membership checks. Under 10 concurrent readers this saturated Postgres CPU (measured; the API
process itself was mostly idle; `docs/runbooks/performance-baseline.md`).

**Change (migration 0029).** The four policies now test
`org_id = app_current_org() AND (SELECT app_is_org_member(app_current_org()))`. The scalar subquery
has no reference to the row, so Postgres evaluates it once per statement (an InitPlan). Policy
names, commands and roles (`TO app_rw`) are unchanged; no function or grant changes.

**The rule does not change.** The first condition already limits every visible row to
`org_id = app_current_org()`, so for any row that can pass, `app_is_org_member(org_id)` and
`app_is_org_member(app_current_org())` ask the same question. With no org bound, both forms admit
nothing. `tests/integration/security/test_lookup_membership_once.py` evaluates both expressions
side by side over two orgs' rows for owners, org admins and members, project admins, members and
viewers, removed members, outsiders, unknown users, another org's owner, missing org or user
context and a mismatched org, asserts both equal an explicitly expected set, checks what `app_rw`
sees through the live policies, and checks the policy text and the helper grants. A schema-only
dump before and after the migration differs only in these four policies.

**Scope.** Nine more tables use the per-row form (for example `workflows`, `boards`,
`project_memberships`, `org_memberships`). They were left as they are because no measured hot path
joins them per issue; the same rewrite applies if one ever does.
