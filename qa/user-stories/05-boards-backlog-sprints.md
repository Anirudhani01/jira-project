# Boards, backlog and sprints

## BRD-01 View the board

**Story:** As a member, I want a board with a column per status, so that I see the flow of work.
**Priority:** Must

**Preconditions**
- I can access the project.

**User flow**
1. I open the project's **Board** tab.
2. I see columns (for example To Do, In Progress, In Review, Done) with their issue counts.
3. Each card shows the summary, labels, type, key, priority, story points and assignee.
4. I open a card to see the issue.

- **A1 (Scrum), from step 1:** the board shows only the active sprint's issues, with the sprint header above it.

**Acceptance criteria**
- **AC1** Then every issue in scope appears in the column of its status, and column counts match.
- **AC2** Given a column has a WIP limit, when it holds more issues than the limit, then it is marked as over the limit.
- **AC3** Given an empty column, then it says so and still accepts dropped cards.
- **AC4** On a phone, then the columns scroll sideways and the page itself does not.

---

## BRD-02 Move issues on the board

**Story:** As a member, I want to drag a card to another column or position, so that its status and order change.
**Priority:** Must

**Preconditions**
- I may transition issues in this project.

**User flow**
1. I pick up a card by its handle (or focus it and press space).
2. While I drag, allowed columns highlight, the card lifts, and a line shows where it will land.
3. I drop it in another column or between two cards.
4. The card stays there and its status updates.

- **A1 (menu or keyboard), from step 1:** I use the card's **…** menu and choose **Move to** a column.
- **E1 (not allowed), from step 2:** the column is shown as not allowed; dropping returns the card.
- **E2 (server refuses or conflict), from step 4:** the board restores the previous position and explains why.

**Acceptance criteria**
- **AC1** When I drop a card in another column, then its status changes to that column's status and history records it.
- **AC2** When I drop between two cards, then it lands exactly where the insertion line showed.
- **AC3** Given the workflow doesn't allow the move, then the drop is refused and the card returns.
- **AC4** Given the server refuses, then the previous position is restored and a message explains why.
- **AC5** Then moving works with keyboard only and via the card menu.
- **AC6** Given I lack transition permission, then cards have no drag handle or move menu.

---

## BRD-03 Filter the board

**Story:** As a member, I want to filter the board, so that I can focus on part of the work.
**Priority:** Should

**Preconditions**
- The board has issues.

**User flow**
1. I type in **Filter cards**, choose **Only my issues**, or pick a type or label.
2. The board shows matching cards only.
3. I clear the filters to see everything again.

**Acceptance criteria**
- **AC1** When I filter, then only matching cards are shown, and column counts update.
- **AC2** Then filters combine (for example text and label).
- **AC3** When I clear filters, then all cards return.

---

## BRD-04 Prioritize the backlog

**Story:** As a member of a Scrum project, I want a backlog, so that I can prepare and order upcoming work.
**Priority:** Must

**Preconditions**
- The project uses Scrum.

**User flow**
1. I open the **Backlog** tab.
2. I see the active sprint, planned sprints and the backlog, each with issue counts by status ("2 to do · 1 in progress · 1 done").
3. I drag issues to reorder them, or between the backlog and a sprint.
4. I create an issue inline at the bottom of a section.

**Acceptance criteria**
- **AC1** When I drag an issue into a sprint, then it belongs to that sprint.
- **AC2** When I reorder issues, then the order is kept after reload.
- **AC3** Then sprint sections and the backlog section are visually distinct, and the active sprint is marked "Active".
- **AC4** Then status counts are written in words, not shown by color alone.

---

## BRD-05 Plan and run sprints

**Story:** As a project admin, I want to create, start and complete sprints, so that work happens in time-boxed iterations.
**Priority:** Must

**Preconditions**
- The project uses Scrum. I may manage sprints.

**User flow**
1. In the backlog I enter a sprint name and choose **Create sprint**.
2. I add issues to it.
3. I choose **Start sprint**, set start and end dates and a goal, and confirm.
4. The board shows the sprint with its dates, goal, time elapsed and issues done.
5. At the end I choose **Complete sprint** and decide where unfinished issues go.

- **E1 (another sprint active), from step 3:** starting is refused with an explanation.
- **E2 (end date passed), from step 4:** the sprint header shows it is overdue.

**Acceptance criteria**
- **AC1** When I create a sprint, then it appears as planned in the backlog.
- **AC2** When I start it, then the board shows only its issues, with its dates and progress.
- **AC3** Given a sprint is already active, then a second one cannot be started.
- **AC4** When I complete a sprint with unfinished issues, then I choose the backlog or the next sprint for them, and done issues stay with the completed sprint.
- **AC5** Given I am a member without sprint permission, then the sprint actions are not offered.

---

## BRD-06 Versions (releases)

**Story:** As a project admin, I want versions, so that I can group issues into releases.
**Priority:** Should

**Preconditions**
- I may manage versions.

**User flow**
1. In the backlog I open **Versions** and create a version with optional dates.
2. I set the **Fix version** on issues.
3. When it ships, I mark the version **Released**.

**Acceptance criteria**
- **AC1** When I set an issue's fix version, then the version lists it.
- **AC2** When I release a version, then it shows as released and is no longer offered for new issues by default.
- **AC3** When I archive a version, then it is hidden from pickers but kept on existing issues.

> **In this app:** swimlanes, burndown and velocity charts, and cross-project boards are not part of the MVP.
