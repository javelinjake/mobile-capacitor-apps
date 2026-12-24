# Full-time summary: why you won or lost, and one thing to change

Status: building
Size: medium
Summary: Make full time a major part of Pixel Pitch.
Priority: 2

## Why

Jake tried a visible match with players moving on a pitch and found it hard to get right, so the text report stays and can be skipped (see [the dropped watchable match](../archive/2026-12-14-watchable-match.md)). The research says text results invite the "rigged" complaint because the player sees little of why. A summary that explains the result answers that without a pitch. Football Chairman Pro 2, a text-led game, added a "Match Momentum" chart in July 2026 ([report](../research/2026-12-12-gameplay-and-growth/report.md), improvement 2).

## What is needed

At full time, after watching, skipping or coming back to a result: a short card that explains the result and offers
one action, such as **Review line-up**. Built from the saved result and starting line-up in `core`, with no new
randomness. The manager can open the last result again after auto-play moves on.

From the [15 December review](../research/2026-12-15-main-review/report.md), section 5:

- Say only what the saved result and line-up prove ("Your free kick made it 2–2. Your starting five had two players
  out of position."). A narrow loss to a weaker side can be an upset: explain the odds before the match without blaming
  a player. Suggest an alternative only if it is legal and improves the preview.
- **No momentum bar.** `core/src/match.ts` draws the score first, then places the goals and adds saves and misses, so a
  chart of events describes the replay but cannot show pressure causing the result. If a picture is needed, use a
  chances timeline. There are no red cards, and `GauntletMatchView.tsx` sends zeroes for both expected-goals fields: do
  not show those as match data.
- Test a draw, a goalless game, a late live winner, a skipped match and an unexpected loss.
- Do this before [real opponents](2026-12-14-real-opponents.md). Goal clips are a separate trial:
  [goal replay pilot](2026-12-15-goal-replay-pilot.md).

## Done when

Every result screen explains itself in one card with one action, and a playtest shows whether a stuck player changes the team.

## Agreed M2 scope

[Master plan](2026-12-15-matchday-highlights-and-club-legacy.md) section 6 supersedes the original trial scope. Use a featured still, immediate Continue, factual timeline and one validated next action.

## Progress

- **Full time from a saved report (6.2, 6.3, 6.5, core).** `fullTime(report, config, context)` (core `full-time.ts`) gives the headline (a trophy, promotion, a knockout or Gauntlet result first, then a late winner, a comeback, an upset, a first clean sheet and so on), the featured moment by the plan's order (a chance the manager played, the goal that put the winner ahead for good or the equaliser, our own late chance in a narrow defeat, a save that kept the result, a late chance, then any goal or save, a miss in a goalless game; later wins a tie), a reel of up to five moments in match order and the timeline of recorded chances with the score at each. Fillers are never used. No chance with a replay: no featured moment.
- **The difference (6.6, core).** `matchAdvice` (core `full-time-advice.ts`) gives one or two observations the report or the squad proves and at most one action: promotion (view the league), a close Gauntlet defeat (change the team), starters out of position by name (review the line-up, only while one still is), a formation that previews at least `FORMATION_GAIN` league points better against this opponent from the squad now (compare formations), low chemistry (below `LOW_CHEMISTRY` of the most), stronger opposition (improve the squad) or an upset; a win or draw says what went right (a scorer of two or more, a clean sheet). Never blames a player for a defeat.
- Reports now keep the chances before kick-off (`snapshotOdds`), worked out from the two sides as saved. Skills that change expected goals are not in a snapshot, so they are close to, not exactly, the odds shown before the match.

- **The full-time screen (6.1, 6.4, 6.5, app).** A league match, friendly or debut opened at full time reads its saved report (`useMatchReport`, asked for when the match opens; shown only once it tells the same score as the screen, so a scored live moment waits for its revision) and shows `FullTimeCard` above the rewards: the headline, the featured moment as a still on the shot (tap to watch), **Watch highlights** (the reel, one after another) and **All moments**, the timeline (ours above the line, theirs below, a second lane where two would overlap; each chance with a replay opens it) and **The difference** with its one button (to the squad, the league or packs; none changes the line-up). Continue and Next match stay pinned below, so nothing has to be watched. A match whose report is not there (offline before it was read, or no longer kept) shows the result as before.
- **The replay player.** `ReplayPlayer` plays saved moments through `sceneOf`: play and pause, replay, previous and next, half speed, scrubbing, sound (from the app's sound setting, on a tap) and close, back to the same place. Reduced motion opens it paused on the shot; going to the background pauses it.
- Telemetry: `full_time_viewed`, `highlight_played` and `full_time_action`, for the playtest question in Done when.

Checked in the browser on a phone-sized screen: the debut (a 1–1 draw after a missed penalty: "Honours even", the equaliser featured, the reel playing five chances in turn, closing back to the same place) and league match 1 (2–2 after letting the live moment play).

- **Knockouts and the Gauntlet (6.8).** A cup or All-Comers tie keeps its own result (through, out, on to penalties, with the route into a pending shoot-out as Continue) and shows `FullTimeCard` under it without a second headline (`CupWatch.reportId` is the tie's fixture key). A Gauntlet result keeps its quick summary and countdown and adds **Watch: <the moment that mattered>** (`ResultReplay`): opening it turns auto-play off (`gauntlet_autoplay_stopped`, reason `replay`) and leaves the result up with **Play the next match** as the explicit resume. It never touches a running match, its moment or the finish. Checked in the browser: a cup tie won 4–1. The Gauntlet was checked by type and the unit tests only: watch it on a phone.

- **The first 18 replay sequences (4.7, first slice).** Tap-ins, curlers, diving saves, fingertip saves, shots off the post and shots wide each have their three variations as data (`sequences.ts`): a spec gives only the passer's and shooter's runs, the timing and the shot; shared blocks add the defenders (each tracking their man goal-side and a beat late, dropping after the shot), a supporting run and a cover defender. The descriptor's parameters move each play a little (angle across, aim, height, pace) without changing its finish: goals and saves stay inside the frame, wide shots outside it, shots off the post on it. `sceneOf` uses a family's own sequence and falls back to the prototype's scene for its finish. The renderer now takes the keeper's dive, the ball after the shot and a WIDE! banner from the play rather than from the three prototype ids, and fixes a saved save drawing its attackers in the defenders' strip. The prototype scenes draw as before. The replay viewer lists the 18 under **Authored sequences**.

- **The result first (23 December).** The [design review](../archive/2026-12-23-design-review-changes.md) moved the result and its rewards above `FullTimeCard`, with the buttons for what comes next last. The card's own action is an outlined button, so the yellow one is Next match while that is free, and Continue when it costs gems.

Code complete. Left for the playtest in Done when: whether a stuck player changes the team (watch `full_time_action` and the line-up changes after it), and the Gauntlet replay button on a phone.
