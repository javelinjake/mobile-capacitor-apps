# Gym build plan

Status: building
Size: large
Summary: Build one editable offline session, then add personal programmes, a curated library and a workout finder in that order.
Priority: 1

## Where to start

**Stages 1A–1D, 2, 3 and 4 are implemented** (20 December 2026): [first set](../archive/2026-12-20-quick-log-first-set.md), [complete quick log](../archive/2026-12-20-complete-quick-log.md), [fixes from the UX review](../archive/2026-12-20-quick-log-review-fixes.md), [my programmes and suggested weights](../archive/2026-12-20-my-programmes.md), [programme library](../archive/2026-12-20-programme-library.md) and [workout finder](../archive/2026-12-20-workout-finder.md). They were built ahead of the evidence each stage asks for, so every phase exit below is still open: a month of quick log, four weeks on a programme, a second person setting up a library programme and a timed finder run. Record each in a dated playtest.

The [original brief](../reference/2026-12-19-product-spec.md) and [five design references](../reference/blueprint.md) are the starting point. Everything below is open to review. Start each stage by agreeing the screen states and the example to try. End it with a working build, a short playtest and a decision to keep, revise or drop it. Record decisions here and file the dated playtest in the product folder. Promote a stage to its own change file if it needs multiple releases.

| Stage | What you can try | Evidence before moving on |
| --- | --- | --- |
| Base · present | Open a sample push day, inspect a first set and change vibration | Check the visual direction on a phone |
| 1A–1D · Quick log | Walk in without a plan and leave with an accurate record | A month using the app as the only log |
| 2A–2C · My programmes | Build a routine, miss a day and get a sensible next load | Four weeks on a self-built programme, generally accepting suggestions |
| 3 · Programme library | Choose and adapt a routine without help | Six reviewed programmes and an unaided setup by a second person |
| 4 · Workout finder | Get a suitable workout from a few answers | A new user reaches a usable workout in under one minute |
| 5–11 · Build-out | Log anything in a gym, pair moves, see progress, read how a lift is done and train with the phone locked | The checks in each stage record, on a real phone |
| Separate review after 3 | Decide whether accounts, sync or ads solve a real need | Agree privacy, offline behaviour and commercial rules before implementation |

## Initial base project (19 December 2026)

- React, TypeScript, Capacitor and an installable web build in `apps/gym/app`. The shared mobile shell handles safe areas and the keyboard. The DaisyUI theme uses grid paper, ink, rust and yellow. [Run it locally](../../../../apps/gym/app/README.md).
- The preview uses a fixed example, a Settings link instead of Plan and a Preview first set action. Only vibration is a working preference. There is no exercise database, timer, session logging, account, API, analytics or advertising.
- The slug `gym`, display name, barbell artwork and bundle ID are provisional. The app has development iOS and Android projects and deployment is disabled. Confirm identity before creating any store records.
- The original spec suggests Expo as an option. Keeping the existing stack lets this project use the monorepo's mobile UI, native wrappers, offline shell, tests and release process. Revisit only if a device test exposes a concrete gap.

## Design rules for every stage

1. Make the next action obvious. Show one main action within thumb reach and a short sentence saying what comes next. A returning user with a draft sees Resume first.
2. Make the common path one press. Prefill the last actual values and let a person log them immediately. Use steppers for small changes, direct entry for large jumps and a remembered Show the bar switch. Keep effort and notes optional.
3. Make changes safe. Show the actual set separately from its target. Let the user fix a slip immediately or later in History. Confirm removal of recorded work with the shared dialog. Never erase logged sets during a swap.
4. Keep the blueprint useful. Use the bar to show plates, the ruler for reps and the hatching for completed work. Never make someone decode a colour or drawing to understand a number.
5. Keep training available offline. No signup, forced onboarding, network wait or advert between opening the app and logging a set. Keep the active session safe during updates, lock screen, interruptions and restarts.

## Phase 1 · Quick log

### 1A. Log one set and get it back

**Implemented on 20 December 2026.** Physical-device acceptance remains to be verified.

**Screens** · Today, Exercise picker and Log a set. Use a small in-house sample covering a barbell, dumbbells and bodyweight. Leave catalogue expansion until the path works.

