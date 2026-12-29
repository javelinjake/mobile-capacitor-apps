# Brick Car: V1 handover

Summary: V1 handover: how to run it and what was built from the build spec.

Built from `Brick_Car_Game_Build_Spec.md` v1.0 on branch `feat/brick-car` (one commit per milestone, nothing pushed).

This describes the first version. The places, parts, challenges and numbers have changed since: see
[real places, races, crashes and photo cars](../archive/2026-12-29-places-races-crashes-photos.md).

## Run it

```bash
pnpm --filter @ld/app-brick-car dev            # http://localhost:5173, landscape; use a phone-sized window
pnpm --filter @ld/app-brick-car build:native && pnpm --filter @ld/app-brick-car exec cap sync
pnpm --filter @ld/app-brick-car test:e2e       # Playwright: Android phone, iPhone (WebKit), iPad, landscape
```

Rules (`apps/brick-car/core`, pure TypeScript, 120+ tests) and the app (`apps/brick-car/app`: three.js, Rapier, React) are
client only: no api, no accounts, no network calls. Everything is saved in IndexedDB.

## Decisions and divergences from the plan and spec

- **Vehicle model.** The plan said to try Rapier's ray-cast vehicle first. I wrote a custom per-wheel ray-cast model from
  the start, because per-wheel surfaces, a friction circle and slip-based drift scoring need control Rapier's does not give.
  Forces are pure functions in `core/src/forces.ts`.
- **Orientations.** Parts turn in quarter turns about the vertical axis only (no flips or tilts). Spec 6.1 allows "right-angle
  orientations"; the rest is future work.
- **Drag-to-place** (spec 6.1, "may") is not built. The tap flow is complete.
- **Spawn lane fit.** A car wider or longer than its lane is offered free drive; the check is a box test, not a swept volume.
- **Tyre and mud tuning.** The Racer drives its rear wheels (so it can slide), the Buggy all four.
- **Steering help** also damps pitch and roll while airborne. Without it a short car tumbles off the plank. It never moves mass.
- **Starter orientation / frame.** Left is +x in the car's frame with forward +z.
- **Missing parts.** Any piece this version does not know blocks driving until it is removed (stricter than spec 15, which
  allows an unaffected loose piece). It stays in the car and is shown as a magenta placeholder.
- **Migration.** The framework and a v0→v1 step exist (foundation-prototype shape). No older release has shipped, so the
  v0 shape is my assumption.

## Provisional values (all need playtesting)

Everything in `core/src/physics-config.ts` (gravity 16 m/s², motor 6.5 N and 15 W, tyre and surface tables, brake strength,
steering help), the eight challenges' `params` and `greatRun` in `core/src/challenges.ts`, the kitchen and garden geometry in
`core/src/environment.ts`, and the smart-camera timings. Physics version is 2; challenge versions are 1. Great-run numbers
were set from scripted starter runs in the test harness (`app/tests/unit/harness.ts`, tests only, never shipped). Scripted
play gets: sprint 3.4 s, quick start 0.9 s, stop box 1.0 m, slide 43 pts (Racer), coast 2.4 m/s, mud 7.4 s (Buggy), climb
6.2 s, plank jump 1.4 m (Racer). The Buggy cannot score a slide: by design.

## Visual direction and placeholders

Direction used: the eight supplied boards (navy panels, cyan outlines, orange chevron buttons, Nunito italic). The builder and
driving HUD had no board; they follow spec 13 in the same style. All styling is theme tokens in `src/assets/base.css`.
**Placeholders:** all geometry is procedural (no meshes or textures); environments are boxes; sounds are synthesised in code
(`src/lib/audio/synth.ts`) and the engine is an oscillator; there is no music file (a generated loop); PWA and native icons and
splash are the template defaults. No brand names, logos or decals are used.

## Platforms verified

| Check | Result |
| --- | --- |
| Unit tests (core, app, game kit) | pass |
| Playwright, 11 journeys x 3 projects | 33 pass (Pixel 7 landscape, iPhone 15 landscape WebKit, iPad Pro 11 landscape), against the dev server with mock-free local storage |
| iOS Simulator (iPhone 17 Pro, iOS 26.1, Xcode 26.4.1) | builds, installs, launches into the garage, landscape lock applied |
| Android project | added and configured (landscape, `uk.co.lewisdigital.brickcar`); **not built or run** |
| Real phone or tablet | **not tested** |
| Bundle | initial JS 143 KB gzipped (budget 400); physics engine is a 4.3 MB lazy chunk, precached |

## Performance (AC30)

