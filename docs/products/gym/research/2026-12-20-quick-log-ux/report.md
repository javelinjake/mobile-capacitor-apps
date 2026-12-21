# Gym UX review · Choosing a lift and logging a workout

Summary: Use one list for exercise search, protect the entered weight during rep edits and distinguish skipped sets from logged work.

The quick path works well. Start empty workout leads straight to the picker, Push-ups needs only reps, and Next set stays in reach during rest. The offline Chromium test reopened a saved set, corrected it and retained the correction after another reload. Keep those behaviours.

## Exercise search · Use the page as the only list

The [Android playtest](../../playtests/2026-12-20.md) highlighted a real cost to the suggestions. Searching for `bench` returned six matches. The popup repeated the first three in reverse visual order, putting Bench press nearest the field. At 390 × 412 it covered the count, every visible result and the stars. Pressing Escape revealed the same results underneath. [Full-height view](notes/search-full.png)

| While typing | Same query after Escape |
| --- | --- |
| ![The popup hides the exercise rows and favourite buttons](notes/search-open.png) | ![The main list shows six matches and the first two exercise choices](notes/search-dismissed.png) |

**Change the Gym picker in two ways together.** Keep a labelled search field in the footer and remove the popup. Bring the first match into view when the query changes, keeping focus in the field. After Show all 105 → scroll to Dead bugs → search for `press`, the list stayed near the bottom. At 390 × 844, Bench press was 520 px above the viewport. Removing the popup alone would leave the best match out of sight. [Exercise picker](../../../../../apps/gym/app/src/pages/ExercisePickerPage.tsx)

**Keep keyboard selection.** In desktop Chromium it took 29 Tab presses from picker entry to reach search. Once there, typing `press ups` then pressing Arrow Up and Enter selected Push-ups through the popup. Put search early in the focus order and give it a direct keyboard path to the first result, with Enter to choose.

**Check the replacement** with `bench`, `press ups`, a miss and a cleared query. Show one count that also announces changes, keep equipment and stars on each row, and allow one-tap selection. Update the [bodyweight browser test](../../../../../apps/gym/app/tests/e2e/preview.spec.ts) to choose the visible row.

## Before using Gym as the only training log

1. **Protect the entered weight.** Enter 40 kg for Bench press, clear Reps, tap load **+**, restore 8 reps and log. Both browsers reopened the set as **8 × 2.5 kg**. The stepper uses zero when validation of either field fails. Read kg independently so this sequence produces 42.5 kg. Keep invalid kg text intact until corrected. [Set editor](../../../../../apps/gym/app/src/features/workout/SetEditor.tsx)
2. **Make failed actions visible.** At 320 × 568, tapping Log set with an empty weight left focus on the button in Chromium. The error began at y=540, below the scrolling area’s bottom at y=476. In a second check, favouriting a lift in another tab then picking a lift in the original tab disabled the picker. Reload saved workout was below the entire list and custom form. It recovered the picker when tapped. Focus and reveal the invalid field with its error, and keep save recovery visible beside the docked action. [Save error](../../../../../apps/gym/app/src/features/workout/SaveError.tsx)
3. **Make skipping explicit.** Choose Push-ups → Plan → Skip set → Resume workout. The screen says “Set 0 logged. Take a breather.” Next set opens set 2, while Today says “Set 1 ready”. Show “Set 1 skipped” and use the same next planned number on Today and in the editor. Count only completed sets in totals. [Skipped set screenshot](notes/first-skip.png) · [Workout](../../../../../apps/gym/app/src/pages/WorkoutPage.tsx) · [Today](../../../../../apps/gym/app/src/pages/TodayPage.tsx)

## Other friction

| Where | What happened | Smallest useful change |
| --- | --- | --- |
| Load entry | At 390 × 844, typing 40 inserted the bar guidance above the focused field. Its top moved from y=456 to 609 to 643. | Put the drawing after the inputs so the numbers and steppers stay put. |
| Returning from a detour | Back from Plan → Add exercise opened the logger. Saving a correction from Finish workout sent me to Today, requiring Resume workout → Finish workout to continue. | Return to the originating screen with the revised total visible on Finish. |
| Finished workout | I typed a session note, tapped the fixed Finish button and reopened History. The note was empty. Only Save note commits it. | Save an edited note before leaving through Finish and keep the text available if saving fails. |
| Settings | I turned off all three switches, went Home and reopened Settings. Only Vibration stayed off. Save training settings began below the screen at y=891 on a 390 × 844 phone. | Save all three switches on change. Keep any separate save action clearly scoped to the numeric settings. |

## Evidence and limits · 20 December 2026

Production web build from `main` at `292ab4bb` plus the uncommitted Gym work. Playwright touch emulation covered Chromium 149 at 390 × 844 and 320 × 568 with reduced motion on the smaller screen, and WebKit 26.5 at 393 × 659. The 412 px height simulates reduced space. A Chromium keyboard and mouse pass also checked selection and Escape at 1024 × 768. Native keyboard behaviour, device Back, screen readers, haptics and backup/restore remain unverified.

The production browser suite had **13 passes, 2 skips and 3 failures**. The offline reopen test runs only in Chromium. The same Settings test failed on all three profiles because its selector matched both vibration switches. Exact-name checks confirmed that Vibration persisted after reload. The walkthroughs produced no uncaught page errors. WebKit reported that it ignored the `interactive-widget` viewport setting.