- Replace the sample as the default with the real empty state. Start empty workout opens the picker. Selecting an exercise creates or resumes a draft. Cancelling before selection leaves no empty session in History.
- Introduce versioned on-device storage and stable IDs for session, exercise occurrence and set. Make the local commit the success boundary. Save actual reps and kg separately from planned values. A double tap or retry must create one result. A failed save keeps the controls and input available.
- Start with a small storage interface and a transaction-capable implementation. Evaluate IndexedDB on web and the native WebViews against device persistence, migration and recovery tests. If native SQLite is needed, route it through `@ld/native` with the same contract. Decide before a month of real data accumulates.
- Keep the draft recoverable across a forced close. Prevent a PWA update from interrupting an active edit. Test low storage and a failed migration without resetting anyone's history.

**Try it** · With the app already installed, go offline. Select bench press, enter 8 × 40 kg and tap Log twice quickly. Force close, reopen and resume. There must be one set. Correct it to 7 reps and verify it again after relaunch. Repeat for a reps-only exercise. No request to a backend should be needed.

### 1B. Make the workout flow easy

**Implemented; device acceptance pending. See the completion notes for foreground-only rest feedback.**

**Screens** · Log a set, Rest, Move done and the first workout settings. Follow Flows 2–4.

- Prefill from the last comparable actual set. Allow a different load per set, extra sets, skipped sets and a change of target. Default rest to the illustrated 90 seconds until tested. Support ±15 seconds, start early, zero and a clear next action. Never auto-log a set.
- Remember bars, available plate pairs, rest length and Show the bar. Calculate a balanced load in exact increments. For a 20 kg bar at 40 kg show a 10 kg plate each side. When an exact load is impossible, explain the nearest achievable option before changing it. Keep manual logging possible.
- Store the rest deadline instead of decrementing a counter. Resolve the clock approach below before adding the timer. Use preference-aware feedback, allow silent rest and avoid duplicate alerts after adjustments or cancellation.
- Show the actual sets and next exercise with a concise bar change. Omit the comparison on first use. After the final move, offer a finish path or another exercise.

**Try it** · Log 8, 8 and 7 at 40 kg, lock the phone during rest, resume, adjust the next load, then do a bodyweight move. No keyboard should be needed after exercise selection. Check vibration off and reduced motion.

### 1C. Change the plan mid-session

**Implemented; device acceptance pending.**

**Screens** · Exercise picker, Session editor and Settings.

- Expand towards about 100 original exercises with stable IDs and common search aliases. Give recents and favourites priority. Add custom exercises with only name and equipment, allowing measurement and increments to be refined later.
- Use Plan to review the ordered session without losing the current set. Add, reorder, replace or remove moves. Provide accessible buttons alongside any drag gesture. Preserve completed work under its original exercise when swapping what remains.
- Use the shared docked search with suggestions above the keyboard. Test no matches, duplicate names, long names and 20 exercises. Keep the current position stable after a change.

**Try it** · A bench is busy. Move it down, replace another exercise after one set, then add a custom exercise. Resume with the right next move, previous results and rest state intact.

### 1D. Finish, correct and repeat

**Implemented; device acceptance pending.**

**Screens** · Finished, History and exercise progress, and Today with saved workouts. Follow Flow 5.

- Finish atomically and once. Summarise actual duration, sets, loads and optional note. Save as a workout copies reusable targets without timestamps, private notes or results. Repeating creates a new session. Never mutate the original.
- Show history by date and by exercise. Allow corrections, additions and confirmed deletion after finishing. Recalculate totals, comparisons and future defaults from the corrected history. Show missed or skipped sets separately from work performed.
- Provide a local backup and restore path before the month-long trial. Validate schema versions and duplicates, preview the effect and confirm any replacement. Explain what happens if this device's data is cleared.

**Try it** · Reproduce the sample in [the design notes](../reference/blueprint.md) and verify 12 sets, 44 minutes and 1,670 kg of external load. Correct the last bench set from 7 to 8 and verify 1,710 kg. Restore a backup and repeat the workout offline.

**Phase exit** · Use Quick log alone for a month. Record lost or duplicate sets, unnecessary taps, confusing labels and occasions that required typing. Fix data loss before relying on the app. Keep supersets and advanced cardio outside this phase.

## Phase 2 · My programmes and suggested weights

### 2A. Build and schedule

**Implemented; device acceptance and the four-week trial pending.** Decisions taken are in the [stage record](../archive/2026-12-20-my-programmes.md).

**Screens** · Programme builder, Schedule and Today.

