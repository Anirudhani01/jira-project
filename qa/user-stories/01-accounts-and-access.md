# Accounts and access

## ACC-01 Sign up

**Story:** As a visitor, I want to create an account with my name, email and password, so that I can start using the product.
**Priority:** Must

**Preconditions**
- I am not signed in.
- Sign-up is open on this instance.

**User flow**
1. I open the app and choose **Sign up** in the top bar (or "Create one" on the sign-in page).
2. I enter my name, email and a password of at least 12 characters.
3. A strength hint updates as I type the password.
4. I choose **Create account**.
5. I see "Request received. If we can email that address, you will receive a message with the next step."
6. I open the verification email and continue with ACC-02.

- **A1 (email already registered), from step 4:** the same neutral confirmation is shown; the existing owner receives a notice email instead of a verification link.
- **A2 (sign-up closed), from step 1:** no Sign up link is shown anywhere; opening `/signup` directly shows "Sign-up is closed" with a **Sign in** button.
- **E1 (invalid input), from step 4:** the form shows an error next to each invalid field, focuses the first one, and nothing is created.
- **E2 (weak or breached password), from step 4:** the server rejects the password and the message appears under the password field.

**Acceptance criteria**
- **AC1** Given valid details, when I submit, then I see the neutral confirmation and a verification email is sent.
- **AC2** Given an email that already has an account, when I submit, then I see exactly the same confirmation (the page never reveals whether an account exists).
- **AC3** Given an empty name, an invalid email, or a password under 12 characters, when I submit, then I see a field error, the first invalid field is focused, and no request creates an account.
- **AC4** Given a common or breached password, when I submit, then I see "This password has appeared in a breach" (or similar) under the password field.
- **AC5** Given sign-up is closed, when I visit the sign-in page or the top bar, then no sign-up link exists; when I open `/signup`, then I see "Sign-up is closed" and no form.
- **AC6** Given repeated sign-up attempts from the same address in a short time, then further attempts are rate-limited.

---

## ACC-02 Verify my email

**Story:** As a new user, I want to confirm my email address from a link, so that the product knows the address is mine.
**Priority:** Must

**Preconditions**
- I signed up and received a verification email.

**User flow**
1. I open the link in the verification email.
2. The app confirms my email and offers to continue to sign in.
3. I sign in (ACC-03).

- **E1 (expired or used link), from step 1:** I see that the link is no longer valid and how to get a new one.

**Acceptance criteria**
- **AC1** Given a valid link, when I open it, then my email is marked verified and I can sign in.
- **AC2** Given an expired or already-used link, when I open it, then I see a clear message and nothing changes.
- **AC3** Given an unverified account, when I try to sign in, then I am told to verify my email first.

---

## ACC-03 Sign in and sign out

**Story:** As a registered user, I want to sign in with my email and password and sign out again, so that my work stays private.
**Priority:** Must

**Preconditions**
- I have a verified account.

**User flow**
1. I open `/login` (or any protected page, which sends me there).
2. If a demo hint is configured, I see it above the form.
3. I enter my email and password and choose **Sign in**.
4. I land on the organization I used last, or on "Create organization" if I have none; if I came from a protected page, I return to it.
5. Later, I open the profile menu and choose **Sign out**.
6. I am signed out and see the sign-in page.

- **A1 (forgot password), from step 3:** I choose **Forgot password?** and continue with ACC-04.
- **E1 (wrong credentials), from step 3:** I see "Email or password is incorrect."
- **E2 (too many attempts), from step 3:** further attempts are refused for a while with a clear message.

**Acceptance criteria**
- **AC1** Given valid credentials, when I sign in, then I reach my last organization (or the page I originally requested).
- **AC2** Given a wrong email or password, when I sign in, then I see "Email or password is incorrect" without saying which part was wrong.
- **AC3** Given many failed attempts, when I keep trying, then attempts are rate-limited.
- **AC4** Given I am signed in, when I open `/login`, then I am sent on to the app.
- **AC5** When I sign out, then my session ends, and opening a protected page sends me to sign-in.
- **AC6** Given a visitor opens `/`, then they are sent to `/login`.

---

## ACC-04 Reset a forgotten password

**Story:** As a user who forgot my password, I want to reset it by email, so that I can get back in.
**Priority:** Must

**Preconditions**
- I am not signed in.

**User flow**
1. On the sign-in page I choose **Forgot password?**.
2. I enter my email and submit.
3. I see a neutral confirmation.
4. I open the reset link from the email.
5. I enter a new password and submit.
6. I see that the password changed and sign in with it.

- **E1 (expired link), from step 4:** I see the link is no longer valid and can request a new one.
- **E2 (weak password), from step 5:** I see an error under the password field.

**Acceptance criteria**
- **AC1** When I request a reset for any email, then I see the same confirmation whether or not an account exists.
- **AC2** Given a valid link and a valid new password, when I submit, then the password changes and I can sign in with it.
- **AC3** Given the password changed, then my other sessions are signed out.
- **AC4** Given an expired or used link, then the reset is refused with a clear message.

---

## ACC-05 Stay signed in safely

**Story:** As a signed-in user, I want my session to last while I work and to end safely, so that I am not logged out mid-task but stay protected.
**Priority:** Must

**Preconditions**
- I am signed in and editing something (for example an issue description).

**User flow**
1. My session expires while I work.
2. My next action shows one "Session expired" dialog.
3. I sign in again from the dialog.
4. I return to the page I was on, and my unsaved draft is offered back to me.

**Acceptance criteria**
- **AC1** Given the session expired, when several requests fail at once, then only one dialog appears.
- **AC2** When I sign in again, then I return to the page I was on.
- **AC3** Given I had an unsaved issue edit, when I return, then the draft is offered for restore or discard.
- **AC4** The dialog can be used with the keyboard alone.

---

## ACC-06 Manage my account

**Story:** As a user, I want to change my display name and password and see my active sessions, so that I control my account.
**Priority:** Should

**Preconditions**
- I am signed in.

**User flow**
1. I open the profile menu, or **Account settings** in the sidebar.
2. I change my display name and save.
3. I change my password by entering the current one and a new one.
4. I review my sessions and revoke one, or all others.

- **E1 (wrong current password), from step 3:** I see an error and the password is unchanged.

**Acceptance criteria**
- **AC1** When I save a new display name, then it updates everywhere my name appears.
- **AC2** Given the wrong current password, when I change my password, then it is refused with a field error.
- **AC3** When I revoke a session, then that device is signed out on its next request.
- **AC4** When I revoke all other sessions, then only the current one remains.

> **In this app:** single sign-on, two-factor authentication and account deletion are not part of the MVP.
