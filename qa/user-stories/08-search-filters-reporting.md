# Search, filters and reporting

## SRC-01 Issue list

**Story:** As a member, I want a list of a project's issues, so that I can scan and sort many issues at once.
**Priority:** Must

**Preconditions**
- The project has issues.

**User flow**
1. I open the project's **List** tab.
2. I see the issues as rows with the chosen columns.
3. I choose which columns are shown.
4. I sort by a column.
5. I scroll and load more.
6. I edit type, priority, assignee or tester inline from a row.

**Acceptance criteria**
- **AC1** Then each row shows key, type, summary, status, assignee, priority and any other chosen columns.
- **AC2** When I sort, then the order changes and stays consistent while I load more.
- **AC3** When I load more, then new rows appear with no duplicates or gaps.
- **AC4** When I edit a field inline, then the row updates and history records it.

---

## SRC-02 Filter issues

**Story:** As a member, I want to filter the list, so that I find the issues I need.
**Priority:** Must

**Preconditions**
- The project has issues.

**User flow**
1. On the list I choose filters: status category, type, priority, assignee, tester, label or sprint.
2. The list updates as I choose.
3. I copy the URL and share it.
4. I clear the filters.

- **A1 (no results), from step 2:** I see "no results" with a way to clear filters.

**Acceptance criteria**
- **AC1** When I apply filters, then only matching issues are shown, and filters combine.
- **AC2** Then the filters are kept in the URL; opening that URL shows the same filtered list.
- **AC3** Given no issues match, then I see a no-results message with a clear-filters action.

---

## SRC-03 Search

**Story:** As a member, I want to search issues by text, so that I can find something without knowing its key.
**Priority:** Must

**Preconditions**
- I can access at least one project.

**User flow**
1. I type in the global search bar (or press its keyboard shortcut).
2. I see matching projects, issues and people as I type.
3. I press Enter to see full results, or pick a match.

- **A1 (by key), from step 1:** I type an issue key (for example `SHOP-1`) and open that issue directly.
- **A2 (no results), from step 2:** I see a no-results message and, where possible, a suggestion.

**Acceptance criteria**
- **AC1** When I search for a word, then issues with it in the summary or description are found, with summary matches ranked first.
- **AC2** When I search for a key, then that issue is found.
- **AC3** Then results only include projects I can access, in the current organization.
- **AC4** Given no matches, then I see a clear no-results message.

---

## SRC-04 Saved filters

**Story:** As a member, I want to save a filter, search and sort under a name, so that I can reuse it.
**Priority:** Should

**Preconditions**
- I have filters applied on the issue list.

**User flow**
1. I open **Saved filters** and choose **Save current view**.
2. I give it a name and save.
3. Later I open Saved filters and pick it; the list re-applies it.
4. I rename or delete a saved filter.

- **E1 (duplicate name), from step 2:** I am asked for a different name.

**Acceptance criteria**
- **AC1** When I save, then the name, filters, search and sort are stored.
- **AC2** When I apply a saved filter, then the list shows exactly that view.
- **AC3** Then saved filters are private to me and to that project.
- **AC4** Given the per-project limit (50) is reached, then saving another is refused with an explanation.

---

## SRC-05 Dashboard and project summary

**Story:** As a team lead, I want progress figures, so that I can report status.
**Priority:** Should

**Preconditions**
- Projects have issues.

**User flow**
1. I open the organization dashboard for headline counts and each project's progress.
2. I open a project's **Summary** for its status, type and priority breakdowns.
3. I click a figure to see the issues behind it.

**Acceptance criteria**
- **AC1** Then every figure is computed from real issue counts, never estimated or invented.
- **AC2** When I click a figure, then the issue list shows exactly the issues it counts.
- **AC3** Given nothing to measure (no issues, or no active sprint), then the figure says so instead of showing 0%.

> **In this app:** a query language (JQL), shared filters, exports and custom dashboards with gadgets are not part of the MVP.
