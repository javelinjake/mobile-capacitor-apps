# First playable: the bedroom and the hallway

Status: built
Size: large
Summary: A playable phone build of the bedroom and hallway on the supplied numbers, to judge the look, the feel and the frame rate before the game is rebalanced.

Branch: `feat/skirting-board-gp`. Built and played on the owner's phone on 16 December 2026
([playtest](../playtests/2026-12-16.md)). The look was kept. The gameplay was replaced by
[tap to race](../changes/2026-12-16-tap-to-race.md): what follows describes a build that no longer exists.

## Why

The owner supplied a v2.0 specification ([reference/SPEC.md](../reference/SPEC.md)), concept art, a 30-second film and
a tested economy (`economy.ts`, `balance.json`, `tests/check.mjs`, with a Godot baseline). This is the spec's M1
("vertical slice"), agreed on 16 December 2026 with these decisions:

| Question | Decision |
| --- | --- |
| Name | Skirting Board GP. Slug `skirting-board-gp`, ID `uk.co.lewisdigital.skirtingboardgp` |
| First build | Bedroom and hallway, played on a phone as an APK. Later rooms are labelled placeholders |
| Game length | Build on the supplied numbers first, then rebalance ([make it last](../changes/2026-12-16-make-it-last.md)) before drawing all eight rooms |
| Tapping | A light optional tap boost, added in the rebalance, not here |

## The supplied numbers, measured

The supplied tests pass, and the port in `core` reproduces every figure in them. Run forward over weeks with
`pnpm --filter @ld/skirting-board-gp-core pacing` (each habit is described in `core/scripts/pacing.ts`):

| Measured | Result |
| --- | --- |
| Active player, house 1 | First purchase at 24 s, never more than 78 s between purchases; Moving Day at 17.2 minutes, every upgrade bought at 17.5 |
| One 8-hour night on a new game | 39,128 laps and 117,384 credits: the maximum 5 blueprints, and most upgrades affordable |
| Four 3-minute check-ins a day | Every research rank by day 6; 100 blueprints (the bonus cap) by day 25; 95 of the first 120 check-ins have nothing to buy |
| Fully upgraded late house, 20 cars | Earns 421,200 credits a minute; every upgrade in a house costs 133,820 in total |

The first 20 minutes work. After about a week credits buy nothing, which the next change fixes.

## Where this build departs from the spec

The spec was written without seeing this repo and says so. Where they differ, the repo wins.

| Spec | Here | Why |
| --- | --- | --- |
| Rules in `app/src/game`, a class that changes itself | `apps/skirting-board-gp/core`, pure functions of state, config and elapsed time | The repo's rule for games. Every supplied figure is a test the port must match exactly |
| Its own dock and sheets | The shared tab bar (with icons and locked items) and a shared docked sheet | Shared design system first |
| Share code only after a second game | Saving, time away, the docked sheet, short numbers and the render loop are shared now. Lap rules stay in this game | More idle games are coming. The rules are what is most likely to change in the rebalance |
| A cloud service on Node and Directus | `@ld/backend`, when cloud saves are built | It is the repo's backend |
| Its own debug switch | `VITE_DATA_MODE=mock` is the playtest build, `live` the store build (`noApi: true`) | Keeps the existing check that fails a store build holding playtest tools |
| Toy 0.075 m long, track 0.116 m wide, bends of 0.16 m | A car 0.24 m long, road 0.34 m wide, bends no tighter than 0.35 m, in a 3.6 × 3.4 m bedroom (`core/src/track/house.ts`) | At the spec's sizes a car is about 5 dp long on a 360 dp phone with the room in view; the concept shows about 23 dp |
| Routes as authored curves | Routes as waypoints joined by arc–straight–arc toy-track pieces, checked every centimetre for closure, bend radius, slope, bridge clearance, walls, furniture and cars touching a rail | Bend radii and lap length are exact, and a test fails before a car drives through a bed leg |
| Save envelope in snake_case, with timing and lifetime beside the economy, and profile, checkpoint and cloud revision ids | camelCase; per-car laps and lifetime inside the economy; ids and cloud revision come with cloud saves; sequence and checksum belong to the shared snapshot store | One shape for the pure rules. Every validation rule in the spec is kept |
| A three.js stage host in a new `@ld/game/stage` entry | `createRenderLoop` and the quality tiers in `@ld/game`, renderer-agnostic | The shared package needs no three.js dependency |

There is no server, so time away uses the phone's clock: at most 24 hours paid, never negative, no stretch paid twice.
Moving the clock forward gains time; nothing competitive depends on it.

## What is built

1. **Set up.** The app scaffolded as a game, its api, sign-in and notes removed (as for Muddle Club); portrait, phone
   only, `minimalNative`, every capability off.
2. **Rules (`core`).** Settlement (binary search to each gate, never a loop over laps), upgrades with quotes and stale
   quote refusal, the primary-action recommendation, Moving Day awards and the move, research, per-car laps for the
   timing tower, the track's shape as data, and the save format with validation and migrations. `pacing` prints the
   table above.
3. **Shared.** `createSnapshotStore` (`@ld/offline`), `createIdleSession` and `createRenderLoop` with quality tiers
   (`@ld/game`), `DockedSheet` and tab icons and locked tabs (`@ld/mobile-ui`), `formatCompact` (`@ld/utils`).
4. **The race.** The bedroom drawn in code in the concept's style, the flyover at 10 laps and the hallway at 50; up to
   20 pooled cars; a fixed room view, follow a car, pinch and drag. Later gates show labelled placeholders and still add
   cars. Without WebGL, a plain list of the cars.
5. **The screen.** Wallet, goal bar, timing tower, one primary upgrade button, the dock with Garage, Track and the
   Moving Day preview (from 500 team laps), the return summary, Settings, and playtest tools in mock builds. Android
   Back closes the open sheet, then the followed car, then sends the app to the background (shared: `BottomTabBar
   replace`, `useBackButton` `onExit` returning `false`).
6. **Finish.** The icon and logo drawn in `brand/build.ts` in the blueprint look; the iOS and Android projects.

**Found on the way.** On a project fresh from `cap add`, the first `native:configure` writes the two removed
exact-alarm permissions with their own `xmlns:tools`, and the second rewrites them shorter; from then on it changes
nothing. Harmless, but "running it twice changes nothing" holds only from the second run on a new project.

**Not here:** sound, car bodies and paint, research screens, actually moving house, spectator cameras, the shop, ads,
accounts and cloud saves.

## Done when

- The ported rules reproduce every supplied figure, and saving and time away pass their tests (49 hours away pays 24,
  the clock moved back pays nothing, a corrupt save falls back, a newer save is never overwritten).
- `pnpm review`, the web and native builds and the smoke test pass.
- A playtest APK is on the owner's phone: the first 24 seconds untouched, background and return, overnight, 20 cars
  for ten minutes, with the frame rate read from the playtest tools.
