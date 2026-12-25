# Issues

## ISS-01 Create an issue

**Story:** As a project member, I want to create an issue with a type and a summary, so that work is recorded and can be tracked.
**Priority:** Must

**Preconditions**
- I am a project admin or member (not a viewer).
- The project is not archived.

**User flow**
1. I choose **Create** in the top bar, **+** on a board column, or press `c`.
2. The Create issue dialog opens with the cursor in **Summary**.
3. Under Details, I choose a type, enter a summary and, optionally, a description.
4. Under Assignment, I set priority, assignee and tester.
5. Under Planning, I set parent, labels, fix version and story points as needed.
6. I choose **Create** (the button stays visible at the bottom of the dialog).
7. The dialog closes, a success message shows the new key, and the issue appears on the board or backlog.

- **A1 (create several), from step 6:** with **Create another** checked, the dialog stays open and clears for the next issue.
- **E1 (missing summary), from step 6:** an error appears under Summary, focus moves to it, nothing is created.
- **E2 (sub-task without parent), from step 6:** an error asks for a parent.
- **E3 (offline), from step 6:** I am told I am offline; my input is kept until I reconnect.

**Acceptance criteria**
- **AC1** Given a type and summary, when I create, then the issue gets the project's next key and appears in the right column (Kanban) or the backlog (Scrum).
- **AC2** When the dialog opens, then focus is in Summary, and Summary shows a required marker.
- **AC3** Given an empty summary, when I submit, then I see an error under Summary and no issue is created.
- **AC4** Given "Create another", when I create, then the dialog stays open and empty.
- **AC5** Given I am a viewer, then I see no create action and a direct request is refused.
- **AC6** Given a slow connection, while saving, then the Create button shows a busy state and can't be clicked twice.

---

## ISS-02 Issue types and hierarchy

**Story:** As a member, I want issues to have a type, so that epics, stories, tasks, bugs and sub-tasks are told apart.
**Priority:** Must

**Preconditions**
- The organization's catalog has the standard types.

**User flow**
1. I create an epic.
2. I create stories or tasks and choose the epic as their parent.
3. I create a sub-task under a story.
4. I open the epic and see its children with progress.

**Acceptance criteria**
- **AC1** Then each issue shows its type by icon and name everywhere it appears.
- **AC2** Given a sub-task, then a parent is required.
- **AC3** When I open a parent, then it lists its children with done and total counts.
- **AC4** When a child is opened from the parent, then its page links back to the parent ("Part of …").

---

## ISS-03 View an issue

**Story:** As a member, I want an issue page with all its details, so that I understand the work.
**Priority:** Must

**Preconditions**
- I can access the issue's project.

**User flow**
1. I open an issue from the board, backlog, list, search, a notification or a direct link.
2. I see the breadcrumb, type and key, summary and description.
3. In the **Details** panel I see status, type, priority, story points, fix version, assignee, tester, reporter, sprint, labels, created and updated times.
4. I read the activity: comments and history.

- **E1 (no access), from step 1:** I see "not found".
- **E2 (deleted issue), from step 1:** I see "not found".

**Acceptance criteria**
- **AC1** Then every field listed above is shown with its current value.
- **AC2** When I open an issue from a board or list, then it opens over the page and closing it returns me to the same place.
- **AC3** Given I can't access the project, then the issue URL shows "not found" without revealing that the issue exists.
- **AC4** On a phone, then the Details panel stacks below the main content without sideways scrolling.

---

## ISS-04 Edit an issue

**Story:** As a member with edit rights, I want to change an issue's fields inline, so that it stays accurate.
**Priority:** Must

**Preconditions**
- I am a project admin or member; the project is not archived.

**User flow**
1. On the issue page I choose the pencil next to the summary or description, or open a field in the Details panel.
2. I make my change.
3. I save (Enter or **Save**), or cancel (Escape or **Cancel**).
4. The new value shows and the change is added to history.

- **E1 (conflict), from step 3:** someone else changed the issue first; I see "Someone else changed this issue", my draft is kept, and I can reload the latest version.
- **E2 (offline), from step 3:** saving waits for the connection; my draft is kept locally.
- **E3 (no permission), from step 1:** fields are read-only.

