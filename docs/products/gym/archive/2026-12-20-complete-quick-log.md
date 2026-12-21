# Stage 1B–1D · Complete the quick-log workflow

Status: built
Size: large
Summary: Add rest and plate guidance, editable exercise plans, session completion, history, reusable workouts and local backup/restore.

## Implementation

- 1B: rest uses a persisted device-time deadline, default 90 seconds, with ±15 seconds and early start. A shared countdown is rendered against the local clock because sessions work without a server. Vibration on completion is preference-aware while the app is open. No background alarm or scheduled notifications yet. Load guidance uses exact grams, selected bar weight and a bounded plate-pair inventory; impossible loads offer a nearest achievable total without silently changing the record. The selected bar is a device-wide preference. Comparisons use peak external load against the last comparable session, not a strength estimate.
- 1C: 105 original exercise entries, search aliases, favourites and recents, custom exercises, ordered plan with accessible move controls, targets, extra and skipped sets. Replacing a recorded move preserves its sets in the original exercise occurrence; only remaining targets transfer. Reordering alone preserves the active occurrence and rest deadline. Switching exercise ends that rest. Unsubmitted input edits are not saved.
- 1D: finishing atomically moves the active record to History in the same versioned library transaction. History supports exercise filtering, set corrections, additions and confirmed deletion; external load is calculated from actual values (dumbbells per hand × two; bodyweight contributes zero). Session notes and saved workouts are separate. A saved workout can be repeated as a fresh draft with copied targets. Backup is exported through the shared native file export; restore validates its version and IDs, previews counts and explicitly confirms full replacement. No cloud accounts, sync or analytics.
- The previous version 1 active draft is migrated on read and persisted as a version 2 library on the next successful write. All training data stays in one IndexedDB transaction. Revisions prevent overwriting a newer transaction from another window. Draft and finished identifiers remain distinct.

## Acceptance

Automated tests cover the 12-set 44-minute sample and its 1,670 kg external load, correction to 1,710 kg, duplicate finish prevention, backup validation and repeat, rest adjustment, plan reorder and preserved old work on replacement. Real browser and Android device acceptance remain required before relying on Gym as the only workout record for a month. The app supports rep-based barbell, dumbbell and bodyweight logging only; timed exercise, cardio and progression are future stages.

## Verification and Android playtest build

Gym's 17 unit/component tests, lint, type checks, architecture check, web/native asset builds and Android Capacitor sync passed. Repository review completed 151/151 tasks after running the docs index verification with Node's TSX import instead of the socket-opening TSX CLI. All 162 tooling tests passed. The full production browser suite was attempted but Vite could not bind a local port in the managed environment.

The main checkout is on `main` at `292ab4bb` plus the uncommitted Gym implementation. No API/mock data mode is needed for this device-only app. Android application ID is `uk.co.lewisdigital.gym.dev`. Normal Gradle assembly was blocked by the sandbox denying access to the Gradle wrapper lock; a separate writable cache also failed because Gradle could not open its file-lock service socket. No APK was created or copied to Drive. The app-local `apps/gym/app/scripts/build-playtest.sh` runs the standard offline development build and debug assembly from a normal terminal, then copies the APK to `playtest/gym-playtest.apk` and the Drive playtest folder if available. The script was syntax-checked, not successfully executed end-to-end.
