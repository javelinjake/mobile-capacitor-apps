# Stage 2 · My programmes and suggested weights

Status: built
Size: large
Summary: Build a programme, pick training days, follow a queue where a missed day waits, and get explained weight suggestions that are counted for the four-week review.

## 2A · Build and schedule

- Programmes start from blank, a saved workout or a past session (Programmes screen), or from the library (stage 3). The day builder reuses the exercise picker; a new slot is 3 sets of 8–10 and no weight is typed.
- A programme stores its days, weekday hints, a queue of the days left this round, the round number, pause and lighter weeks. Up next is the first day in the queue. Weekdays are only a hint ("Planned Friday"): a missed day waits and nothing is skipped.
- Any day can be done next ("Do Day C next"), which also covers doing a day early and swapping two days. A shorter session takes the first four moves with one set fewer each (never under two).
- A session started for a programme day records the programme, day and round. Only finishing that session removes the day from the queue, in the same transaction as the finish. A quick log, a saved workout, a finder workout or a discarded draft never advances it. When the queue empties the next round starts.
- **Decisions taken** (revisit in the four-week review): a partly completed day counts as done once it is finished with at least one logged set. Editing or deleting a finished session in History does not change the queue. Removing a day mid-round takes it out of the queue; adding one puts it at the end of this round.
- Library programmes keep their structure. Days, sets and reps change only after "Make my own copy", which keeps the schedule and history and leaves the library version as written.

## 2B · Suggested weights

`src/lib/workout/engine.ts` holds pure rules, with every number in `ENGINE` and the clock passed in.

| Situation | Suggestion |
| --- | --- |
| No history | A typed starting weight, rounded down to a load the plates make; otherwise the lightest option and "start light and add weight each set". Bodyweight starts at the bottom of the range. |
| Every working set at the top of the range | One feasible step heavier (the next load the bar and available plate pairs make, or the next dumbbell). |
| Inside the range | Same weight, one more rep than the lowest set. |
| Below the range once | Same weight, aim for the bottom of the range. |
| Below the range two sessions running, or 14 days or more since that exercise | About 10% lighter, rounded down, once even when both apply. |
| Last time's reps far outside a new range | Load worked back from the Epley estimate (load × (1 + reps / 30)) for the top of the range, rounded down. |
| Lighter week | A further 10% off. |
| Next set, over target and easy | One step heavier. Two or more reps short, or too hard: one step lighter. Otherwise hold. Built on what was actually lifted. |

**Decisions taken:** the representative sets are the sets at the session's top load. The break is counted from that session's start. Reps-only work is never in the estimate. How it felt is optional (Easy, Just right, Too hard) and missing means hold. Dumbbells step by a setting (2.5 kg per hand by default).

## 2C · The four-week review

Each set logged from a suggestion stores the suggestion. The programme screen counts taken, changed and skipped suggestions over the last 28 days, on the device. Reasons for overrides are not asked for yet; collect them in the dated playtest notes.

## Verification

Unit tests cover the 10 kg and 20 kg bars, missing plate pairs, the minimum load, mixed loads, an override, missing effort, a one-rep miss, two short sessions, the 13/14-day boundary and the plan's Monday, Wednesday and Friday scenario (`tests/unit/engine.spec.ts`, `tests/unit/programmes.spec.ts`).