**Acceptance criteria**
- **AC1** When I save a change to any editable field, then it persists and appears in history with old and new values.
- **AC2** When I cancel, then the previous value is restored.
- **AC3** Given the issue was changed by someone else since I opened it, when I save, then my change is refused, my draft is kept, and I can reload.
- **AC4** Given I go offline while editing, then my draft survives a page reload and I can restore or discard it.
- **AC5** Given I am a viewer, then I cannot edit any field.

---

## ISS-05 Assign an issue

**Story:** As a member, I want to assign an issue to someone (or to myself), so that it is clear who does the work.
**Priority:** Must

**Preconditions**
- I can edit the issue.

**User flow**
1. I open **Assignee** on the issue, list or board card menu.
2. I search for a person and pick them, or choose **Unassigned**.
3. The assignee updates and the person is notified.

**Acceptance criteria**
- **AC1** When I assign someone, then their avatar shows on the card and they get a notification.
- **AC2** When I unassign, then the issue shows as unassigned everywhere.
- **AC3** Then only members of the project can be chosen.
- **AC4** When I assign myself, then I get no notification about my own action.

---

## ISS-06 Priority and estimates

**Story:** As a member, I want to set a priority and an estimate, so that we can decide what to do first and plan capacity.
**Priority:** Should

**Preconditions**
- I can edit the issue. Story points are enabled for the project.

**User flow**
1. I open **Priority** and choose Highest, High, Medium, Low or Lowest.
2. I open **Story points** and enter a whole number.
3. Both values save and show on the card and the list.

- **E1 (invalid points), from step 2:** I see the allowed range.

**Acceptance criteria**
- **AC1** Then each priority shows its own icon and name.
- **AC2** Given a whole number from 0 to the project's maximum, then it saves.
- **AC3** Given a negative, decimal or too-large value, then it is refused with the allowed range.
- **AC4** Given story points are disabled, then the field is hidden.

---

## ISS-07 Labels

**Story:** As a member, I want to tag issues with labels, so that related work can be grouped and filtered.
**Priority:** Should

**Preconditions**
- The project has labels.

**User flow**
1. In the Details panel I choose **Edit labels**.
2. I tick or untick labels and save.
3. The labels show on the issue, its card and the list.
4. I filter the board or list by a label.

**Acceptance criteria**
- **AC1** When I save labels, then they show everywhere the issue appears.
- **AC2** When I filter by a label, then only issues carrying it are shown.
- **AC3** When I cancel, then the labels are unchanged.

---

## ISS-08 Move or delete an issue

**Story:** As a project admin, I want to move an issue to another project or delete it, so that mistakes can be corrected.
**Priority:** Should

**Preconditions**
- I have permission to move or delete issues.

**User flow**
1. On the issue page I open the actions menu (**…** next to the issue key).
2. To move: I choose **Move to project…**, pick a project and confirm; the issue opens with its new key.
3. To delete: I choose **Delete issue**, read the confirmation and choose **Delete**.

**Acceptance criteria**
- **AC1** When I move an issue, then it gets a key in the target project and keeps its history and comments.
- **AC2** Given I choose Delete, then I must confirm before anything is deleted.
- **AC3** When deleted, then the issue no longer appears on boards, lists, search or notifications, and its URL shows "not found".
- **AC4** Given I lack permission, then the actions are not offered.

---

## ISS-09 Bulk changes

**Story:** As a member, I want to change several issues at once, so that large clean-ups are quick.
**Priority:** Could

**Preconditions**
- I can edit the issues.

**User flow**
1. In the backlog or issue list I select several issues (shift-click selects a range).
2. In the bulk bar I choose an action: status, assignee, sprint, labels or delete.
3. I apply it and see the result per issue.

**Acceptance criteria**
- **AC1** When I apply a bulk change, then every selected issue is updated, and history is recorded for each.
- **AC2** Given some issues fail (for example a disallowed transition), then I see which ones failed and why; the others are still updated.
- **AC3** Given bulk delete, then I must confirm first.

> **In this app:** attachments, due dates, issue links (blocks, relates to), watchers, time tracking and custom fields are not part of the MVP.
