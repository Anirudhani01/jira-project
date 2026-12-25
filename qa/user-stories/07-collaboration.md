# Collaboration

## COL-01 Comment on an issue

**Story:** As a member, I want to comment on an issue, so that discussion stays with the work.
**Priority:** Must

**Preconditions**
- I am a project admin or member.

**User flow**
1. On the issue page I go to **Activity** and type in **Add a comment** (Markdown is supported).
2. I choose **Comment**.
3. My comment appears in the timeline with my avatar, name and time.
4. Later, I choose **Edit** on my comment, change it and save; it shows "edited".
5. Or I choose **Delete** and confirm.

- **E1 (empty comment), from step 2:** the Comment button stays disabled.
- **E2 (viewer), from step 1:** there is no comment box.

**Acceptance criteria**
- **AC1** When I post, then the comment appears in time order with author, avatar and time.
- **AC2** When I edit my own comment, then it shows "edited"; I cannot edit other people's comments.
- **AC3** When I delete my own comment (or any comment, as a project admin), then I confirm first and it disappears.
- **AC4** Given a comment contains HTML or script, then it is shown safely and never runs.
- **AC5** Given I am a viewer, then I can read comments but not post them.
- **AC6** When I open a link to a specific comment, then the page scrolls to it and highlights it.

---

## COL-02 Activity history

**Story:** As a member, I want a history of changes on each issue, so that I can see who changed what and when.
**Priority:** Must

**Preconditions**
- The issue has been changed at least once.

**User flow**
1. On the issue page I open **Activity**.
2. I choose **All** (comments and history together), **Comments** or **History**.
3. I load more history if there is more.

**Acceptance criteria**
- **AC1** Then every change (creation, status, assignee, tester, reporter, sprint, type and other fields) is listed with who, when, and the old and new values.
- **AC2** Then entries are in time order; with identical times, the change comes before the comment.
- **AC3** When I load more, then older entries appear with no duplicates.

---

## COL-03 In-app notifications

**Story:** As a member, I want to be notified about issues that concern me, so that I don't miss changes.
**Priority:** Should

**Preconditions**
- Another person acts on an issue that concerns me.

**User flow**
1. I see the unread count on the bell in the top bar.
2. I open the bell and see notifications grouped by time.
3. I open one and land on the issue.
4. I choose **Mark all as read**.

**Acceptance criteria**
- **AC1** Given an issue is assigned to me, its status changes, or someone comments on it, then I get a notification with a link to the issue.
- **AC2** When I open a notification, then it is marked read and the count drops.
- **AC3** When I mark all as read, then the count becomes zero.
- **AC4** Then I never get notifications for my own actions, or from other organizations.

---

## COL-04 Recently opened issues

**Story:** As a member, I want to see what I opened recently, so that I can get back to it quickly.
**Priority:** Could

**Preconditions**
- I have opened some issues.

**User flow**
1. I open the organization dashboard.
2. Under **Recently opened** I see the issues I opened, newest first.
3. I open one.

**Acceptance criteria**
- **AC1** Then the list shows my recently opened issues, newest first, up to a fixed number.
- **AC2** Given I have opened nothing yet, then I see "Issues you open appear here."

> **In this app:** email notifications for issue events, @mentions, watchers and real-time live updates are not part of the MVP.
