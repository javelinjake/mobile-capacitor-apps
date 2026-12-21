# Gym app product spec

Dec 19, 2026 · @Jacob Lewis

The app is one workout logger with four ways in: quick log, your own programs, a library of ready-made programs, and a workout finder. All four end in the same editable session and share one weights engine, so they are built in that order, each on top of the last.

## At a glance

*Diagram: Four ways in, one session, one weights engine (four modes · one session · one weights engine)*

Each mode is a different way to fill a session. Logged sets go into history, and the weights engine reads history to suggest the next weight and reps.

## Principles

Five rules hold in every mode, and they are what keeps the app feeling editable.

- **Everything can be changed** before, during and after a session. A plan is a suggestion until a set is logged.
- **The session is the unit.** Every mode produces a session, and history records only what was actually done.
- **Suggestions never block.** Any suggested weight or rep count is overridden in one tap, and the override is what the app learns from.
- **It works with no signal.** All data lives on the phone first.
- **Weights are real.** Loads are in kg and rounded to steps the gym’s plates allow.

## Shared core

Nine kinds of record cover all four modes. Getting these right in phase 1 is what lets the later modes be added without rework.

| Record | What it holds | Used by |
| --- | --- | --- |
| Exercise | Name, movement pattern (push, pull, squat, hinge, carry, core), equipment, bar weight, smallest weight step, how it is measured (weight and reps, reps only, or time) | All modes |
| Session | Date, start and end time, exercises in order, where it came from (quick log, program day or finder) | All modes |
| Set | Exercise, weight, reps, how it felt (easy, just right, too hard), and what was planned | All modes |
| Workout | A reusable list of slots with no dates | Quick log (saved), finder |
| Slot | Movement pattern, default exercise, allowed swaps, sets, rep range, progression rule | Programs, library, finder |
| Program | Ordered days, each one a workout; length in weeks; variants by days per week | My programs, library |
| Schedule | Preferred weekdays and which program day is up next | My programs, library |
| Profile | Level, goal, bodyweight, equipment, days available, plates available | Library, finder, weights engine |
| Strength estimate | Per exercise: estimated one-rep max, updated after each session | Weights engine |

A program built by hand and a program from the library are the same record. The only difference is who wrote it.

## Mode 1: Quick log

Quick log is for walking in and doing whatever exercises you feel like, with nothing planned. It is the first thing built and the base every other mode logs through.

**Flow**

1. Tap “Start empty workout” on Today.
2. Add an exercise by searching its name, or pick from recents and favourites.
3. The sets pre-fill with the weight and reps from the last time that exercise was done.
4. Log, rest, repeat. Exercises can be added, removed, reordered or swapped at any point.
5. Finish. The app offers “Save as a workout” so the session can be reused.

**Requirements**

- Any set can be edited or deleted after the session, from History.
- A custom exercise takes two fields to add: name and equipment.
- The bar drawing sits behind the “Show the bar” switch, and the app remembers each person’s choice.
- History shows each exercise’s past sessions, so progress is visible without a program.

**Out of scope for the first version:** supersets, and cardio beyond a simple timer.

**Done when** a full unplanned session can be logged with no typing beyond the exercise search.

## Mode 2: My programs

My programs lets a person build their own training program, schedule it, and have the app work out the weights. It adds two things to quick log: a builder and a schedule.

**Building a program**

- A program is a list of days. A day is a list of slots. A slot is an exercise with sets and a rep range, such as 3 sets of 8 to 10.
- There are three ways to start: from blank, from a saved workout or past session, or by copying a library program.
- The day builder reuses the quick-log exercise picker. The only new fields are sets and rep range.
- Defaults do most of the work: a new slot starts at 3 sets of 8 to 10 with the standard progression rule, so a day can be built by picking exercises alone.
- No weights are typed in while building. The weights engine supplies them.

**Scheduling**

- The person picks the weekdays they train.
- Program days run as a queue: the next unfinished day is always “up next” on Today.
- A missed day waits in the queue. Nothing is skipped, and the later days move back.
- Any day can be done early, moved or swapped with another from Today.
- A quick-log session can still be done on any day without disturbing the queue.

**Done when** a self-built program runs for four weeks with its suggested weights accepted most of the time.

## Weights engine

The weights engine picks a starting weight, moves it on between sessions, and adjusts within a session. It is plain rules, with no AI, so every suggestion can show its reason. The numbers below are starting values to tune in use.

**Starting weight**

For each exercise the engine uses the first of these that exists:

1. History for that exercise.
2. A weight the person types in during setup.
3. A calibration session: start light and add weight set by set until one feels “just right”.
4. With nothing to go on, the empty bar or lightest option, then calibration.

**Strength estimate**

Each logged set updates an estimated one-rep max for that exercise, using the Epley formula:

```latex
\text{estimated 1RM} = \text{weight} \times \left(1 + \frac{\text{reps}}{30}\right)
```

The target weight for a rep range is worked back from that estimate and rounded down to the nearest load the plates allow.

**Between sessions**

| What happened last time | Next time |
| --- | --- |
| Every set reached the top of the rep range | Add the smallest step (2.5 kg on a bar) |
| Sets landed inside the range | Same weight, aim for more reps |
| Sets fell below the range two sessions running | Drop the weight by 10% |
| 14 days or more since that exercise | Drop by 10% for the first session back |

**During a session**

- After each set the engine compares the reps done with the target, and reads the “how did it feel” answer.
- Over target and “easy”: the next set is pre-filled one step heavier.
- Two or more reps short, or “too hard”: the next set is pre-filled one step lighter.
- Each change shows one line of why, such as “2 reps over target last set”.
- If the person overrides a suggestion, the engine uses what they actually lifted.

