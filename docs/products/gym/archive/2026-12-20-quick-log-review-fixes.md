# Quick log · Fixes from the UX review

Status: built
Size: medium
Summary: One filtered exercise list with Enter to pick, a weight that survives rep edits, named skipped sets, visible errors, and notes and switches that save on leaving.

Every finding in the [Quick log UX review](../research/2026-12-20-quick-log-ux/report.md) and the [Android playtest](../playtests/2026-12-20.md), built on 20 December 2026.

| Finding | Change |
| --- | --- |
| Suggestions above the search repeated and covered the list | The picker uses a new shared `FilterField` (`@ld/forms`): the docked field filters the page, the count is announced, Enter picks the first match and Escape clears. The first match scrolls into view on every query change and focus stays in the field. The footer is first in the document (`order-last` draws it at the bottom), so search is the third stop for the keyboard, not the 29th. Rule added to `docs/mobile-ux.md`; playground sample added. |
| Clearing reps then pressing load + gave 2.5 kg | The load steppers read only the kg field and step to the next load the bar and plates (or dumbbell rack) can make. Invalid kg text is left alone and the steppers wait until it is fixed. |
| A failed Log set was invisible on a small phone | The invalid field is focused, scrolled into view and marked invalid, with its error under it. Save failures and Reload saved workout sit in the docked footer beside the action, on every screen with one. The app also re-reads saved data when it regains focus, so a second tab rarely goes stale. |
| A skipped set said "Set 0 logged" | It says "Set 1 skipped. Set 2 is next." Today, the logger and the editor share one next-set number. Totals count logged sets only. |
| Typing a load moved the field | The bar drawing and its switches sit after the numbers. |
| Detours returned to the wrong screen | Back from an exercise picker opened from Plan returns to Plan. A correction returns to the screen it started from (Finish, the logger or Today) with totals redrawn. |
| A typed session note was lost on Finish | Finish saves an edited note first ("Save note and finish") and stays put with the text if saving fails. |
| Only Vibration stayed off | All three switches save on change. The numbers have their own "Save rest, bar and plates" button. |
| The browser Settings test matched two switches | It uses the exact name. |

Unit tests reproduce each finding (`tests/unit/review-fixes.spec.tsx`). Device checks remain: native keyboard, device Back and screen readers.
