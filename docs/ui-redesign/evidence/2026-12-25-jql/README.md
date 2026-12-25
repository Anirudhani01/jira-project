# JQL-style search: before and after (2026-12-25)

A query language for the issue list, for example `component = Checkout OR component = Accounts ORDER BY key DESC`, plus an organization-wide Issues page that searches every project the signed-in person can see.

Captured from the running app (desktop, 1440 x 900, light and dark) with the local demo seed (org `demo`, projects SHOP and MOBILE). Every capture also passed an axe check for serious and critical WCAG A/AA violations.

## Views

| View | Before | After |
|---|---|---|
| Organization Issues page, with a query applied (new "Issues" entry in the sidebar) | new page; the sidebar before is in [this dashboard capture](before/sidebar-dashboard-light.png) | [light](after/org-issues-query-light.png) · [dark](after/org-issues-query-dark.png) |
| Organization Issues page, empty query with examples | new page | [light](after/org-issues-empty-query-light.png) · [dark](after/org-issues-empty-query-dark.png) |
| Project issue list with the query bar open and a query applied | [light](before/project-issue-list-light.png) · [dark](before/project-issue-list-dark.png) | [light](after/project-list-query-light.png) · [dark](after/project-list-query-dark.png) |
| A query the server cannot parse (the character is marked) | no equivalent | [light](after/project-list-query-error-light.png) · [dark](after/project-list-query-error-dark.png) |

The "before" images are from the M2.5 evidence (`../2026-12-06-m25-ui-ux/after/`), which is the state of `main` before this change.

## What a query can do

- Fields: project, key, type, status, statusCategory, priority, assignee, reporter, tester, labels, component, sprint, fixVersion, parent, storyPoints, created, updated, resolved, text, summary.
- Operators: `= != ~ !~ > >= < <=`, `IN`, `NOT IN`, `IS EMPTY`, `IS NOT EMPTY`, combined with `AND`, `OR`, `NOT` and parentheses.
- Values: words or "quoted text", `currentUser()`, `openSprints()`, dates such as `2026-12-01` and relative ones such as `-7d`.
- `ORDER BY` updated, created, key, priority or status, then `ASC` or `DESC`. It replaces the list's sort.
- A bad query returns `invalid_query` with the character position; limits are 2000 characters, nesting 10, 30 conditions and 50 values per list.
- Names are matched without regard to case. `!=`, `NOT IN` and `NOT` keep issues that have no value, so `assignee != "Max"` includes unassigned issues.
- Queries combine with the existing filters using AND, can be saved in a saved filter, and see only the projects the person belongs to.
