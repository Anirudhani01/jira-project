# Workspaces (organizations) and members

## ORG-01 Create an organization

**Story:** As a signed-in user, I want to create an organization, so that my team has its own workspace.
**Priority:** Must

**Preconditions**
- I am signed in.

**User flow**
1. I open the organization menu and choose **Create organization** (new users land there automatically).
2. I enter a name and an address (slug), for example `acme`.
3. I choose **Create**.
4. I land on the new organization's dashboard as its owner.

- **E1 (address taken or invalid), from step 3:** I see an error under the address field.

**Acceptance criteria**
- **AC1** Given a valid name and an unused address, when I create, then the organization exists and I am its owner.
- **AC2** Given an address already in use or in the wrong format, then I see a field error and nothing is created.
- **AC3** Given I created it, then its URL is `/o/<address>` and it appears in my organization menu.

---

## ORG-02 Switch between organizations

**Story:** As a member of several organizations, I want to switch between them, so that I can work in each.
**Priority:** Should

**Preconditions**
- I belong to two or more organizations.

**User flow**
1. I open the organization menu in the top bar.
2. I pick another organization.
3. Its dashboard opens.

**Acceptance criteria**
- **AC1** When I switch, then only the chosen organization's projects, issues and notifications are shown.
- **AC2** Given I sign in later, then I return to the organization I used last.

---

## ORG-03 Invite people

**Story:** As an org owner or admin, I want to invite people by email with a role, so that they can join the workspace.
**Priority:** Must

**Preconditions**
- I am an owner or admin of the organization.
- Email delivery is enabled.

**User flow**
1. I open **Invite members** (dashboard) or **Administration › Invitations**.
2. I enter an email and choose a role (member or admin).
3. I send the invitation; it appears as pending.
4. The invitee opens the emailed link, signs in (or signs up with that email) and accepts.
5. The invitee lands in the organization with the chosen role; the invitation leaves the pending list.

- **A1 (revoke), from step 3:** I revoke the pending invitation; its link stops working.
- **E1 (already a member), from step 3:** I am told the person is already a member.
- **E2 (wrong account), from step 4:** the invitee is signed in with a different email; the invitation is refused with an explanation.

**Acceptance criteria**
- **AC1** When I send an invitation, then it is listed as pending with the email, role and date.
- **AC2** When the invitee accepts with the invited email, then they become a member with that role.
- **AC3** Given a revoked or expired invitation, when the link is opened, then joining is refused.
- **AC4** Given I am a plain member, then I see no way to invite people, and a direct request is refused.

---

## ORG-04 Manage members and roles

**Story:** As an org owner or admin, I want to change members' roles and remove members, so that access matches people's responsibilities.
**Priority:** Must

**Preconditions**
- I am an owner or admin.

**User flow**
1. I open **Members** (organization tab or Administration).
2. I change a member's role (owner, admin, member).
3. I remove a member who left, confirming first.

- **E1 (last owner), from step 2 or 3:** demoting or removing the only owner is refused with an explanation.

**Acceptance criteria**
- **AC1** When I change a role, then the member's permissions change on their next request.
- **AC2** When I remove a member, then they can no longer open the organization or its projects.
- **AC3** Given only one owner is left, then they cannot be demoted or removed.
- **AC4** Given I am a member, then I can see the member list but not change it.

---

## ORG-05 Keep organizations separate

**Story:** As a member of an organization, I want my organization's data kept private, so that other organizations cannot see it.
**Priority:** Must

**Preconditions**
- Two organizations exist, A and B. I belong only to A.

**User flow**
1. I open B's URLs directly: its dashboard, a project, an issue, the board.
2. I search for text that exists only in B.

**Acceptance criteria**
- **AC1** When I open any URL of organization B, then I see "not found" and none of its data.
- **AC2** When I search, list, filter or open notifications in A, then nothing from B appears.
- **AC3** Given I call the API directly for B's data, then the request is refused or returns nothing.

---

## ORG-06 Organization dashboard

**Story:** As a member, I want a dashboard for the organization, so that I see projects, progress and recent activity at a glance.
**Priority:** Should

**Preconditions**
- I am a member of the organization.

**User flow**
1. I open the organization (or **For you** in the sidebar).
2. I read the headline counts: projects, issues in play, done, members.
3. I scan the project cards and their progress, or switch to the table view.
4. I check recent activity and the issues I opened recently.
5. I open a project from its card.

- **A1 (no projects), from step 3:** I see an explanation and, if I am allowed, a **Create project** action.

**Acceptance criteria**
- **AC1** Then the headline counts and card progress are computed from real issue counts; a Scrum project without an active sprint says "No active sprint" instead of 0%.
- **AC2** When I switch between cards and table, then the same projects are shown, and the choice is kept in the URL.
- **AC3** When I search or filter projects, then the cards narrow accordingly.
- **AC4** Given no projects, then I see an empty state with a next step.

> **In this app:** billing, plans and organization deletion are not part of the MVP.
