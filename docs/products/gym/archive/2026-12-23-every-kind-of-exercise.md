# Stage 5 · Every kind of exercise

Status: built
Size: large
Summary: Machines, cables, kettlebells and cardio join the list, sets are logged as weight, reps, time or weight and time, and a timer that survives a locked phone times holds.

## What changed

| Area | Now |
| --- | --- |
| Equipment | Barbell, dumbbells, machine, cable, kettlebell, bodyweight and cardio. The picker has a filter for each. |
| Measurement | Its own field, no longer implied by equipment: weight and reps, reps only, time, or weight and time. |
| Added weight | Pull-ups, dips and other reps-only bodyweight moves take an optional added weight. |
| Exercises | 184, up from 105. The first 105 keep their ids and names. Each says its movement pattern rather than leaving it to a guess from the name. |
| Settings | Weight jumps for machine stacks (5 kg), cables (2.5 kg) and kettlebells (4 kg), beside the dumbbell jump. |
| Library | A seventh draft programme, Machines and cables, and four more single workouts. |

## The timer

- It stores when the set started, never a count, so a locked phone, a closed app and a reload do not stop it.
- Holds and carries get 5 seconds to get into position. Cardio starts at once.
- Stopping puts the time in the form, where it can be corrected before it is logged. The timer never logs a set by itself.

## Rules

- A range is one pair of numbers in the exercise's own unit, reps or seconds.
- Only weight and reps feed the strength estimate. Added weight on a pull-up, holds, carries and cardio never do.
- A timed slot aims a little longer each time, 5 seconds for a hold and a minute for cardio, up to the top of the range. At the top a carry goes one step heavier; a hold or cardio stays there, with a note to try something harder.
- External load counts both hands for a pair and one for a single dumbbell or kettlebell. Timed work is totalled as time.

## Stored data

The library is now version 4. Versions 1 to 3 open and convert on the way in, and version 2 and 3 backups still restore. The tests open files written by the older code.

Dumbbell sets already in history keep the "per hand, times two" meaning they were logged with. Plans take the new meaning, so a goblet squat is one dumbbell from now on.

## Decisions taken

- Assisted pull-ups and dips are reps only. The assistance weight is not a load and would read backwards in totals.
- A custom exercise still asks for a name and equipment. How it is logged is filled in from those and can be changed.
- Replacing a move mid-session keeps its reps or time, never its weight.
- The library programmes moved to version 2 because their allowed swaps now include machines and cables. Copies already set up are untouched.

## Not verified

The timer has been checked in a browser with a reload, not on a locked phone. The new programme and workouts are drafts and no coach has reviewed them.
