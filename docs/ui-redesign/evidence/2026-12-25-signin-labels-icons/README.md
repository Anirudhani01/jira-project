# Sign-in redesign, bright labels, icon-circle stats and animated icons: before and after (2026-12-25)

Every view was captured from the running app with the same scripts (not committed), before the change (`main` at `6d92b86`) and after it. Sign-in pages: full page, light theme at desktop (1440), tablet (834) and phone (390), plus the dark theme at desktop. Signed-in pages: desktop (1440 × 900), light theme. Data: the local demo seed (org `demo`, project SHOP).

## What changed

- **Sign-in flows** (`features/auth`): a full-screen blue animated background (Animate UI Bubble) behind a white card, with the product story beside it (headline, three facts and a small board where a card moves to the next column every few seconds). The board pauses off screen and in a hidden tab and stays still under reduced motion. Sign-in copy: "Welcome back", "Forgot password?" on the password label row, "Create an account". Sign-up, password reset, email verification and invitation pages share the layout. The top bar is unchanged.
- **Bright labels** (`components/ui/labelStyles.ts`): labels are filled with their own colour on the board, the issue list and issue detail. Text is white or dark, whichever reads better; when neither reaches 4.5:1 (mid-tones such as teal), the background is darkened just enough for white text.
- **Icon-circle stats** (`components/ui/Card.tsx`): stat tiles on the dashboard and project Summary have a round icon, a larger radius and a soft shadow.
- **Animated icons** (`components/icons.tsx`): every icon comes from one module. 50 of the 76 icons are Animate UI versions of the same Lucide glyph and play on hover (and when their Button is hovered); the other 26 have no matching animated version and are the unchanged Lucide icons. Icons are identical at rest and do not animate under reduced motion.
- **Dependencies:** `motion` and `@animate-ui/react`. Registry components live in `components/animate-ui/` (icons are vendored unchanged and excluded from lint, format and type checks).
- **Unchanged:** the API, database, permissions, routes and the app's palette and typography.

## Views

| View | Before | After |
|---|---|---|
| Sign in, desktop, light | [before](before/login-desktop-light.png) | [after](after/login-desktop-light.png) |
| Sign in, tablet, light | [before](before/login-tablet-light.png) | [after](after/login-tablet-light.png) |
| Sign in, phone, light | [before](before/login-phone-light.png) | [after](after/login-phone-light.png) |
| Sign in, desktop, dark | [before](before/login-desktop-dark.png) | [after](after/login-desktop-dark.png) |
| Sign up, desktop, light | — | [after](after/signup-desktop-light.png) |
| Dashboard (stat tiles) | [before](before/dashboard.png) | [after](after/dashboard.png) |
| Kanban board (labels) | [before](before/board.png) | [after](after/board.png) |
| Issue detail (labels) | [before](before/detail.png) | [after](after/detail.png) |
| Issue list | [before](before/list.png) | [after](after/list.png) |
| Project summary (stat tiles) | [before](before/summary.png) | [after](after/summary.png) |
| Icon on hover: notifications bell | — | [after](after/icon-hover-bell.png) |
| Icon on hover: Create button | — | [after](after/icon-hover-create.png) |

## Checks

- `make e2e-visual-qa` (axe and layout, 3 themes × 3 sizes): 18 of 18 passed. The first run found label chips below 4.5:1 (teal on the board, two chips on the sign-in preview); fixed in `labelStyles.ts` and re-run.
- Frontend: type check, ESLint, Prettier, Vitest 104 files and 669 tests passed.
