# User stories

These stories describe how a Jira-style project management application usually works, from the point of view of the people who use it. Each story has a user flow and acceptance criteria that can be turned directly into test cases.

Where this application's MVP intentionally behaves differently from standard Jira, the file ends with an **In this app** note. A difference listed there is a known scope decision, not a defect.

## Files

| File | Area | Stories |
|---|---|---|
| [01-accounts-and-access.md](01-accounts-and-access.md) | Sign-up, sign-in, sessions, passwords, account | ACC-01 to ACC-06 |
| [02-workspaces-and-members.md](02-workspaces-and-members.md) | Organizations (workspaces), invitations, members, roles, dashboard | ORG-01 to ORG-06 |
| [03-projects.md](03-projects.md) | Creating and managing projects, project roles, summary | PRJ-01 to PRJ-06 |
| [04-issues.md](04-issues.md) | Creating, viewing, editing, assigning, moving and deleting issues | ISS-01 to ISS-09 |
| [05-boards-backlog-sprints.md](05-boards-backlog-sprints.md) | Kanban and Scrum boards, backlog, sprints, versions | BRD-01 to BRD-06 |
| [06-workflow.md](06-workflow.md) | Statuses, transitions, workflow configuration | WFL-01 to WFL-04 |
| [07-collaboration.md](07-collaboration.md) | Comments, activity history, notifications | COL-01 to COL-04 |
| [08-search-filters-reporting.md](08-search-filters-reporting.md) | Issue list, filters, search, saved filters, reporting | SRC-01 to SRC-05 |
| [09-administration-and-audit.md](09-administration-and-audit.md) | Organization settings, catalogs, audit log, security | ADM-01 to ADM-05 |

## Personas

| Persona | Who they are |
|---|---|
| **Visitor** | Someone without an account, or not signed in |
| **Member** | An organization member who works on issues |
| **Project admin** | A member who manages one project's settings and people |
| **Viewer** | Can see a project but not change it |
| **Org admin** | Manages the organization's members, settings and catalogs |
| **Org owner** | Created the organization; has every permission |

## Story format

Every story uses the same sections:

| Section | What it contains |
|---|---|
| **Story** | As a *persona*, I want *goal*, so that *benefit* |
| **Priority** | **Must** (core behavior), **Should** (expected by most users), **Could** (useful, not essential) |
| **Preconditions** | What must be true before the flow starts |
| **User flow** | The main path, step by step, then numbered alternate (A) and error (E) paths that branch from a step |
| **Acceptance criteria** | Numbered `AC1`, `AC2`, ... in Given / When / Then form; each one is at least one test case |

Test-case IDs can be built from the story and criterion, for example `ISS-04-AC3`.

## Using these stories for testing

- Test every acceptance criterion, including its negative case: someone without permission tries the action and is refused.
- Run each flow with the role it names **and** with a role that should be refused.
- Data from one organization must never be visible to another. Treat any cross-organization leak as a critical defect.
- Check each screen at desktop, tablet and phone widths, in light, dark and paper themes, and with the keyboard only.
- Local test data comes from the demo seed: organization `demo`, a Kanban project `SHOP` and a Scrum project `MOBILE`.
