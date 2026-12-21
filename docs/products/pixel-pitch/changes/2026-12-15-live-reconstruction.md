# M3 · Connect live moments to the replay

Status: building
Size: large
Summary: Connect live moments to the replay.

[Master plan](2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## 5. Phase 3 — Connect live moments to the replay

The player should recognise what they actually did when a live moment appears in the highlights.

Use the existing server-validated mini-game calculations to capture meaningful action information.

| Live moment | Information to preserve | Replay behaviour |
|---|---|---|
| Penalty | Shot placement, height, keeper location and outcome | Recreate the chosen shot and corresponding dive |
| Free kick | Target corner, actual strike position, accuracy and outcome | Recreate the wall, flight and finish |
| Dribble | Successful lane changes, defenders beaten and tackle point | Reconstruct the route through the defence |
| Goalkeeper save | Shot position, timing, attempted movement and save outcome | Animate the approach, dive and contact |

The API creates the compact trace during the existing validation process. The renderer consumes that trace without resubmitting inputs or exposing server-only simulation secrets.

The trace is an illustrated reconstruction of the player's meaningful actions. Exact playback of the original mini-game interface is outside this release.

Support the following situations:

- A last-minute winner.
- An equaliser from a banked chance.
- A saved effort that changes a defeat into a draw.
- A failed attempt followed by a successful retry.
- A manager choosing to let the opportunity go.
- A chance that expires while the application is closed.

The final report must agree with rewards already granted and the official score.

## Progress

Code complete on main; waiting for a phone check of real moments.

- **The trace (core `live-trace.ts`).** `finishChance` returns a `LiveMomentTrace` beside its result, worked out from the taps the server already replays, with the ticket's seed and difficulty (`traceAction`): for a penalty, where the shot crossed the line and where the keeper stood; for a free kick, where the aim stopped and its accuracy (0 to 3); for a save, where the shot went and where the manager reached; for a run, the defenders beaten, the lanes taken and whether it ended in a tackle. Goal positions are -1 to 1 post to post and 0 to 1 ground to bar, past them for wide or over. The taps and seed are not kept. `passedTrace` makes one for a moment let go (`chance/skip`) or that ran out while the app was closed (`expiredLive`, comparing the club before and after the catch-up).
- **Saved on the report.** `MatchReport.live` holds them; `withLiveTrace` adds one as the next revision, after any revision the moment's goal made, so the score and rewards are the ones already settled. A later go at the same moment replaces the earlier one: a miss and then a scored retry (the debut's free second go, or one bought with an ad) reads as scored at the second attempt; a let-go after a miss keeps the miss's count. The api (`traceStoredReport`) and the offline game save them the same way, and an answer that changed a report says so (`reportsChanged`), so a screen showing it reads it again.
- **On screen.** Full time has a **Your moment** section (`LiveMoments`): a line for each (where the shot went, a second go, let go, ran out) and Watch where there is a shot. A scored moment, or a save the manager missed, is the report's own moment, drawn with the shot where theirs went (`placeShot`, kept inside the frame for a goal or save); a missed penalty or free kick, which the written report leaves out, gets a moment of its own (`missedMoments`): saved when it was on target, else past the post or over the bar (banner OVER!). Telemetry: `highlight_played` from `live`.
- **Situations.** A last-minute winner and an equaliser from a banked chance are the revised report plus the trace; a save that turns a defeat into a draw is the save moment with the trace; a failed attempt then a scored retry, a moment let go and one that ran out are covered above and in the tests (core `live-trace.spec.ts`, app `live-moment.spec.ts`, api `reports.spec.ts`).
- **Left for M4.** The keeper's position on a penalty and the run's lanes are kept but not yet drawn: the penalty, free-kick and solo-run sequences come with M4's library, and until then a played moment uses its family's scene or the prototype's, with the shot placed.
- **Checked.** Core 714, app 156 unit tests; api integration 325; in the browser (mock, 375×812): the debut penalty let go shows "35′ You let the penalty play out." at full time; a missed penalty and a wide free kick written into the saved report play as a save to the top left and a shot past the right post.