- Build from blank, saved workout or history. Add library copy once Phase 3 exists. Reuse the picker and editor. Default each slot to 3 sets of 8–10, with a standard progression rule and no mandatory weight entry.
- Choose preferred weekdays. Show the next unfinished day as Up next. A missed day waits. Allow doing a day early, moving or swapping days and pausing. Bind completion to the specific scheduled occurrence. Prevent double advancement on a retry.
- Keep Start empty workout available. A quick log, cancelled draft or unrelated workout cannot advance the programme. Confirm how partial completion and editing a finished day affect scheduling.

**Try it** · Plan Monday, Wednesday and Friday. Miss Wednesday, quick-log on Thursday and resume Wednesday's work on Friday. Finish once and see the correct day follow it.

### 2B. Suggest realistic loads

**Implemented** with the starting behaviour below; see the [stage record](../archive/2026-12-20-my-programmes.md) for the choices on representative sets and the break boundary.

Use pure, independently tested rules shared by all session sources. Every suggestion carries its reason and remains editable. Begin with the brief's provisional rules.

| Decision | Starting behaviour |
| --- | --- |
| First load | Exercise history, then a supplied starting weight, then calibration. Start at the lightest available option if nothing is known. |
| Estimate | For suitable loaded sets, Epley estimate = load × (1 + reps / 30). Invert for target reps and round down to a feasible load. Keep the estimate separate from recorded work. |
| Next session | All sets at the top of the range earns one feasible step. Within range, repeat the load and aim for more reps. Two consecutive sessions below range trigger a 10% reduction. |
| Return after a break | At least 14 days away suggests a 10% reduction for the first session back. Propose one reduction when both conditions apply. |
| Next set | Over target and easy adds one step. Two or more short or too hard removes one. Otherwise hold. Show one short reason and learn from the actual result. |

**Try it** · Cover a 10 kg bar, a 20 kg bar, missing pairs, the minimum load, mixed loads, overrides, missing effort, a one-rep miss, two short sessions and the 13/14-day boundary. Keep reps-only and timed work out of the loaded estimate. Decide how to choose the representative set and handle incomplete sessions before enabling automatic changes.

### 2C. Review four weeks

**Counting implemented** on the programme screen. The trial itself is pending.

Run a self-built programme for four weeks. Count accepted, changed and skipped suggestions locally, excluding sets with no suggestion. Review the reasons for overrides, plate availability, missed days and the experience of returning after a gap. Aim for most suggestions accepted. Adjust the rules only after reviewing actual use.

## Phase 3 · Programme library

**Implemented as drafts; coach review and an unaided set-up by a second person pending.** [Stage record](../archive/2026-12-20-programme-library.md).

**Screens** · Library and programme detail, Programme setup. Reuse the builder, queue and weights engine.

- Write six original programmes across three experience levels and two to five training days per week. Cover full body, upper/lower and push/pull/legs. Assign authorship, version content and arrange a qualified coach review before public use.
- Pick a programme, choose the supported frequency and equipment, enter known weights or calibrate, preview week one and start. Offer same-pattern swaps compatible with available equipment. Flag a missing alternative. Support shorter days, lighter weeks, pause and re-entry.
- Keep a slot's identity on an allowed swap and track progression by the exercise actually used. Changing structure or rep ranges creates an editable personal copy. Preserve the original and existing sessions when library content changes.

**Phase exit** · Six programmes are available offline. A second person can set one up without help, swap for unavailable kit, complete a day and find their next day. Test that copying and editing leaves the original intact.

## Phase 4 · Workout finder

**Implemented; the timed run with a new user is pending.** [Stage record](../archive/2026-12-20-workout-finder.md).

**Screen** · Finder and profile. Rank existing workouts and programmes using shared tags.

- Ask for level, goal, 20/30/45/60 minutes, equipment and focus. Save previous answers locally. Make bodyweight optional and allow clearing it. Defer any bodyweight-based starting load or estimated contribution until a method has been reviewed. Keep calibration available.
- Show one-off workouts first, then programmes. Each result gives moves, time, equipment, Start now and Save. Break ties consistently. When no exact result exists, relax time first, then focus, and explain the change. Never relax equipment silently.
- Test exact, partial and empty results. Starting or saving must use the same session or workout path as earlier phases. Ensure changing finder answers cannot rewrite prior history.

**Phase exit** · Time a new user from opening Finder to a usable workout with the equipment they actually have. Aim for less than a minute without assistance or bodyweight entry.

## Phase 5 · Build-out

Asked for on 23 December 2026: build the app out in full before the evidence above is in. Each stage has its own record.

