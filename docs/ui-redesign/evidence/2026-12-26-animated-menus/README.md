# Animated menus: before and after (2026-12-26)

Captured from the running app (desktop 1440 × 900, light theme, demo seed) with the same script, before the change (`feat/animated-menus` at `2e8341f`, menus not yet animated) and after it.

## What changed

- **One Radix package** (`2e8341f`): the ten `@radix-ui/react-*` packages are replaced by `radix-ui`, so there is one copy of each primitive and of the shared layer code. This keeps Animate UI's menus coordinated with the app's dialogs, popovers and tooltips. Imports only.
- **Animated menus** (`components/ui/Overlay.tsx`): every ••• and option menu (21 menus in 17 files) uses Animate UI's Radix dropdown menu through the existing shared parts, so no call site changed. The menu fades and scales in from its button and back out, the highlight glides between items, and ticks in checkbox and radio items draw themselves. Still under reduced motion.
- **Test setup:** `MotionGlobalConfig.skipAnimations = true`, so menus and lists unmount at once in tests (Radix hides the rest of the page from assistive tech while a menu is open, until its exit finishes).

## Views

| View | Before | After |
|---|---|---|
| Board card menu, 70 ms after opening | [before](before/board-card-menu-70ms.png) | [after](after/board-card-menu-70ms.png) |
| Board card menu, arrow keys | [before](before/board-card-menu.png) | [after](after/board-card-menu.png) |
| Issue list column picker (checkbox items) | [before](before/column-picker.png) | [after](after/column-picker.png) |
| Issue actions menu inside the issue dialog | — | [after](after/menu-in-issue-dialog.png) |

## Checks

- `make e2e-visual-qa` (axe and layout, 3 themes × 3 sizes): 18 of 18 passed.
- Browser check: board card menu opens with 5 items, arrow keys move the highlight, Escape closes it and returns focus to its button; column picker ticks toggle; inside the issue dialog, Escape closes only the menu and the dialog stays open; no console errors.
- Frontend: type check, ESLint, Prettier, Vitest 105 files and 676 tests passed with no test changes.