Measured only on a Mac (node, Apple M4): a 250-part car compiles in 6 ms, draws in 10 ms (15k vertices, one draw call) and
costs 0.3 ms per physics tick; 500 parts 15 ms, 17 ms and 0.1 ms. **Frame rate on a mid-range phone and a tablet has not been
measured**, and the in-app browser throttles animation, so 60 FPS is unproven. Targets, quality tiers and effects-off paths are
in place (`lowQuality`, dust off, shadows off with Reduced motion).

## Milestones

| | Result |
| --- | --- |
| M0 | Scaffolded, backend removed, units fixed, hand-driven Racer on a test track, 1/3/4/6/8-wheel fixtures simulate |
| M1 | Edit, drive, result, edit works; build edits change the run (wheel swap changes the sprint time) |
| M2 | Easy and Free on one car document, all 36 parts, wheel groups and roles, undo/redo, loose pieces, garage, autosave |
| M3 | Kitchen and Garden, eight rulesets, two free-drive areas, reset to last gate, calibration harness |
| M4 | Four live cameras with wall avoidance, replay (15 Hz), retention and budget, results comparison |
| M5 | Board-style menus, tips, help, sound, haptics, dust, reduced motion |
| M6 | Migration, recovery, stress fixtures, native projects, e2e, this report |

## Acceptance criteria

Observed = shown by an automated test or by my own check. **Open** = needs people or hardware.

| AC | Result |
| --- | --- |
| 01 | Observed: e2e (Try a car; starter selection) |
| 02 | Observed in part: e2e choose, place, undo, rotate, colour, mirror controls; delete and canvas tap-to-place checked by hand only |
| 03 | Observed: core test, odd car survives mode data and later additions |
| 04 | Observed: core test places each of 36 parts repeatedly; e2e counts 36 in the tray |
| 05 | Observed: 1/3/4/6/8-wheel fixtures launch and simulate; tall-car warning exists. Stability tuning is provisional |
| 06 | Observed: overlap refused with a named reason, nothing committed |
| 07 | Observed: mirrored place and paired wheel swap undo in one step |
| 08 | Observed: removing a chassis keeps dependants, identifies them |
| 09 | Observed by design: no code drives the car; scripted input exists only in `tests/unit/harness.ts`; assist is a preference, not a build mode |
| 10 | Observed: e2e holds steer and brake together via separate pointers; blur clears all |
| 11 | Observed: core test, ballast mass and centre of mass |
| 12 | Observed: sim test, added ballast is slower to speed on grippy ground. On the slippery kitchen tile the driven rear wheels are traction-limited, and extra weight can help; that is intended |
| 13 | Observed: core test, larger wheels raise ground clearance; body grounding is simulated |
| 14 | Observed: core test, one motor total split across any number of driven wheels |
| 15 | Observed: force tests per surface and tyre; per-wheel surface lookup in the sim |
| 16 | Observed: hidden pieces add no frontal area; drag scales with area and speed squared |
| 17 | Observed: all eight complete by scripted play in the sim; free drive reachable in both places |
| 18 | Observed: reducer tests, checkpoint order and no finish time for incomplete runs |
| 19 | Observed: entry speed, wall, lane, reset rules; drift rejects spins, stationary wheelspin, walls, reversing |
| 20 | Observed: reset clears pose, velocity, input; scored attempt flagged practice |
| 21 | Observed: smart camera rules tested (4 s gap, suspensions, lock). Visual readability on devices is **open** |
| 22 | Observed: replay uses the run's own snapshot; later edits do not change it; a failed replay keeps the result |
| 23 | Observed: comparison only across matching signatures, correct direction |
| 24 | Observed: save round trip keeps parts, connections, roles, colours, forward |
| 25 | Observed: journaled run save, crash recovery, retry does not duplicate |
| 26 | Observed: prototype save migrates with backup; newer saves untouched; missing parts block driving with a placeholder |
| 27 | Observed: e2e duplicate, rename, delete with confirmation; results keep their own car copy |
| 28 | Observed in part: e2e shows no network requests beyond the app. Service-worker offline start of the production build is **not tested** |
| 29 | Observed: e2e left-handed, reduced motion, large controls, mute |
| 30 | **Open**: no phone or tablet measured (see above) |
| 31 | **Open**: no child has played it |
| 32 | Observed by inspection in the Browser pane: one style across garage, builder, HUD, results, replay |

## Known gaps

- Real-device frame rate, touch feel and driving feel are unmeasured. Treat every tuning number as a first guess.
- The plank jump is brief (about 1 m) and a short car can still flip; the slide corner is hard to hold by hand.
- Android was not built. A production web deploy path with no backend is not set up (`deployable: false`).
- The Free Build info panel shows estimated airflow as a number, not a silhouette.
- Smart camera framings are three fixed shapes, not authored per-environment volumes.
- iOS Simulator access for the Claude tool was not granted, so I drove it with `simctl`; only the garage screen was captured.