| Stage | Status |
| --- | --- |
| 5 · [Every kind of exercise](../archive/2026-12-23-every-kind-of-exercise.md) | Implemented |
| 6 · [Supersets](../archive/2026-12-23-supersets.md) | Implemented |
| 7 · [Progress and records](../archive/2026-12-23-progress-and-records.md) | Implemented |
| 8 · [Exercise guide](../archive/2026-12-23-exercise-guide.md) | Implemented. Text awaiting a qualified coach. |
| 9 · [Rest alerts and reminders with the phone locked](../archive/2026-12-23-alerts-and-reminders.md) | Implemented. Not yet tried on a phone. |
| 10 · [Warm-ups and finishing a programme](../archive/2026-12-23-warm-ups-and-programme-end.md) | Implemented. Warm-up steps awaiting a qualified coach. |
| 11 · [First run, export and privacy](../archive/2026-12-23-first-run-export-and-privacy.md) | Implemented. |

Left out on purpose: accounts, sync, ads, analytics, deployment, store identity, pounds, and any load worked out from bodyweight.

## Shared implementation decisions

Introduce each record only when needed. Use stable identifiers and versioned migrations. The nine records in the brief have these boundaries.

| Record | Responsibility |
| --- | --- |
| Exercise | Movement, equipment, measurement, bar and smallest step. Preserve a historical label if an exercise is renamed. |
| Session | Ordered exercise occurrences, origin, optional source occurrence ID, start/end and state. Snapshot the plan so later edits cannot rewrite it. |
| Set | Unique ID, exercise occurrence, planned target, actual reps, load or seconds, optional effort and completion. Only recorded work feeds history. |
| Workout and slot | A reusable undated template and its ordered prescriptions, allowed swaps, ranges and progression rules. |
| Programme and schedule | Authored days, variants, length and lighter weeks, separate from the user's weekdays, queue position and pauses. |
| Profile | Local training preferences, equipment, available plates, goals, optional level and bodyweight. |
| Strength estimate | Derived per exercise from eligible actual sets. Rebuild after corrections or deletion. |

**Time** · The repo normally uses the server clock. This app must work from a cold start with no server. Before 1B, agree a local clock boundary for offline personal timestamps and rest deadlines. Reuse the shared countdown and an injected test clock. No direct device clock calls in screens. Test backgrounding, relaunch, changes to the wall clock and time zones. Any future server-owned action must use authoritative server time and the response timestamp.

**Persistence** · Store training records locally, keeping transient UI state separate. For a future sync feature, use the existing outbox for durable writes, TanStack Query for server data and owner-scoped collections. No additional retry queue. Test account isolation, conflict resolution and deletion before enabling sync.

## Decisions to revisit together

| When | Recommendation and choice |
| --- | --- |
| Before 1A | Keep kg initially and support reps-only from the start. Confirm whether dumbbell weight is per hand and whether to include timed holds in the first trial. Suggest per hand with explicit labels. |
| Before 1B | Default the bar drawing on for barbells and remember dismissal. Pick the real gym's bars and plates. Confirm rest duration and optional background alerts. |
| Before 1C | Start with original exercises and common aliases. Consider a licensed list only if it improves coverage or quality. |
| Before 2 | Use a queue. Keep the proposed rules configurable. Agree partial-day completion, the usual rep target and which prior set to compare. **Built with:** a finished day with any logged set counts; the top-load sets are compared; ranges default to 8–10. Confirm after the four-week trial. |
| Before 3 | Confirm the six programmes, authors and reviewer. Review accessibility and storage recovery with someone new. **Six in-house drafts exist and are marked unreviewed on screen.** |
| After 3 | Keep Quick log ad-free. Evaluate optional accounts, sync and any scheduled-day ad model separately. Never use training data for ad targeting. Keep level, bodyweight and history on the phone under the current brief. Revisit privacy and obtain appropriate review before proposing any transfer. |
| Before release | Confirm the product name, bundle ID, artwork, markets, backup story, privacy information and support contact. No store, deployment or ad configuration is part of this proposal. |

## Verification for every stage

- Add focused unit tests, update the app's one to three smoke journeys and run the full local browser suite for changed journeys. Keep CI on the existing phone smoke configuration.
- Run `pnpm docs:index`, `pnpm review` and the app build. Include tooling tests for registry or tooling changes. Add a changeset for user-visible work. Run the native bundle and sync for device checks. Run local Lighthouse before a web release.
- Check small Android and iPhone screens, tablet, safe areas, keyboard, one-handed use, long names, larger text, screen reader labels, reduced motion, vibration off and a 20-move session. Test no signal, force close and retry. Record the device and result in a dated playtest.
