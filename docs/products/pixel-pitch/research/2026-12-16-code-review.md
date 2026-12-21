# Pixel Pitch and starter code review — 16 December 2026

Reviewed main at `705b482b`. The earlier offline APK used `c5a35358`. The intervening changes included replay availability before a live chance, stopping commentary sounds after skip, onboarding, Gauntlet help, quest guidance and named player offers.

## Assessment

Keep the app, pure core and transactional API split. Preserve the existing simulation, 99 cap, 2.5D renderer, owner-scoped reports and per-user query clients. Keep shared native access, offline storage, authentication and payments in packages. Extract controls only when another product can use them. Football choreography, balance and progression belong in Pixel Pitch.

The main risks are interrupted or competing operations affecting payments, pack choices, account ownership and cached results. Prioritise these before wider release. Findings are based on source inspection. The review's 144 automated tasks passed, 122 from cache. That run did not establish production build, Postgres integration, full browser, payment sandbox, device, performance or economy results.

Live commentary offers manual and optional automatic playback of revealed supported moments. It pauses for clips and protects pending decisions. Timed Gauntlet commentary does not receive a saved report during play. Preserve that timing and check access to settled highlights.

## Delivery checklist

Use the [Pixel Pitch proposal](../changes/2026-12-16-game-reliability.md) and [shared starter proposal](../../platform/changes/2026-12-16-starter-reliability.md) for scenarios and acceptance criteria. Check items only after implementation and verification. Record the commit and evidence beside each completed item. Keep fixes independently reviewable.

### Before real payments or wider access

- [x] 1. P1.3 Bind pack decisions to the displayed pack. 6a362de6: decisions name the pack number and players shown; a stale or reordered pack is refused `pack-changed` with nothing written (api `packs.spec`, core `flow-packs.spec`, app `game-mock.spec`, the parity scenario).
- [x] 2. P1.1 Apply purchase grants, refunds and reversals once per valid transition. 3ad6aa24 (+ d7f7827d lint): a purchases ledger claims each store transaction once inside the grant's transaction; Pixel Pitch `purchase-races.spec` on Postgres (two events for one transaction together, one event twice, later events and renewals, racing refunds and reversal, refund before payment, sandbox apart from production, late expiries), `@ld/backend` `purchase-ledger` and `revenuecat` unit tests, purchase specs in all three apis.
- [x] 3. P1.2 Refuse sandbox effects before entitlement writes. 3ad6aa24: the environment policy runs before any entitlement or product callback; refused grants, renewals and refunds leave balances, Pass and entitlements unchanged (integration tests).
- [x] 4. P1.4 Protect queued operations during account changes. f10f1f64: one shared flush, disposal and owner checked before every dispatch, guest writes surfaced before linking (`@ld/offline` `outbox.spec`: overlapping flushes, disposal, sign-out, offline, failed writes; template `account-switch.spec`).

### Before broader beta

- [x] 5. P2.1 Preserve newer club state on failed optimistic edits. aeff8215: `rollbackOwned` in `@ld/utils` undoes only fields the failed edit still owns (`rollback-owned.spec`, app `game-action-rollback.spec`).
- [x] 6. P2.2 Isolate concurrent favourite mutations. 9a2ce95b: per-report mutation key and pending state, revert only where still showing (`favourite.spec`, 5 tests).
- [x] 7. P2.3 Clear confirmed removed reports while retaining offline access. 4b5d0e92: `report-gone` removes the match from cached pages; offline keeps the cached copy with Try again (`report-gone.spec`, 6 tests).
- [x] 8. P2.4 Verify guest migration, key conflicts and entitlement validity. 6f50b019: one transaction with `assertBulk`, clashing idempotency keys dropped, the stronger entitlement kept (`guest-link.spec` on Postgres).
- [x] 9. P2.5 Share retry identity and verify costly actions. 0a15f608 (`createOperations` in `@ld/api-client`, `sendOnce` in the app) and 8ede6e5b (costly actions name what the manager saw, `seen-changed`): `operations.spec`, `send-once.spec`, core `seen.spec`, api `lost-answers.spec`; audit in [costly actions](../reference/COSTLY-ACTIONS.md).

### Follow-up engineering

- [x] 10. Extract playback coordination, persist replay preferences and test delayed reports. 4d117bea: `lib/playback.ts` and `use-match-playback.ts`; a kept setting (Off, Manual by default, Goals only, Key moments, All highlights) in Settings and beside the match; `playback.spec` (16 tests: no early reveal, a report arriving or revised keeps the place, skip closes a clip, another fixture resets, reduced motion); `in-match-replay` and app e2e on the phone. The settled Gauntlet result already linked to its highlights and stops auto-play rather than extending the timed window (unchanged).
- [x] 11. P3.3 and P3.4 Test historical reports and mock/live parity. accdb669: saved reports of each version checked in (`tests/fixtures/reports`) and opened by `report-history.spec` (33 tests), a newer report falls back to its written report; one parity scenario on the mock and the live api; differences on purpose in [mock and live parity](../reference/MOCK-LIVE-PARITY.md). Gauntlet, merging, skills, recruitment, projects and career corrections are not in the parity scenario yet (listed there).
- [x] 12. P3.2 and P3.5 Measure save growth and device performance. 88c4c47e: [save growth](2026-12-16-save-growth/report.md) new to five years (the club row stays small; fixture rows grow without limit, [retention proposed](../changes/2026-12-16-fixture-retention.md)); [device budgets](../reference/DEVICE-BUDGETS.md) with an emulated-phone measurement. **Not done:** the Android and iPhone device runs, which need a person and the phones.
- [x] 13. Extend shared regression coverage, architecture checks and app release checklists. ed5aa785: live builds fail if they hold development code (`devOnly`, which found and removed the mock's playtest hooks from Pixel Pitch's live build); the architecture check fails unchecked bulk writes (found and fixed six); dated `health/` checks with a template. Shared scenarios on Postgres: see the [starter change](../../platform/changes/2026-12-16-starter-reliability.md) for what is covered and what is not.
- [x] 14. P3.1 Separate club persistence responsibilities under one transaction. 3aacf1ed: `cms/game/persist/` (squad, fixtures, reports and careers, ledger, club row; snapshots as before), all on the action's `req`; `save-rollback.spec` fails each step after its writes and finds nothing left (6 tests).
