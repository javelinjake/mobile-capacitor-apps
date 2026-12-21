# Goal replay pilot: a short pixel-art clip from the full-time report

Status: building
Size: medium
Summary: Create an extensive replay library.
Priority: 4

## Why

The [15 December review](../research/2026-12-15-main-review/report.md) (section 5, "Would goal replays be worth it?")
suggests it as a trial beside the [full-time summary](2026-12-14-full-time-summary.md). The decision to drop the
continuous pitch view stands ([watchable match](../archive/2026-12-14-watchable-match.md)).

## What is there today

- The match engine (`core/src/match.ts`) records minute, side, player slot and outcome, with no paths or passage of play.
- The commentator (`core/src/commentary.ts`, `commentary-lines.ts`) picks from 14 goal types, five save types and seven
  miss types, plus own goals.
- The goal scene, keeper poses, ball, crowd and sounds exist (`app/src/features/game/lib/goal-scene.ts`,
  `goalkeeper-sprite.ts`), for a view facing goal.
- The [standalone 2.5D prototype](../reference/replays/prototype.md) now has three playable scenes. Their players, kits and outcomes are scripted. This proposal covers connecting a highlight to an actual match.

## What is needed

1. Have the commentator return the play it chose, who was in it and the finish (in off the post or not), beside the
   words, so the same match always shows the same clip.
2. Start with a low cross and first-time finish from the prototype. Use the clubs’ colours and identify the players in that event. Keep the written report for older matches and any chance without a matching move. Only offer the save and post scenes when their finish and build-up match the commentary.
3. **Watch highlights** at full time, starting with the deciding goal (the closest chance in a draw). Continue, Skip and
   the written report stay. Never during a live moment or a Gauntlet timer.

The [review](../research/2026-12-15-main-review/report.md) estimated two to four weeks for one developer to polish the first moves, integrate them and test on phones.

## Done when

Someone shown three versions in a row can tell what happened without the text, find their player and recognise the
finish the commentator described. Then measure whether players watch again over several matches before adding moves.

## Agreed M4 scope

[Master plan](2026-12-15-matchday-highlights-and-club-legacy.md) section 4 supersedes the original trial scope. Cover all 81 sequences across all six match-report modes. Preserve live actions and frozen team snapshots.

## Progress

The library is on main; the animation work in 4.6 and two of the selector's rules are left.

- **All 81 sequences (4.1 to 4.3).** Every family has its three, as data: `sequence-goals.ts` (45), `sequence-saves.ts` (15) and `sequence-misses.ts` (21), built by `sequences.ts`. Each names only what makes the play (the passer's and shooter's runs, the timing and the shot); the builder adds the markers, a supporting run and cover. A test checks every family has three plays that start or end in different places (not one mirrored), each ending the way its family does, whatever the descriptor's parameters.
- **What the renderer gained for them.** Set pieces (`still`: the ball waits on the spot or at the free kick; a wall of three, or players standing at a corner or penalty); a first contact before the shot (`via`: a parry, the post, a block or a header clearance, with the keeper or a defender placed there); lofted passes and headers (`loft`, `meet`); chipped and dipping shots (`lift`); a penalty that sends the keeper the wrong way; an own goal struck by a defender (`striker`); and new finishes: caught (claims, smothers), off the bar (down and out, up and over, back into the area) and blocked, with their banners (SAVED!, OFF THE BAR!, BLOCKED!, OVER!) and sounds. The prototype scenes draw as before.
- **Commentary.** Rebound B (back off the post) and C (a blocked shot) and penalty B (high into the corner) had no lines that could choose them; each now has one, and a test checks every variation of every family can be reached.
- **Choosing a variation (4.5).** `freshVariations` (core): of the variations the words fit, one not yet used in the match, then not either of the last two of its family in the newest three saved matches (`recentReplays`, read by the api and the offline game before planning), never one the words do not fit. Matches settled together chain, each avoiding the ones before it. Chosen once and saved in the descriptor, so a replay is the same on every viewing and device.
- **Live moments.** A missed penalty or free kick under Your moment now plays its family's own scene (the spot kick, the wall), saved or off target as it was.
- **Left.** 4.6's animation quality (acceleration and turns, planted feet, body rotation and the backswing before a shot, the keeper's reaction to a first contact or coming off his line, celebrations); 4.4's first-touch, celebration and camera options; and two selector rules: a different opening for successive featured highlights, and weighting the movement by position. Until then the keeper only dives at the final shot.
- **Checked.** Core 717, app 156 unit tests; api integration 325; all 81 drawn in the browser before, at and after their contact (a contact sheet in the replay viewer), each reading as its family.
