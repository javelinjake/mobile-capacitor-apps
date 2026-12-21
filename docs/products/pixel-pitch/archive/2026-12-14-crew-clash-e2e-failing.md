# Crew Clash e2e test fails

Status: built
Size: small
Summary: The test that plays a week against a house crew fails, with or without the Gauntlet, and was not caused by the recent work.
Priority: 11

## What

`app/tests/e2e/crews.spec.ts` line 80. After the test moves the clock past the reveal and reloads, the duel card should show "They play X. Kick-off at ...". It still shows "Their line-up is shown at 18:00, two hours before kick-off at 20:00".

## What is known

- It fails the same way at commit `995eaf7`, before the Gauntlet, Ready now and the Gauntlet goal, and with the Gauntlet switched off.
- Every other e2e test passed on the phone project on 14 December (91 passed, 1 failed, 2 skipped).
- The test sets the clock from the current date, so it may depend on the day it runs. Not diagnosed.
- CI runs only the smoke test, so this does not block a merge.

## Done when

The test passes on any day of the week, or the fault it found in the reveal is fixed.

## What was built (15 December 2026)

The [15 December review](../research/2026-12-15-main-review/report.md) found the cause: two clocks and the cache. The test moves the mock server's clock
by hours, but `useCrewClash` treats its answer as fresh for 30 seconds of browser time, and the query cache is saved on
the device, so even a reload showed the old duel. `useRefetchAt` skips a boundary already in the past.

- In mock data mode, `SessionScope` (`app/src/app/session-scope.tsx`) reads every query again when the mock clock moves
  (`MOCK_CLOCK_EVENT`, sent by `window.__pixelPitchClock.advance`, which the playtest tools use too) and after the
  saved cache is restored. Live builds are unchanged.
- The test's assertions are unchanged; `crews.spec.ts` passes (5 of 5).

Left: the review's separate check of a real elapsed change with the screen open, and a cached return straight across
18:00, in UK summer and winter time.
