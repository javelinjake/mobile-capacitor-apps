# Stage 7 · Progress and records

Status: built
Size: large
Summary: A progress page with training days and sets by movement, a chart, records and past sessions for each exercise, and a call-out when a set breaks a record.

## Screens

| Screen | Shows |
| --- | --- |
| Progress | Training days for the last eight weeks, sets by movement for the week you pick, and every exercise you have done |
| Exercise progress | A chart, standing records and past sessions. Also reached from History when it is filtered by exercise. |
| Logger, Finish and History | "A new record" when it happens, a mark on the set, and what the old record was |

## Rules

- The chart shows the estimated max for weight and reps, most reps for bodyweight work and longest time for holds, carries and cardio. A lift only ever done for more than 12 reps shows its heaviest weight.
- Each exercise has up to two records: the measure on its chart, and its heaviest or most added weight.
- A record has to beat every finished session before it. The first session sets a mark and an equal set is not a record.
- Records are worked out from history every time and never stored. Correcting or deleting a set puts them right.
- Weeks start on Monday on this phone's calendar. A quiet week stays in the chart.

## The chart

Plain HTML and one line, with no chart library. Touching it moves the readout to the nearest session. It has a spoken summary, and every session is listed in words below it. The 3 months and 1 year buttons only appear when they would leave something out.

## Decisions taken

- The estimated max is labelled a guide and not a weight to try.
- No streaks, goals or targets for days a week. A missed week is shown and not commented on.
