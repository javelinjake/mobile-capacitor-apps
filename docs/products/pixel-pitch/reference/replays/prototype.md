# Pixel Pitch 2.5D replay viewer

Summary: Run the offline three-chance demo, inspect the movement and decide whether to offer highlights at full time.

![From left to right, Reyes beats the keeper high, Cole gets a hand to Park’s shot, and Ward hits the right post.](finishes.png)

## Watch the three chances

From the repository root with dependencies installed, run the following command.

```sh
pnpm --filter @ld/app-pixel-pitch exec node scripts/build-replays.mjs
```

Open `playtest/pixel-pitch-replays.html` in a browser. This single file includes the artwork, fonts, sounds and controls. It needs no server, account or save and can be copied to another computer. The output lives in the ignored playtest folder. Rebuild after editing the viewer.

For live edits, run the app in mock mode and open [the replay page](http://127.0.0.1:4598/replays.html).

```sh
VITE_DATA_MODE=mock VITE_API_URL=http://localhost:3001 VITE_FRONTEND_URL=http://127.0.0.1:4598 \
  pnpm --filter @ld/app-pixel-pitch dev --host 127.0.0.1 --port 4598 --strictPort
```

Select a chance to play it once. **Replay** restarts that chance. **Loop all** starts the sequence from the goal. The slider pauses the scene so that dragging or using the arrow keys can inspect a touch. The clock measures seconds in the clip. The scoreboard shows the match minute. **Sound** starts off. Reduced motion starts paused with looping off. Switching to reduced motion or hiding the tab pauses playback. Each scene has written commentary and an accessible description.

| Minute | Passage | What to look for at 0.25× |
| --- | --- | --- |
| 12′ · Goal | Ward races down the right and cuts back. Reyes hits it first time into the top corner for Harbour Town. | At 3.13 s there is no intervening dribble. The keeper is late, the ball enters the net at 3.78 s and the camera follows Reyes. |
| 26′ · Save | Silva finds Park for Emberland. Park takes a touch inside and drives across the keeper. | Cole sets, pushes off and reaches the ball at 3.81 s in front of the line. The ball changes direction and goes behind, wide of the left post. |
| 38′ · Near miss | Reyes lays it back. Ward cuts in from the left and bends it round the keeper. | The ball strikes the right upright at 3.85 s and rebounds onto the pitch. The score stays 1–0. |

## How the movement works

The [viewer](../../../../../apps/pixel-pitch/app/src/pages/ReplayLab.tsx) is a separate Vite entry at `replays.html`. It has no route in the game or entry in the normal production build. A browser animation clock controls only the presentation. The match engine, time, results and rewards are untouched.

The [replay source](../../../../../apps/pixel-pitch/app/src/features/game/replays/) has five parts.

- `moves.ts` defines the runs, commentary beats, touches and finishes. Cubic interpolation carries velocity through each running waypoint. The pass connects the two players’ feet. The shot uses lateral bend and a separate height, then branches to the net, a parry or a rebound. All positions are sampled directly at the chosen time so that a backwards seek reproduces a forwards frame.
- `camera.ts` projects pitch coordinates and height onto a 480 × 270 canvas. Objects scale with depth. The camera samples the ball on either side of the current time to smooth the pan, closes in at the shot and then follows the reaction.
- `players.ts` draws pixel figures with moving limbs. The support foot plants while the other swings. The keeper loads, dives, lands and recovers. `stadium.ts` draws the crowd, pitch, goal and net.
- `broadcast.ts` arranges the players in depth, draws the existing pixel ball, and shows the score and result. `sound.ts` plays the game's crowd, kick and cheer samples on request. Seeking stays quiet.
- `ReplayLab.tsx` and `viewer.css` provide playback and caption controls outside the canvas. The [offline builder](../../../../../apps/pixel-pitch/app/scripts/build-replays.mjs) inlines the viewer, independently of the app shell and service worker.

## Inspect a replay

**Inspect replay** above the slider holds development controls. They change only the viewer.

- **−1 frame** and **+1 frame** step 20 ms. **Pass**, **Receive**, **Shot**, **Contact** and **Outcome** seek to each beat. **Pause at contacts** stops playback at every touch.
- **Runs**, **Trajectory**, **Contacts** and **Depth** draw paths, touch boxes and the depth each object is sorted by. **Shadows** hides the pitch shadows to check the ball against the turf.
- **Family** and **Variation** list the 27 agreed play families. Only the prototype's three scenes are drawn so far; the others show 0 of 3 drawn until [M2](../../changes/2026-12-14-full-time-summary.md) and [M4](../../changes/2026-12-15-goal-replay-pilot.md) register them in `catalogue.ts`. **A sample match from its report** plays a made-up match's chances from their saved descriptors ([Match reports and planned replays](match-reports.md)).
- **Seed** derives the flank and a pair of different kits from the text entered, the same on every device. Leave it empty for the authored look.
- **Attack** mirrors the play across the centre of the goal with the camera in place (`mirror` in `moves.ts`). Kick foot, keeper dive and every bounce follow. The kit menus swap either club into blue, red, white or green.
- **Preview** sizes the film to the width this viewer gives it on a 390 × 844 phone, an 820 × 1180 tablet and an 844 × 390 landscape phone, and reports how many CSS pixels the ball covers there.

The line under the controls warns of a missing contact, a ball near the edge of the frame or an attacker leaving it before the finish.

## Evidence and limits

The [unit checks](../../../../../apps/pixel-pitch/app/tests/unit/replay-lab.spec.ts) cover contact, ball continuity, framing, reverse seeking and the three physical outcomes. The [inspection checks](../../../../../apps/pixel-pitch/app/tests/unit/replay-inspection.spec.ts) repeat framing and contact for each mirrored attack and cover the seed, the catalogue and ball size. The [browser tests](../../../../../apps/pixel-pitch/app/tests/e2e/replay-lab.spec.ts) exercise the controls, the inspector, reduced motion and hiding the page. Run them from the root.

```sh
pnpm --filter @ld/app-pixel-pitch exec vitest run replay
pnpm --filter @ld/app-pixel-pitch exec playwright test tests/e2e/replay-lab.spec.ts
```

The browser test passed on the phone, iOS phone and tablet projects. The local file also played with external requests blocked in Chromium and WebKit, including landscape and switching sound on and off. The playlist looped through all three in Chromium. The buttons fit without clipping at seven viewport sizes from 320 × 568 to 1440 × 900, including 568 × 320 landscape.

For one 19.2-second run of the local file at 390 × 845, the median interval between animation callbacks was 8.3 ms in Chromium and 17 ms in WebKit. The 95th percentiles were 9 ms and 18 ms respectively. WebKit had two gaps over 50 ms and Chromium had none. This measures callbacks on the development machine. It cannot establish rendered frame rates on phones. Check for dropped frames on a mid-range Android device and an iPhone, especially at the dive and the goal celebration. Test audio and interruptions there too.

## Decision for the game

Start with optional highlights at full time. The raised view makes the keeper's reach and the height of a shot readable while keeping the pixel players. A full 3D match would require models, movement between events and device testing across the entire match. The current match engine records events and outcomes. It has no continuous player paths to replay.

These are authored examples with fixed names and colours. For the [full-time pilot](../../changes/2026-12-15-goal-replay-pilot.md), use the same play, participants and finish as the written commentary. Freeze those details for repeat viewing. Fall back to the written report for unsupported events and older results. Keep **Continue** and **Skip** available. Never delay a live chance, Gauntlet clock or settlement to show a clip.

First show the three finishes with captions covered and sound off. Ask who shot, what happened and whether the ball crossed the line. Then check whether people voluntarily replay a highlight in later matches. Expand the set only if they can follow the play and come back for more. The [original review](../../research/2026-12-15-main-review/report.md) budgets two to four weeks for a polished first set with integration and phone testing, subject to the number of moves covered.
