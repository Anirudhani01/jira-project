# Administration and audit

## ADM-01 Organization settings

**Story:** As an org owner or admin, I want to manage the organization's name and defaults, so that the workspace is set up correctly.
**Priority:** Must

**Preconditions**
- I am an owner or admin.

**User flow**
1. I open the organization's **Settings** tab, or **Administration › General**.
2. I change the display name and save.
3. I set regional preferences (date and time format) and story-point defaults, and save.
4. I see a confirmation after each save.

- **E1 (invalid name), from step 2:** I see a field error.
- **E2 (member), from step 1:** settings are shown read-only with an explanation.

**Acceptance criteria**
- **AC1** When I rename the organization, then the new name shows everywhere; the address cannot be changed.
- **AC2** When I change regional preferences, then dates and times follow them across the organization.
- **AC3** When I change story-point defaults, then projects without their own override follow them.
- **AC4** Given I am a member, then I can see the settings but not change them.

---

## ADM-02 Issue types and priorities

**Story:** As an org admin, I want to manage the organization's issue types and priorities, so that every project uses the same catalog.
**Priority:** Should

**Preconditions**
- I am an owner or admin.

**User flow**
1. I open **Administration › Defaults & Catalogs**.
2. I add, rename or reorder issue types and priorities.
3. I deactivate one that is no longer wanted.

- **E1 (in use), from step 3:** a type or priority used by issues can be deactivated but not deleted.

**Acceptance criteria**
- **AC1** When I add or rename an entry, then pickers across projects show the change.
- **AC2** When I deactivate an entry, then it is no longer offered for new issues but stays on existing ones.
- **AC3** Given I am a member, then I cannot change the catalog.

---

## ADM-03 Audit log

**Story:** As an org owner or admin, I want a log of important actions, so that I can see who did what.
**Priority:** Should

**Preconditions**
- I am an owner or admin.

**User flow**
1. I open **Audit log** (organization tab) or **Administration › Audit Logs**.
2. I filter by date range, action or person.
3. I read the entries: who, what, when and the target.

**Acceptance criteria**
- **AC1** Then actions such as project creation and archiving, sprint changes, membership and role changes, invitations and settings changes are recorded.
- **AC2** When I filter, then only matching entries are shown.
- **AC3** Then entries never show raw internal IDs where a readable name exists.
- **AC4** Given I am a member, then I cannot open the audit log and see a "no access" message.

---

## ADM-04 Authentication activity

**Story:** As an org owner or admin, I want to see sign-in activity for the organization, so that I can spot suspicious access.
**Priority:** Should

**Preconditions**
- I am an owner or admin.

**User flow**
1. I open **Administration › Authentication Activity**.
2. I choose a date range and page size (10, 25 or 50).
3. I page through sign-ins and failed attempts.

**Acceptance criteria**
- **AC1** Then sign-ins and failed attempts are listed with time and outcome.
- **AC2** When I change the date range or page size, then the list updates accordingly.
- **AC3** Given I am a member, then I cannot open this page.

---

## ADM-05 Permissions are enforced everywhere

**Story:** As an org owner, I want permissions enforced on the server, so that nobody can bypass them.
**Priority:** Must

**Preconditions**
- Users with different roles exist (owner, admin, member, project viewer, non-member).

**User flow**
1. Each role tries actions above its permissions, through the UI and directly through the API.
2. Each role opens pages it may not access.

**Acceptance criteria**
- **AC1** Given a role without a permission, when the action is attempted through the UI or the API, then it is refused.
- **AC2** Given a page the user cannot access, then they see a clear "no access" message without sensitive details.
- **AC3** Then actions the user cannot take are not offered in the UI.
- **AC4** Given a change of role, then the new permissions apply on the next request.

> **In this app:** SSO and SCIM provisioning, custom roles, data export and billing administration are not part of the MVP.
