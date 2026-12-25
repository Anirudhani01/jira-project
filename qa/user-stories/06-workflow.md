# Workflow

## WFL-01 Change an issue's status

**Story:** As a member, I want to move an issue to its next status, so that everyone sees where the work stands.
**Priority:** Must

**Preconditions**
- I may transition issues in this project.

**User flow**
1. On the issue page (or list) I open the **Status** menu.
2. I see only the statuses the workflow allows from the current one.
3. I pick one.
4. The status updates, history records it, and the assignee is notified.

- **A1 (board), from step 1:** I drag the card to another column (BRD-02).
- **E1 (no permission), from step 1:** the status is shown but not editable.

**Acceptance criteria**
- **AC1** Then the status menu lists only allowed next statuses.
- **AC2** When I change the status, then history shows the old and new status with their colors and names.
- **AC3** Given the issue moves into a Done status, then it counts as done in every progress figure.
- **AC4** Given someone else is the assignee, then they get a notification.

---

## WFL-02 Status categories

**Story:** As a member, I want every status to belong to a category, so that progress is consistent across projects.
**Priority:** Must

**Preconditions**
- None.

**User flow**
1. I look at statuses on cards, lists, the issue page and the summary.

**Acceptance criteria**
- **AC1** Then every status belongs to To do, In progress or Done.
- **AC2** Then each status shows its name with its category's color; meaning is never carried by color alone.
- **AC3** Then a custom status name (for example "Blocked") still shows its category's color.

---

## WFL-03 Configure a project workflow

**Story:** As a project or org admin, I want to add, rename, reorder and remove statuses and set which transitions are allowed, so that the workflow matches our process.
**Priority:** Should

**Preconditions**
- I am a project admin, or an org owner or admin.

**User flow**
1. I open the project's workflow settings (or **Administration › Workflows**).
2. I add a status, choosing its name and category.
3. I rename or reorder statuses.
4. I choose which transitions are allowed between statuses.
5. I remove a status that is no longer used, choosing where its issues go.
6. I save.

- **E1 (status in use), from step 5:** I must choose a replacement status before it can be removed.
- **E2 (no permission), from step 1:** settings are read-only.

**Acceptance criteria**
- **AC1** When I add a status, then it can be used in transitions and mapped to a board column.
- **AC2** Given a status still has issues, when I remove it, then those issues move to the status I chose.
- **AC3** Given a transition is removed, then issues can no longer move that way, on the board or the status menu.
- **AC4** Given I am a member, then I cannot change the workflow, and a direct request is refused.

---

## WFL-04 Map statuses to board columns

**Story:** As a project admin, I want to choose which statuses each board column holds, so that the board matches the workflow.
**Priority:** Should

**Preconditions**
- I am the project's admin.

**User flow**
1. I open the board columns settings.
2. I assign statuses to columns, add or rename columns, and set WIP limits.
3. I save and open the board.

**Acceptance criteria**
- **AC1** When I save the mapping, then cards appear in the columns of their statuses.
- **AC2** Then every status belongs to exactly one column.
- **AC3** When I set a WIP limit, then the column shows it and warns when exceeded.

> **In this app:** transition conditions, validators and automation rules are not part of the MVP.
