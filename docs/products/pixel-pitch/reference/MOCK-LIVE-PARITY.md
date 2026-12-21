# Mock and live parity

The app's mock game (`app/src/features/game/api/*.mock.ts`) runs the same core rules in the browser that the api runs on the server. Development, Playwright, Lighthouse and the offline playtest build use it, so a difference between the two is a bug players never see in testing. Set up on 2026-12-16 for P3.4 of the game reliability change (2026-12-16-game-reliability).

## The parity scenario

One scenario runs through both, with the same steps, the same server times and the same expected results:

- mock: `app/tests/unit/mock-parity.spec.ts` (`pnpm --filter @ld/app-pixel-pitch test`)
- live: `api/tests/integration/parity.spec.ts` (`pnpm --filter @ld/api-pixel-pitch test:integration`)

Change both files together. Expected values come from core (`trainingCost`, `nextStandLevel`, the config) rather than being written down twice, except the one number neither can work out alone, `PARITY_NEXT_LEAGUE_MATCH`.

It covers today: founding, training (price, the training count, a repeat for the training seen refused `seen-changed`), an instant stand level (price, level, repeat refused), a refill on full energy refused, pinning and unpinning a saved match (count and limit from the server, a match not kept refused `report-gone`), a shelf pack (held across a second open, refused `pending-pack`; a pack named wrongly refused `pack-changed`; three signings counted as cards or copies), and catching up ten hours of league matches (the matches played, saved and listed newest first within the history kept).

Not in the scenario yet, and covered on each side separately: stars from merging, skills, Gauntlet progression and pending state, recruitment eligibility and limits, project completion and appearance, career corrections, replay revisions. Add a step to both files when one of these changes.

## Differences on purpose

| What | Mock | Live | Why |
| --- | --- | --- | --- |
| Seeds | The club's id only | The club's id and a server secret (`rollSecret` in `mutate-club.ts`) | A player must not predict a pack or match from what they have seen. Compare rules, never particular draws. |
| Purchases | A pretend purchase is granted at once | Granted only for a store receipt the server has checked (the purchases ledger) | The playtest build has no store. |
| Ads | A pretend ad pays at once | Paid only after the ad network's signed callback | The playtest build has no ad network. |
| Time | The device clock plus the playtest offset (`__pixelPitchClock`) | The server clock (`x-debug-now` only in tests) | Playtests skip ahead; players cannot. |
| Idempotency | Every call is applied | Keys replayed for 7 days (`defineAction`) | The mock has no network to lose an answer on. |
| Crews and walls | One device's pretend crew | Shared between members | No other players offline. |
