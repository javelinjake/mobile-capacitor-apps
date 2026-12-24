# Gym

An offline workout logger for someone who wants to put the phone down between sets. A spontaneous workout, a personal programme, a library plan and a finder result all lead to the same editable session.

**Current state** · All four ways in are built and work offline: quick log (with the [UX review fixes](archive/2026-12-20-quick-log-review-fixes.md)), [my programmes with suggested weights](archive/2026-12-20-my-programmes.md), the [programme library](archive/2026-12-20-programme-library.md) and the [workout finder](archive/2026-12-20-workout-finder.md). [Every kind of exercise](archive/2026-12-23-every-kind-of-exercise.md) can be logged: weights, machines, holds, carries and cardio. Moves can be paired as [supersets](archive/2026-12-23-supersets.md), and [Progress](archive/2026-12-23-progress-and-records.md) charts each exercise and calls out records. The [exercise guide](archive/2026-12-23-exercise-guide.md) covers all 184 catalogue exercises, as a draft until a coach has read it. On a phone, [alerts](archive/2026-12-23-alerts-and-reminders.md) say when rest ends with the screen locked. The first barbell lift gets [warm-up sets](archive/2026-12-23-warm-ups-and-programme-end.md), and a programme ends with a round-up. A [short first run, a spreadsheet export and a privacy page](archive/2026-12-23-first-run-export-and-privacy.md) finish the build-out. Nothing since stage 4 has been tried on a phone. The library programmes are unreviewed drafts. Gym is a working title.

**Next review** · Build a new APK and playtest it on Android in airplane mode: log a machine, a plank and a superset, lock the phone during a rest, then set up Foundations from the library and follow Up next for a few sessions. A qualified coach needs to read the programmes, the exercise guide and the warm-up steps. Every phase exit in the [build plan](changes/2026-12-19-build-plan.md) is still open.

- [Run and test the app](../../../apps/gym/app/README.md)
- [Original brief](reference/2026-12-19-product-spec.md) from 19 December 2026, preserved as supplied. The build plan tracks recommendations and unresolved decisions.
- [Blueprint design notes](reference/blueprint.md)
- [How product changes are tracked](../README.md)

<!-- docs:index -->

## Now

| Change | Status | Size | Summary |
| --- | --- | --- | --- |
| [Gym build plan](changes/2026-12-19-build-plan.md) | building | large | Build one editable offline session, then add personal programmes, a curated library and a workout finder in that order. |

## Playtests

| Document | Date | Summary |
| --- | --- | --- |
| [Gym Dev · Exercise search](playtests/2026-12-20.md) | 2026-12-20 | The main list already filters as you type, so the tester wants the extra suggestions above the field removed. |

## Research

| Document | Date | Summary |
| --- | --- | --- |
| [Gym UX review · Choosing a lift and logging a workout](research/2026-12-20-quick-log-ux/report.md) | 2026-12-20 | Use one list for exercise search, protect the entered weight during rep edits and distinguish skipped sets from logged work. |

## Reference

| Document | Date | Summary |
| --- | --- | --- |
| [Gym app product spec](reference/2026-12-19-product-spec.md) | 2026-12-19 |  |
| [Blueprint design notes](reference/blueprint.md) |  |  |

## Archive

| Change | Status | Date | Summary |
| --- | --- | --- | --- |
| [Stage 9 · Rest alerts and reminders with the phone locked](archive/2026-12-23-alerts-and-reminders.md) | built | 2026-12-23 | An optional alert when rest or a timed set ends with Gym off screen, reminders on chosen training days, and a switch that keeps the screen on during a workout. |
| [Stage 5 · Every kind of exercise](archive/2026-12-23-every-kind-of-exercise.md) | built | 2026-12-23 | Machines, cables, kettlebells and cardio join the list, sets are logged as weight, reps, time or weight and time, and a timer that survives a locked phone times holds. |
| [Stage 8 · Exercise guide](archive/2026-12-23-exercise-guide.md) | built | 2026-12-23 | Plain words on how to do every catalogue exercise, opened from the picker, the logger and Today, and marked as a draft until a qualified coach has read it. |
| [Stage 11 · First run, export and privacy](archive/2026-12-23-first-run-export-and-privacy.md) | built | 2026-12-23 | Three cards and three switches on a new phone, history as a spreadsheet, a privacy page, any past session repeated in one press, and Today, History and Settings tidied. |
| [Stage 7 · Progress and records](archive/2026-12-23-progress-and-records.md) | built | 2026-12-23 | A progress page with training days and sets by movement, a chart, records and past sessions for each exercise, and a call-out when a set breaks a record. |
| [Stage 6 · Supersets](archive/2026-12-23-supersets.md) | built | 2026-12-23 | Pair two to four neighbouring moves, alternate between them in the logger and rest once after the round, in a workout, a saved workout or a programme day. |
| [Stage 10 · Warm-ups and finishing a programme](archive/2026-12-23-warm-ups-and-programme-end.md) | built | 2026-12-23 | Suggested warm-up sets for the first barbell lift, a round-up with a clear choice when a programme ends, and a one-tap reason when a suggested weight is changed. |
| [Stage 1B–1D · Complete the quick-log workflow](archive/2026-12-20-complete-quick-log.md) | built | 2026-12-20 | Add rest and plate guidance, editable exercise plans, session completion, history, reusable workouts and local backup/restore. |
| [Stage 2 · My programmes and suggested weights](archive/2026-12-20-my-programmes.md) | built | 2026-12-20 | Build a programme, pick training days, follow a queue where a missed day waits, and get explained weight suggestions that are counted for the four-week review. |
| [Stage 3 · Programme library](archive/2026-12-20-programme-library.md) | built | 2026-12-20 | Six original draft programmes and a set-up that fits days, kit and known weights, previews week one and starts it. |
| [Stage 1A · Log one set and recover it](archive/2026-12-20-quick-log-first-set.md) | built | 2026-12-20 | Start a real workout, select a lift, record and correct actual sets, and resume the locally committed draft. |
| [Quick log · Fixes from the UX review](archive/2026-12-20-quick-log-review-fixes.md) | built | 2026-12-20 | One filtered exercise list with Enter to pick, a weight that survives rep edits, named skipped sets, visible errors, and notes and switches that save on leaving. |
| [Stage 4 · Workout finder](archive/2026-12-20-workout-finder.md) | built | 2026-12-20 | Level, goal, time, kit and focus rank single workouts and then programmes, relaxing time and then focus with a note, never equipment. |

<!-- /docs:index -->
