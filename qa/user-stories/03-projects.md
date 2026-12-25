# Projects

## PRJ-01 Create a project

**Story:** As an org member with permission, I want to create a project with a name, a key and a board type, so that my team can track its work.
**Priority:** Must

**Preconditions**
- I am allowed to create projects in the organization.

**User flow**
1. I choose **New project** (dashboard) or **+** next to Projects in the sidebar.
2. I pick a template or a board type: Kanban or Scrum.
3. I enter a name and a key (for example `WEB`); the key is suggested from the name.
4. I choose **Create**.
5. The project's board opens, ready for the first issue.

- **E1 (key taken or invalid), from step 4:** I see an error under the key field.
- **E2 (no permission), from step 1:** the create actions are not shown.

**Acceptance criteria**
- **AC1** Given a unique key of 2 to 10 capital letters or digits starting with a letter, when I create, then the project exists and issues in it are numbered `WEB-1`, `WEB-2` and so on.
- **AC2** Given Kanban, then the project has a board; given Scrum, then it also has a backlog and sprints.
- **AC3** Given a key already used in the organization, or in the wrong format, then I see a field error and nothing is created.
- **AC4** Given I lack permission, then I see no create action and a direct request is refused.
- **AC5** Then I become the project's admin.

---

## PRJ-02 Browse projects

**Story:** As a member, I want to see the projects I can access, so that I can open the one I need.
**Priority:** Must

**Preconditions**
- I am a member of at least one project.

**User flow**
1. I look at the sidebar's Projects list or the dashboard's project cards.
2. I search or filter by type or status.
3. I star a project so it appears under Starred.
4. I open a project.

**Acceptance criteria**
- **AC1** Then only projects I can access are listed.
- **AC2** When I search or filter, then the list narrows to matching projects.
- **AC3** When I star a project, then it appears under Starred in my sidebar; unstarring removes it.

---

## PRJ-03 Manage project members and roles

**Story:** As a project admin, I want to add people to my project with a role, so that the right people can see and change its work.
**Priority:** Must

**Preconditions**
- I am the project's admin (or an org owner or admin).

**User flow**
1. I open the project's settings and its members section.
2. I add an organization member as admin, member or viewer.
3. I change a member's project role, or remove them.

**Acceptance criteria**
- **AC1** When I add someone, then they can open the project with that role.
- **AC2** Given a viewer, then they can see issues, the board and comments but cannot create, edit, move or comment.
- **AC3** Given an org member who is not on the project, then they cannot see the project or its issues (unless they are an org owner or admin).
- **AC4** When I remove someone, then the project disappears for them.

---

## PRJ-04 Edit project settings

**Story:** As a project admin, I want to change the project's name, description, key and estimation settings, so that it reflects how we work.
**Priority:** Should

**Preconditions**
- I am the project's admin.

**User flow**
1. I open the project's settings.
2. I edit the name or description and save.
3. I rename the key, confirming the change.
4. I adjust estimation settings (story points on or off, maximum).

**Acceptance criteria**
- **AC1** When I save a name or description, then it shows everywhere the project appears.
- **AC2** When I rename the key, then issues use the new key and links with the old key still work.
- **AC3** When I change estimation settings, then the story-point field follows them on every issue.
- **AC4** Given I am a member, then I can see the settings but not change them.

---

## PRJ-05 Archive a project

**Story:** As a project admin, I want to archive a finished project, so that it is out of the way but not lost.
**Priority:** Should

**Preconditions**
- I am the project's admin.

**User flow**
1. I open the project's actions menu and choose **Archive project**.
2. The project leaves active lists.
3. To bring it back, I filter for archived projects and choose **Unarchive project**.

**Acceptance criteria**
- **AC1** When I archive, then the project disappears from active lists and the sidebar.
- **AC2** Given an archived project, then its issues are read-only (no create, edit or move).
- **AC3** When I unarchive, then the project is active and editable again.

---

## PRJ-06 Project summary

**Story:** As a member, I want a summary of a project, so that I can see its progress without opening every issue.
**Priority:** Should

**Preconditions**
- The project has issues.

**User flow**
1. I open the project's **Summary** tab.
2. I read total, done and unassigned counts.
3. I look at the split across statuses and the breakdowns by type and priority.
4. I click a number to see those issues.

**Acceptance criteria**
- **AC1** Then the counts match the issues in the project.
- **AC2** When I click a count, then the issue list opens filtered to exactly those issues.
- **AC3** Given a project with no issues, then the summary says so instead of showing empty charts.

> **In this app:** project deletion and permission schemes beyond admin, member and viewer are not part of the MVP.