## Mode 3: Program library

The library holds ready-made programs that a person picks and fits to their own weights and available days. Each program fixes its structure and leaves the rest to fit the person.

| Part | Fixed by the program | Fitted to the person |
| --- | --- | --- |
| Structure | The days, their order, and the movement patterns in each | Which weekdays they fall on |
| Exercises | A default exercise for each slot | Swaps within the same movement pattern and available equipment |
| Volume | Sets and rep ranges | A trimmed version of a day when time is short |
| Load | The progression rule | The actual weights, from the weights engine |
| Length | Number of weeks, and any lighter weeks | Pauses, and re-entry after a break |

**Setup flow**

1. Choose a program.
2. Say how many days a week are available. The program loads its variant for that number.
3. Say what equipment is available. Slots that need missing equipment swap to an allowed alternative.
4. Enter known weights, or choose to calibrate in the first week.
5. Preview the first week, adjust, and start.

**Rules that keep it “the program”**

- A swap keeps the slot. The program records it and progresses the new exercise by itself.
- Bigger edits, such as adding a day or changing rep ranges, turn it into a copy under My programs. The original stays intact in the library.
- Missed sessions follow the same queue as My programs.

**Content**

- Launch with a small set of about six programs covering 2 to 5 days a week and three levels.
- Programs are written in-house on generic structures (full body, upper and lower, push, pull and legs). Named commercial programs are not copied.

**Done when** six programs are live and someone other than the builder completes setup unaided.

## Mode 4: Workout finder

The finder returns workouts and programs that match a few facts about the person. It is a search over the same workouts and programs the other modes use, so it adds tags and a form, not new content types.

| Input | Choices |
| --- | --- |
| Level | New to the gym, some experience, experienced |
| Goal | Strength, muscle, general fitness |
| Time | 20, 30, 45 or 60 minutes |
| Equipment | Full gym, dumbbells only, bodyweight only |
| Focus | Full body, upper, lower, push, pull, core |
| Bodyweight | Optional, in kg |

**How it works**

- Every workout and program carries the same tags as the form, and the search filters and ranks by rule.
- Single workouts are listed first, programs second. Each result shows its moves, time and equipment, with “Start now” and “Save”.
- When nothing matches exactly, the search relaxes time first, then focus, and says what it relaxed.
- The answers are saved to the profile, so the form is pre-filled next time.

**What bodyweight is used for**

- Picking a cautious starting weight when there is no history, always rounded down. Calibration then corrects it.
- Working out the load on bodyweight exercises such as push-ups and dips.

**Privacy**

- Level, bodyweight and training history stay on the phone and are never used to target ads.

**Done when** a new user gets a usable workout in under a minute.

## Screens

Five of the fourteen screens are already designed, as the blueprint flow on the [design canvas](https://claude.ai/artifact/KyKT6WQwtbozP3Rz1cwhUr). The other nine are new.

| Screen | Needed from | Status |
| --- | --- | --- |
| Today | Phase 1 | Designed (Flow 1). Add “Start empty workout” and “Up next” |
| Log a set | Phase 1 | Designed (Flow 2) |
| Rest | Phase 1 | Designed (Flow 3) |
| Move done | Phase 1 | Designed (Flow 4) |
| Finished | Phase 1 | Designed (Flow 5). Add “Save as a workout” |
| Exercise picker | Phase 1 | New |
| Session editor (reorder, swap, remove) | Phase 1 | New |
| History and exercise progress | Phase 1 | New |
| Settings (plates, bar drawing, rest length) | Phase 1 | New |
| Program builder | Phase 2 | New |
| Schedule | Phase 2 | New |
| Library and program detail | Phase 3 | New |
| Program setup | Phase 3 | New |
| Finder and profile | Phase 4 | New |

## Build order

The four modes are built as four phases, each usable by itself. Phases 1 and 2 serve one person; phases 3 and 4 are where other people arrive.

| Phase | Adds | Done when |
| --- | --- | --- |
| 1. Quick log | Exercise list, sessions, sets, rest timer, history, saved workouts | A month of training is logged in the app alone |
| 2. My programs | Program builder, schedule queue, weights engine | A self-built program runs four weeks on suggested weights |
| 3. Program library | Program content, setup flow, swaps | Six programs are live and a second person completes setup unaided |
| 4. Workout finder | Tags, profile, search | A new user gets a usable workout in under a minute |

Accounts, sync between devices and the [shared ad system](https://claude.ai/artifact/6N1dFrSTEQP1Eu75ZHxLNx) come after phase 3, once there are other users to serve.

## Open decisions

- [ ] **Platform.** React Native with Expo and an on-device SQLite database is the suggested route: one TypeScript codebase for both stores, and it works offline.
- [ ] **Schedule model.** This spec assumes a queue (“up next”). The alternative is fixed calendar dates, which is simpler to show but breaks when a day is missed.
- [ ] **Ads on unplanned days.** The morning ad unlock is tied to a scheduled workout day, and quick log has no schedule. Either show the ad on first open that day, or leave quick log ad-free.
- [ ] **Who writes and checks the library programs.** A review by a qualified coach before launch is worth pricing in.
- [ ] **Accounts and sync.** Bodyweight and training data can count as health data under UK GDPR, so check the consent needed before any of it leaves the phone.
- [ ] **Exercise list.** Write a starter list of about 100 exercises in-house, or license an existing one.
- [ ] **Scope of exercise types.** Whether timed holds, cardio and supersets come into a later version.
- [ ] **Units.** Kilograms only, or pounds as well.
- [ ] **Engine numbers.** Confirm the step sizes, the 10% drops and the 14-day rule after phase 2 has been used for a month.
