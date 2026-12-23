# Stage 10 · Warm-ups and finishing a programme

Status: built
Size: large
Summary: Suggested warm-up sets for the first barbell lift, a round-up with a clear choice when a programme ends, and a one-tap reason when a suggested weight is changed.

## Warm-ups

- Offered once a workout, before the first set of the first barbell lift, when the weight is at least one and a half times the bar.
- Up to four steps: the empty bar for 8, then about half the weight for 5, 70% for 3 and 85% for 2. Each is a load the person's own plates can make, and repeats are left out.
- One line in the logger opens them in a sheet, so typing a weight never moves the form. Ticking them off is optional.
- They are stored apart from sets, so they never reach totals, records, charts or the weights engine. History shows them on their own line.
- The numbers live in `WARMUP` in `src/lib/workout/warmups.ts`. A coach has not reviewed them, and the sheet says so.

## Finishing a programme

- A programme now has a length in rounds, about one a week. Library programmes bring theirs; your own have no end until you set one under Schedule.
- After the last round, Today and the finished session link to a round-up: workouts, sets, hours, and each exercise from first session to last.
- Then four choices: go round again, choose another programme, keep going with no end, or nothing for now. Weights carry on from history in every case. Going round again and keeping going both put the programme back on Today, even when the round-up is opened later from Programmes.
- Programmes set up before this have no length, so nothing ends without warning.

## Why a suggestion was changed

After a set that did not follow its suggestion, the rest screen offers Too hard, Too easy, Kit not free and Off day. The set is already saved, so it can be ignored. The four-week review counts the answers. They do not change any suggestion.

## Decisions taken

- A superset opens its next move straight away, so it does not ask why mid-round.
- The round-up compares the first and last sessions and does not hide a drop.
