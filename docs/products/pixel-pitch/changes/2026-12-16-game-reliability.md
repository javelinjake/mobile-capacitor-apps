# Pixel Pitch reliability and match playback

Status: building
Size: large
Summary: Bind decisions to the displayed game state, protect cached saves and verify match playback and long-term progression.
Priority: 1

See the [review and delivery checklist](../research/2026-12-16-code-review.md) and [shared dependencies](../../platform/changes/2026-12-16-starter-reliability.md). Baseline 705b482b. Treat the following scenarios as regression tests to write before fixes.

## P1.3 — Confirm the pack the manager saw

[Pack decisions](../../../../apps/pixel-pitch/api/cms/actions/packs.ts) send positional choices. [The rule](../../../../apps/pixel-pitch/core/src/flow-packs.ts) validates their length and values against whichever pack is pending. Another device can replace it with one of the same length.

Submit packNo, ordered playerIds and decisions from the same reveal snapshot. Validate all three in core inside the locked club transaction and use the same contract in mock mode. Refresh and request a new decision on mismatch. Plan the client rollout so old clients cannot silently apply unbound choices.

Prove that a stale decision after resolving pack A and opening B on another device leaves B, cards, coins, collection and ledger untouched. Cover identical players in different packs, changed order, missing identity, bench limits, valid choices and lost-response retries.

## Before wider beta

### P2.1 — Protect club versions during rollback

The game action hook restores a complete earlier response after a failed optimistic change. Roll back only fields still owned by that mutation. Respect club identity and version, preserve later edits and resync on conflict. Test line-up, lock and shirt failures after a successful reward or poll. The latest balance, squad and careers must remain visible.

### P2.2 — Isolate favourite updates

The favourite hook restores snapshots of whole pages on error. Patch only the affected report across detail and list caches, coordinate pending state by ID and reconcile the server count. Test overlapping pins with one slot left, reversed response order, offline refusal, unpinning near retention and opening the same match from two screens.

### P2.3 — Distinguish removed and offline reports

A background refresh can leave cached data visible after a confirmed report-gone response. Remove the stale detail, refresh affected pages and show a route back to history. Keep previously loaded reports readable on transient failures. Test a warm cache, another device pruning an unpinned match, an offline restart and reconnection.

### P2.5 — Reconcile costly retries

Use the shared operation identity helper and the Gauntlet precedent. Audit training, pack opening and buying, friendlies, competition starts, transfers and premium spending individually. Record existing guards. After losing a committed response, retry the same intent with the original key or confirm current state before offering a new action. Test double taps, restart, changed offers and exhausted allowances. One intent must cause one charge, grant or attempt.

## Matchday follow-up

Persist a manager preference with Manual as the proposed default. Offer Off, Manual, Goals only, Key moments and All highlights. Define key moments from revealed events without spoiling the result. Keep deliberate playback available with reduced motion and suppress automatic clips. Verify the settled Gauntlet result links to highlights without extending a timed decision.

Extract commentary timing and transitions from MatchTextReplay into a playback controller. Represent the current beat, revealed moment IDs, replay, live hold and finish explicitly. Coordinate next, skip, open, close, hold, resume and finish with audio and focus. Preserve immediate Continue and server settlement.

Test a saved report arriving after the first goal, revision during playback, score-changing live chances, unavailable reports, skipping as autoplay opens and direct navigation to another fixture. Check no premature reveals, stale audio, repeated clips or lost decisions. Verify both manual and automatic modes on touch and keyboard.

## Maintainability and performance

- **P3.1 — Club persistence.** Separate squad writes, fixtures, revisions, report and career settlement, ledger, crew snapshots and version update. Keep one transaction, lock and authoritative version. Inject failures at each boundary and verify full rollback.
- **P3.2 — Save growth.** Measure stored JSON and network response bytes for new, 30-day, 90-day, one-year, three-year and five-year clubs. Break down careers, project editions, shirts, line-ups, collections, pending reports, competitions and milestones. Use measured growth to decide whether any data needs separate storage.
- **P3.3 — Historical compatibility.** Check in sanitised fixture reports for every supported schema and renderer version, including pinned matches. Run them after report or renderer changes. Preserve identities, snapshots, results and playback or offer a readable written fallback without blocking club access.
- **P3.4 — Mock and live parity.** Run the same seeded scenarios and controlled server times through both implementations. Compare pack signings, copies, coins, training, stars, skills, match scores, rewards, replay revisions, career corrections, favourites, retention, recruitment eligibility and limits, project completion and appearance, Gauntlet progression and pending state. Document intentional differences.
- **P3.5 — Device budgets.** Proposed targets are cached opening under one second on representative devices, 60 fps where supported and usable 30 fps on lower-powered Android. Measure repeated replay memory, network payloads, pending feedback and time to Continue with delayed reports. Record device, OS, build, run count and observed results on Android and iPhone. Investigate sustained memory growth or presentation blocking settlement.

Keep the [paid routes and rating follow-up](2026-12-15-paid-routes-what-is-left.md) open independently. Record each completed fix with tests, commit, changeset where relevant and updated reference notes.

## Where it stands (2026-12-16)

Built on main, each fix in its own commit with its tests: see the [delivery checklist](../research/2026-12-16-code-review.md) for commits and evidence. P1.3, P2.1, P2.2, P2.3, P2.5, the matchday follow-up, P3.1, P3.3 and P3.4 are done.

Still open before this can move to the archive:

- **P3.5 on real phones.** Targets, method and an emulated-phone baseline are in [device budgets](../reference/DEVICE-BUDGETS.md); the Android and iPhone rows need a person with the phones. Delayed-report timing needs the live api.
- **P3.2's decision.** The measurement is done ([save growth](../research/2026-12-16-save-growth/report.md)); pruning fixture rows is its own [proposal](2026-12-16-fixture-retention.md), waiting for a yes or no.
- **P3.4's remaining areas.** The parity scenario does not yet cover merging, skills, recruitment, projects, career corrections or the Gauntlet ([mock and live parity](../reference/MOCK-LIVE-PARITY.md)).
