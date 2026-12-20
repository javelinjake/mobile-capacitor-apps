# Stage 1A · Log one set and recover it

Status: built
Size: medium
Summary: Start a real workout, select a lift, record and correct actual sets, and resume the locally committed draft.

## Implemented

- Today opens with no plan. Opening and leaving Exercise picker does not create data. Selecting a lift commits an active draft and a stable pending set ID.
- Twelve original exercise entries cover barbells, dumbbells and bodyweight. Names, equipment and aliases can be searched with the docked shared picker.
- A set records whole reps and exact integer grams (up to three decimal places in kg). Dumbbells are explicitly per hand. Reps default to eight for an unseen exercise, weight stays blank until entered. Subsequent sets use the last actual values for that exercise in this draft.
- The active draft can hold multiple moves and sets. A separate Next set action creates the next pending ID. The session can be resumed from Today, and a recorded set can be corrected from there or the logged set screen.
- `gym-training/workouts` holds one versioned `active-workout` document in IndexedDB. The shared `createAtomicIdbStorage` adapter commits read-modify-write transactions before returning. Unknown versions, malformed records and unavailable storage fail visibly without a memory fallback. Repeated logging for a pending ID resolves to the already committed set. Revision checks reject stale changes from another window.
- Personal workout timestamps come from a device clock at the repository boundary. The future rest timer will use an injected clock and stored deadlines. The PWA update prompt is deferred while selecting or editing a lift.
- Only committed results and the pending exercise/set identity survive relaunch. Unsubmitted rep/load edits are transient. Finishing, deleting, rearranging and saving workouts, rest countdowns, plate drawings and backup/restore remain in 1B–1D.

## Review

The tests use an injected serialized storage fixture for the controller and repository. They simulate retry, a failed transaction, corruption, different exercise types and correction. The shared adapter is tested for waiting on a commit and propagating failures. Browser tests exercise real IndexedDB when run in a supported browser. The production-only test verifies service worker reopening while offline. Actual native WebView persistence under force-close and OS storage pressure must still be checked before the month trial.

Validation on 20 December: Gym lint, type checks, 13 app tests, web/native bundles and Capacitor sync passed. The shared offline package passed 23 tests and its type check. Repository review reached other apps' tests but failed four date-dependent `mock-past.spec.ts` assertions in Undisclosed Fee; no changes were made to that app. The docs index was regenerated using the same index script via Node because the sandbox prevents the TSX CLI from opening its IPC socket. Production browser tests could not start because the sandbox prevents Vite listening on a local port. Actual mobile-device and browser acceptance remain outstanding.
