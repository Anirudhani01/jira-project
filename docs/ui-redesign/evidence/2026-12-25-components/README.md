# Project components: before and after (2026-12-25)

Components group a project's issues by part of the product (for example Checkout or Catalog). Each has a name, an optional description and an optional lead, and an issue can belong to several.

Captured from the running app (desktop, 1440 x 900, light and dark) with the local demo seed: org `demo`, project SHOP with components Accounts, Catalog and Checkout. Every capture also passed an axe check for serious and critical WCAG A/AA violations.

## Views

| View | Before | After |
|---|---|---|
| Issue detail (Components next to Labels in the Details panel) | [light](before/issue-detail-light.png) · [dark](before/issue-detail-dark.png) | [light](after/issue-detail-components-light.png) · [dark](after/issue-detail-components-dark.png) |
| Issue list (Component filter; the filtered view shows the issues in Checkout) | [light](before/issue-list-light.png) | [light](after/issue-list-component-filter-light.png) · [dark](after/issue-list-component-filter-dark.png) |
| Project settings, new Components tab (list, edit, delete, add) | new, no before | [light](after/settings-components-tab-light.png) · [dark](after/settings-components-tab-dark.png) |
| Create issue dialog (Components field) | new field, no before | [light](after/create-issue-components-light.png) · [dark](after/create-issue-components-dark.png) |

The "before" images are the issue detail and issue list captures from the M2.5 evidence (`../2026-12-06-m25-ui-ux/after/`), which is the state of `main` before this change.

## Behaviour

- Project admins (`project.manage`) add, edit and delete components; anyone who can view the project sees them.
- Component names are unique within a project, ignoring case.
- The lead must be a member of the project; removing someone from the organization clears them as lead.
- Deleting a component removes it from its issues; the confirmation says how many.
- Moving an issue to another project keeps its components by name and drops those the target project does not have.
- Changing an issue's components is recorded in its activity history.
