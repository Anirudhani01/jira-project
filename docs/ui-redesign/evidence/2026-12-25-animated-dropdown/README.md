# Animated dropdown (Combobox): before and after (2026-12-25)

Captured from the running app (Create issue dialog, project SHOP, desktop 1440 × 900, light theme) with the same script, before the change (`feat/hero-grainient` at `3840512`) and after it.

## What changed

- `components/ui/Combobox.tsx` is rebuilt on Animate UI's Base UI combobox (`@base-ui/react`). Its props are unchanged, so every picker (Create issue fields, Assign, Move issue, Fix version) gets it without changes.
- It still opens like before: a button, then a search box inside the list. The list fades and scales in, rows stagger in, the highlight glides between rows, the check draws itself and the list holds briefly before closing. Under reduced motion it only fades.
- Multiple choice (labels, components) shows the chosen items as chips that pop in and out, each with its own remove button, next to the button (not inside it).
- In a dialog the list renders inside the dialog, so the dialog's focus trap allows typing, and Escape closes only the list (`components/ui/Overlay.tsx`). Dialogs are centred without a transform so the list is not clipped.
- Test setup: jsdom stand-ins for the Web Animations API (`animate`, `getAnimations`, `Animation`, `KeyframeEffect`) and `SVGGeometryElement`.

## Views

| View | Before | After |
|---|---|---|
| Priority picker open | [before](before/open.png) | [after](after/open.png) |
| Typing to filter | [before](before/filter.png) | [after](after/filter.png) |
| Labels after picking two | [before](before/chips.png) | [after](after/chips.png) |
| Opening, mid-animation | — | [after](after/open-mid-animation.png) |

## Checks

- `make e2e-visual-qa` (axe and layout, 3 themes × 3 sizes): 18 of 18 passed.
- Browser check: Escape closes only the list and the dialog stays open; two labels became two chips and removing one left one; no console errors.
- Frontend: type check, ESLint, Prettier, Vitest 105 files and 676 tests passed (the six existing Combobox tests unchanged apart from waiting for the animated close).
