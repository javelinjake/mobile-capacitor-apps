# Tap to race: a conventional clicker, polished for its first ten minutes

Status: building
Size: large
Summary: Tapping the race earns coins, coins buy four upgrades and three new tracks, nothing is shown before it can be used, and the first ten minutes always have something close to buy.
Priority: 1

Branch: `feat/skirting-board-gp`. Comes from the [first playtest](../playtests/2026-12-16.md).

## The game now

One screen: the coins on top, the race in the middle, and what the coins buy underneath. No tabs and no menus but Settings.

- **Tap anywhere on the race for coins.** Each finger pays as it lands. One tap in 20 is lucky and pays ten times over.
- **Turbo.** Forty taps fill it. It sets itself off and every car runs three times as fast for 8 seconds.
- **The cars earn on their own** every lap, with the app open or closed (up to 24 hours).
- **Four upgrades:** Motors (faster laps), Tap power, New car, Sponsors (lap pay). Tap power and Sponsors double at levels
  10, 25, 40, 60, 80 and 90. Each appears when the player can nearly afford it, in a place kept for it, so nothing moves.
- **Three tracks to build:** the flyover, under the desk and the hallway. Each doubles all pay, holds more cars and adds a
  crew that taps for the player. The player presses the button, so a track never changes by surprise.
- **A loose battery** rolls across the race about once a minute. Catch it for a bonus.
- **Sound**, made by the game (no audio files), with a switch in Settings.

Every number is in `apps/skirting-board-gp/core/src/balance.ts`.

## The first ten minutes, simulated

`pnpm --filter @ld/skirting-board-gp-core pacing`. Limits on these are tests (`core/tests/pacing.spec.ts`).

| Player | Flyover | Under the desk | Hallway | Purchases in 10 min | Longest wait for one |
| --- | --- | --- | --- | --- | --- |
| Steady, 5 taps a second | 1:21 | 4:01 | 7:37 | 96 | 22 s |
| Steady, never saves up | 1:21 | 5:19 | 9:38 | 90 | 24 s |
| Gentle, 2.5 taps a second | 2:09 | 6:14 | 10:57 | 83 | 33 s |
| Fast, 9 taps a second | 0:57 | 2:50 | 5:42 | 105 | 22 s |

These are model times for a pretend player, not evidence that anyone enjoys it. The phone decides that.

## What the specifications asked for that this does differently

The [master specification](../../platform/reference/LEWIS-GAMES-MASTER-SPEC.md) arrived the same day. How it applies is in
[what the master specification changes](../reference/master-spec-notes.md).

## Done when

- The owner has played ten minutes on their phone without the race breaking, and wanted to carry on.
- `pnpm review`, the builds and the browser tests pass.

## Not here

What happens after the hallway: that is [the season](../reference/season.md), built since. No research, shop, ads, accounts or cloud
saves.
