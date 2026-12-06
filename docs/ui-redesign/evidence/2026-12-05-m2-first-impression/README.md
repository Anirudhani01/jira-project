# First impression: home page, sign-up visibility and "not available yet" items (2026-12-05)

Evidence for MVP roadmap milestone M2 (`MVP_IMPLEMENTATION_ROADMAP.md`). Every view the change touches, captured **before** it (from the unchanged code on `main` at `257719f`) and **after** it, with the same script (`.tmp/m2-capture.mjs`, not committed), light theme, desktop 1440 px and phone 375 px. Data: the local demo seed (org `demo`, project SHOP).

Before the change the frontend could not know whether sign-up was open, so the "before" pages look the same in either mode. After it, they depend on the API's `GET /api/v1/auth/config`, so they are shown with sign-up on, with sign-up off, and with sign-up off plus an example demo hint (`DEMO_HINT`).

## What changed

- `/` no longer shows "Welcome … Projects, issues and boards arrive in later milestones". Signed-out visitors go to sign-in, whose layout describes the product; signed-in users still go to their organization.
- When sign-up is closed, nothing leads to the sign-up form: the top bar's **Sign up** button and the login page's **or / No account? Create one** are hidden, and `/signup` says "Sign-up is closed" with a link to sign in. When sign-up is open, both pages are unchanged.
- The login page shows the configured demo hint above the form; nothing when none is set.
- The sidebar's disabled **Manage › Reports — Soon** entry is gone.
- The board's disabled **Advanced filters — not available yet** button is gone, and its column menu no longer lists the disabled **Column settings — not available yet** item. For people who cannot create issues the column menu would then be empty, so it is not shown.

## Pages

### Home (`/`, signed out)

| View | Before | After (sign-up on) | After (sign-up off) |
|---|---|---|---|
| Desktop | [before](before/home-desktop-light.png) | [after](after/home-signup-on-desktop-light.png) | [after](after/home-signup-off-desktop-light.png) |
| Phone | [before](before/home-phone-light.png) | [after](after/home-signup-on-phone-light.png) | [after](after/home-signup-off-phone-light.png) |

### Sign in (`/login`)

| View | Before | After (sign-up on) | After (sign-up off) | After (off, with demo hint) |
|---|---|---|---|---|
| Desktop | [before](before/login-desktop-light.png) | [after](after/login-signup-on-desktop-light.png) | [after](after/login-signup-off-desktop-light.png) | [after](after/login-signup-off-demo-hint-desktop-light.png) |
| Phone | [before](before/login-phone-light.png) | [after](after/login-signup-on-phone-light.png) | [after](after/login-signup-off-phone-light.png) | [after](after/login-signup-off-demo-hint-phone-light.png) |

### Sign up (`/signup`)

| View | Before | After (sign-up on) | After (sign-up off) |
|---|---|---|---|
| Desktop | [before](before/signup-desktop-light.png) | [after](after/signup-signup-on-desktop-light.png) | [after](after/signup-signup-off-desktop-light.png) |
| Phone | [before](before/signup-phone-light.png) | [after](after/signup-signup-on-phone-light.png) | [after](after/signup-signup-off-phone-light.png) |

### Signed in (desktop)

| View | Before | After |
|---|---|---|
| Sidebar (org home) | [before](before/sidebar-desktop-light.png) | [after](after/sidebar-desktop-light.png) |
| Board | [before](before/board-desktop-light.png) | [after](after/board-desktop-light.png) |
| Board, column menu open | [before](before/board-column-menu-desktop-light.png) | [after](after/board-column-menu-desktop-light.png) |
