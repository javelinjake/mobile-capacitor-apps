# Pixel Pitch review of main and the December proposals

Summary: The earlier fixes are on main. Separate Gauntlet taps across clubs, settle the remaining paid rewards and try an optional replay alongside the full-time summary.

## Follow-up on 15 December 2026

I compared [the original review build](https://github.com/javelinjake/lewis-digital-react-mobile-starter/commit/27f9fae3411a57773a7f42110cb21847662abf3c) with [main at 4b2d3e8](https://github.com/javelinjake/lewis-digital-react-mobile-starter/compare/27f9fae3411a57773a7f42110cb21847662abf3c...4b2d3e89317926c85d313faa2e0c06ed5df69c6c). Both use config 13. The original high-priority failures have fixes and regression coverage for the current client. I found one new issue when switching clubs. I would move the **full-time summary** to the front of the next gameplay work.

**Release evidence.** The local checkout and GitHub main agreed at `4b2d3e8`. GitHub Checks, Security and Native builds succeeded for that revision. I found no GitHub deployment record confirming a live release. A store build, production traffic and the live database migration remain unverified.

### New finding · A second club can send the first club's Gauntlet taps

**Fix before release.** In the same browser session I switched mock accounts between two successful calls to the real finish helper. Both clubs were on their first Mixed match in the same week. The second manager let the chance go, but the helper sent the first manager's taps and retry key again. The recording stand-in captured the outgoing calls. I did not test a live result or reward.

The client remembers a finish by week, ladder and attempt. Those values repeat across clubs. [Scope the pending finish to its club](../../archive/2026-12-15-gauntlet-finish-scope.md) and test both account switching and same-club retries. The API's protection against a late finish also depends on the caller supplying a match ID. Older clients can still omit it.

### What changed since the first review

| Earlier finding | What is on main | Evidence and remaining checks |
| --- | --- | --- |
| A partly successful merge could leave a player selected for sale | The selection clears at the tap, selling waits for the merge, and Make room confirms a sale. | `merge-first.spec.tsx` covers the second upgrade failing. See [merge and spend safeguards](../../archive/2026-12-14-confirm-every-gem-spend.md). |
| A lost Gauntlet finish could strand a result or settle a later match | Each match has a week and ID. The app reuses the finish key and taps, backs off and checks the saved result. The API rejects an identified late finish for a different match. | The lost-answer browser journey and database tests passed. The [Gauntlet notes](../../archive/2026-12-15-gauntlet-review-fixes.md) describe the new `last` result migration and two recovery limits below. |
| Hidden auto-play, two ladders, missed chances, stale Monday and the wrong Tactics Room link | Hiding cancels the window. A club lock enforces one match. The chance follows server time even when reading manually. The new week refreshes and Tactics Room opens Grounds with its unlock requirement. | Browser checks passed for hiding, reduced motion and Monday. API tests cover simultaneous kick-offs and the previous week's unfinished match. Test actual phone suspension separately. |
| Paid routes to random packs and unconfirmed gem spends | [Extra, Pro and Position packs](../../archive/2026-12-14-close-paid-routes-to-packs.md) show three named players. The server checks the offered IDs. The Pass still requires the pack ad. All eight gem spend types prompt first. Early kick-off names the fixture and quoted cost. | Core and API coverage includes changed offers, the ad rule, a changed fixture and a higher price. Capacity and indirect rewards still need a decision. |
| New clubs had to scroll to kick off and Ready now could count loading as progress | [The guided step leads](../../archive/2026-12-14-stage-the-club-screen.md). Returning clubs keep Ready now. Progress is scoped to a visit and club, and waits for data. | The first league action was in the initial viewport at its step in the phone test. Unit tests cover account changes and a gap between visits. Measure time to kick-off and next-day return with players. |
| Crew Clash test failed, alerts and release notes were incomplete | The [mock clock invalidates cached screens](../../archive/2026-12-14-crew-clash-e2e-failing.md). [Alerts and the Android icon](../../archive/2026-12-14-notification-icon-and-missing-alerts.md) are in place. The missing player changesets were added. | The previously failing Crew Clash week passed. Tests cover combining simultaneous finishes. Check notification delivery and destinations on physical devices. |

### What I would do next

1. **Fix the club mix-up and finish the Gauntlet recovery cases before release.** A refused finish after Monday's reset can still show an error because the client only reads the current week. Offer the saved result for the submitted match ID and week, with a route back to this week's ladder. A lost kick-off response currently relies on a fresh read. Verify recovery across a lock, backgrounding and reopening the app on a phone.
2. **Settle the [remaining paid routes](../../changes/2026-12-15-paid-routes-what-is-left.md).** Decide how to treat extra Pass capacity. Get a written answer on indirect rewards and time pressure before the rating questionnaire. Keep the cap at 99 and test useful repeat purchases for clubs that finish their grounds.
3. **Build the [full-time explanation](../../changes/2026-12-14-full-time-summary.md) before real rivals or another Pass tier.** Give the manager one true observation from the saved line-up and one useful action. Test whether managers change their five after a loss.
4. **Playtest the [three 2.5D clips](../../reference/replays/prototype.md).** The goal, save and post are now watchable examples. The [pilot](../../changes/2026-12-15-goal-replay-pilot.md) still needs to pair a real event with its commentary. Keep it optional and measure repeat viewing before investing in a continuous match.

### Pacing after named offers

I reran the [same 365-day simulation with named offers](../../reference/pacing/pacing-report-v13.md) at `4b2d3e8` using five clubs per profile and seeds 7000–7004. Both shop versions allow purchases. The separate experiment in section 2 removes the two coin packs entirely.

| Club | Mean coins at day 365, original | Mean coins at day 365, updated | Difference | Median day with five 99s, original | Median day with five 99s, updated |
| --- | ---: | ---: | ---: | ---: | ---: |
| Idle, two visits | 69,087 | 78,287 | +9,200 | 196 | 168 |
| Casual, three visits | 265,242 | 302,660 | +37,418 | 132 | 157 |
| Casual, every ad | 2,337,252 | 2,460,310 | +123,058 | 133 | 138 |
| Engaged and skilled, six visits | 849,190 | 999,284 | +150,094 | 106 | 96 |

**Keep the named offers and test optional purchases for clubs with completed grounds.** The engaged profile still banks about a million coins and the all-ad profile banks 2.46 million. Both finish all 28 stand levels. The idle and ordinary casual profiles average just 13.8 and 23.6 levels respectively. A general price increase would make progress harder for the clubs with the least to spare.

The ordinary casual profile takes 25 days longer to reach five 99s in this sample, while the engaged profile gets there ten days sooner. Five clubs per profile is too few to attribute the shift to the shop. The [simulator](../../../../../apps/pixel-pitch/core/scripts/pacing-buys.ts) sends the displayed player IDs but still buys according to its spending rules. Try a selective buyer who passes on unwanted names before adjusting prices or guarantees.

### Follow-up checks

`pnpm review` passed all 144 tasks, including 120 Pixel Pitch client tests and 673 core tests. The web build passed with the existing chunk-size warning and excluded the replay entry. All 318 API integration tests in 34 files passed against local PostgreSQL with the Gauntlet migration. The Chromium phone suite passed 98 tests, including Crew Clash, the first league action, the Park Shield and all five Gauntlet journeys. Two live-backend journeys were skipped in mock mode. I did not rerun the entire game on WebKit or tablet. The replay viewer has its own [test results and limits](../../reference/replays/prototype.md).

---

## Original assessment at 27f9fae

The rest of this report records the earlier build, with gameplay through `5dc5279`. The failures, screenshots and proposed fixes below describe that build. Use the follow-up above for current status.

### Original priorities

**Keep the Gauntlet, the text commentary and the 99 rating cap.** The best new feature is the decision after a defeat. Do I change formation, improve this five, or try again? Ready now gives a returning player somewhere to start. The three-match stop, visible odds, free team changes and weekly head start make the ladder worth keeping. The pitch and the merge comparison also do a good job of showing what a change buys.

I would spend the next release on three things, in this order.

1. Protect players and results when a request fails. Enforce the on-screen Gauntlet rules and confirm paid actions.
2. Decide which rewards money can reach. Balance the replacements for coin packs at the same time.
3. Make the first Club visit lead to the next football decision. After a match, explain one thing the manager can change. Measure whether they use it and return.

I would hold a second Pass tier, a higher rating cap and a league rewrite until that loop has been playtested. The decisions to [keep the Gauntlet on screen](../../archive/2026-12-14-gauntlet-off-screen.md) and [keep the written match](../../archive/2026-12-14-watchable-match.md) fit this direction.

## Findings on the original build

The browser observations below used the mock app on emulated Pixel 7 Chromium and iPhone 15 WebKit. File references are relative to [Pixel Pitch](../../../../../apps/pixel-pitch/). The [return-session spec](../../archive/2026-12-11-return-session.md) is the baseline.

### High · A successful merge can leave the upgraded player selected for sale

I selected two eligible bench players, tapped **Merge 2** and simulated a failure on the second upgrade. One card rose to two stars and lost its spare copies. Both remained ticked. Both browsers offered **Sell 2 for 300 coins** and included the upgraded player in the confirmation. I stopped before selling.

[MergeFirst](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/app/src/features/game/components/squad/MergeFirst.tsx#L47-L57) sends individual upgrades and removes cards from the sale only after the entire sequence succeeds. A refetch after an error updates the cards but leaves the selection intact. The pack's [MakeRoom](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/app/src/features/game/components/squad/MakeRoom.tsx#L96-L103) also calls the sale directly, without the confirmation used in `PlayersView.tsx`.

Remove the selected merge candidates from the sale as soon as the player chooses to keep them. Disable selling during the operation, reconcile the returned cards after any failure and ask for confirmation in both places. Cover partial success, a lost response and retry with two different cards. A failed merge should never put a player back into a sale automatically.

### High · A lost finish response can strand the Gauntlet at full time

I let the mock finish save, then discarded its response. On both engines the save showed one completed match, the screen showed no result and the client called finish five times before the test stopped further attempts. This reproduced a recovery failure. I saw no duplicate reward.

[GauntletMatchView](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/app/src/features/game/components/gauntlet/GauntletMatchView.tsx#L95-L112) resets its guard on every error. The next mutation state change can immediately run the effect again. In [the live API client](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/app/src/features/game/api/game.live.ts#L23), each call creates a fresh idempotency key. The [API test](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/api/tests/integration/gauntlet.spec.ts#L142-L153) shows the distinction. Reusing the original key returns the saved result. A fresh key after settlement gets `gauntlet-no-match`. The server also receives only a ladder, optional week and taps, so a delayed submission cannot identify its original attempt once a later match is in progress.

Give each match an immutable ID and keep one finish key for that attempt. Reconcile an ambiguous answer with the saved run, retry transient errors with a delay and stop on a definitive rejection. Test a lost acknowledgement and a delayed finish after another device advances the ladder. Require one result, one payment and no change to the later match.

### High · The Gauntlet can start while hidden and play two ladders at once

Two independent checks reproduced on both browser engines.

- I opened Change team during the 10-second window, confirmed the timer paused, closed it with Escape, then simulated a hidden document and advanced the timers 13 seconds. A new match started. In [GauntletLadder](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/app/src/features/game/components/gauntlet/GauntletLadder.tsx#L158-L166) the visibility handler clears auto-play while the window timer still calls kick-off. Cancel the window on hide and check visibility again at kick-off. Require an explicit restart on return. Verify screen lock on a real phone too.
- With a mock squad eligible for Nations, I started Mixed, returned to the ladder list and started Nations. The two 75-second matches began less than half a second apart. The [API kick-off action](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/api/cms/actions/gauntlet.ts#L96-L120) also loads only the requested ladder. The existing “one at a time” integration test repeats Mixed. Enforce one active match per club across all ladders under the club lock, show **Resume Mixed**, and test two simultaneous requests for different ladders.

### Significant · Reduced motion can cost the player their live chance

With reduced motion enabled, I left auto-play running without pressing Next. Both matches had a minute-30 chance. Neither browser offered it before settlement. The written report waits for manual steps in `MatchTextReplay.tsx`, while `GauntletMatchView.tsx` treats the match as finished 15 seconds after its end regardless of report position. Keep manual reading, schedule the opportunity independently and honour a chance already being played. Compare both modes on the same match, including a late chance and a slow reader.

### Significant · Monday can leave the old week on screen

I held the home screen open from Sunday 23:59 UK time. Both browsers showed **Cold Snap** and **Resets in Now** after midnight. A reload fetched **Bonfire Week**. `GauntletHome.tsx` supplies no completion callback to the countdown. Ready now also trusts a cached week. Refresh the shared view at the boundary and on return. Bind a running match to its kick-off week so refreshing cannot redirect the finish. Define how a late Sunday result affects Monday's head start and podium before either is awarded.

### Smaller fixes worth taking together

- **Tactics Room** on the stuck screen links to `/stadium`, which opens the stands. Link to `/stadium?tab=grounds` and show the unlock requirement when relevant. The Gauntlet opens at tier 2, Park League 2. The room opens at tier 5, Floodlit League 2. “Park League 5” in the staging proposal does not exist.
- **Ready now** uses one module-level set in `lib/ready-list.ts`. A job counts as done whenever it disappears, even if a query has yet to load or the club changes. Scope progress to a club and visit. Preserve unknown jobs across loading, and test switching accounts and returning after a gap. The current end-to-end test reloads after editing the save and never asserts the progress increase.
- **Release notes** need a player-facing changeset. I found none for the five Pixel Pitch commits from `8d17869` through `5dc5279`. Include the ladder, Ready now, the larger bench and the cup timing changes before versioning.

## Decisions on the proposals

### 1 · Close paid routes to packs and redesign coin spending together

The [paid routes proposal](../../archive/2026-12-14-close-paid-routes-to-packs.md) is first for good reason. I checked all four routes against config 13. Its current checklist would leave gaps. Treat this as a change to game rules, saved balances and the economy, with a decision on ratings before submission.

| Route | What the player could do on the original build | What I would change |
| --- | --- | --- |
| Coins | Spend some of the £1.99 starter's 5,000 coins on a 2,000-coin random pack. Premium tiers and gem plays also pay coins. There is a second random pack at 8,000 coins. Its Pro guarantee still leaves the player unknown. | Replace **both** purchases with visible, named offers. Start with the transfer list and Star Signing patterns. Show all choices before spending, with no paid reroll. |
| Energy | Spend 50 gems on energy. Both manual play and skipping for a previous score can pay tokens. A position pack costs 450 tokens. | The simplest test is to remove the paid refill. If retained, distinguish the source of energy across regeneration, skips, restarts and refunds. Test both paths. |
| Pass bonuses | Claim a shelf pack without an ad up to twice daily. The Pass also supplies ad-free energy, which reaches the same token path. | Give a fixed, visible alternative for both bonuses. A fixed coin reward helps only once the coin exchanges have changed. |
| Pass capacity | Store five shelf packs instead of three, an extra energy point and twelve hours of tray tokens instead of eight. | Ask about these separately. More storage has a different effect from granting a pack on demand. |

The key rules are in `core/src/flow-packs.ts`, `config-market.ts`, `flow-shop.ts`, `flow-arcade.ts`, `flow-ads.ts` and `config.ts`. The existing `PackOdds.tsx` already covers the ordinary, Star and position packs and the pity rule. Add the Pro guarantee anywhere that offer remains available.

**Get a written answer on indirect play rewards.** A 20-gem play pays no base tokens, yet advances Pass XP and the arcade goal. The free track awards packs and tokens, and the goal can award 60 tokens. A streak repair can preserve progress to a pack day. Bringing a fixture forward can advance promotion rewards. All-Comers accepts a 5,000-coin entry and can pay packs from four wins. Send examples of each type of exchange to the ratings body and keep its answers with the release notes.

[PEGI's published criteria](https://pegi.info/what-do-the-labels-mean) cover random items exchanged for money or in-game virtual currency, including card packs. For new submissions since June 2026, paid random items carry a PEGI 16 rating outside social casino games. PEGI also assesses time-limited offers and pressure to return separately. Include the 72-hour starter offer and the streak rules in the enquiry even if all paid pack routes change. The published criteria do not settle how every indirect chain above will be treated.

### 2 · Keep 99 and give the club a reason to spend

I reran [the pacing simulator](../../../../../apps/pixel-pitch/core/scripts/pacing-report.ts) for 365 days, using the same five seeds per profile in each run. The [original shop simulation](notes/pacing.md) reproduced the [version 12 balances](../../reference/pacing/pacing-report-v12.md) under config 13. For the [second run](notes/nopacks.md) I set the two coin pack limits to zero and changed nothing else.

| Club | Mean bank on day 365 at 27f9fae | Without coin packs | Median day with five 99s at 27f9fae | Without coin packs |
| --- | ---: | ---: | ---: | ---: |
| Idle, two visits | 69,087 | 303,070 | 196 | 184 |
| Casual, three visits | 265,242 | 389,770 | 132 | 167 |
| Casual, every ad | 2,337,252 | 3,607,608 | 133 | 161 |
| Engaged and skilled, six visits | 849,190 | 2,588,268 | 106 | 128 |

**Removing the purchases alone leaves the engaged club with 1,739,078 more coins and delays its full 99 line-up by 22 days.** The casual club takes 35 days longer. The idle result goes the other way, with wide variation across five clubs. Day 90 balances for the engaged profile are still close at 103,772 and 114,972. A short test could easily miss the year-end difference.

The [upgrade proposal](../../changes/2026-12-14-player-upgrades-and-coin-sinks.md) combines two decisions.

- **After 99.** A 99 can still improve if it has stars left. Training stops, but stars three through five unlock and improve the skill. Show the actual next gain from `nextStarGain` in `core/src/cards.ts`. At five stars, give a favourite player a career record, milestone or special shirt. Preserve the squad. The Tactics Room already offers another source of strength in the Gauntlet.
- **After the big purchases.** The default idle club has built 12.8 of 28 stand levels at a year, the casual club 24, and both richer profiles all 28. A general price rise would hit clubs that still have plenty to buy. Try a daily choice of a named duplicate for a specific skill upgrade or a missing player for a themed five. Then offer repeatable, optional club projects such as a new trophy display after each title. Check that the offers stay useful after all five players reach five stars.

For a follow-up beyond the named-offer comparison above, add a profile that buys only when the revealed players improve the squad. Track days to first promotion, five 99s, five fully upgraded starters, purchases after the last stand, spare cash and days with no useful purchase. Add a collector who keeps eligible Nations and Clubs squads. The existing engaged profile cleared zero Clubs rungs in the sampled weeks around days 90 and 180. A five built for rating alone tells us little about the appeal of themed ladders.

The measured balances are a sensitivity test. The scripts make fixed choices and use `claimAll`, which excludes goal claims, calendar claims and individual Pass tier claims. They do not model purchases or all player behaviour. In particular, they miss manual collection of the new daily Gauntlet goal. For reproducibility, both runs used seeds 7000–7004.

```sh
pnpm --filter @ld/pixel-pitch-core pacing 365 5
PACING_CONFIG='{"shelf":{"extraPacksPerDay":0},"market":{"proPack":{"perDay":0}}}' pnpm --filter @ld/pixel-pitch-core pacing 365 5
```

### 3 · Confirm the exact gem spend

Approve the [confirmation proposal](../../archive/2026-12-14-confirm-every-gem-spend.md) with a wider checklist. I found eight player-initiated spend types. Check energy in both Shop and Arcade, an extra arcade play, bench expansion, warm-up retry, buying a premium kit, changing club identity, early league kick-off and streak repair. The bench already asks. The kick-off sheet shows a price but lacks the resulting balance. The 30-gem option in `StreakStrip.tsx` is easy to miss in an audit of shop buttons.

Show the item, cost, balance afterwards, Cancel and a specific action. Leave free actions quick. Test double taps, cancellation, insufficient balance and a lost response. There is a server change here too. The current kick-off request in `app/src/features/game/api/game.live.ts` sends no fixture or quoted price. The server syncs and prices the current fixture in `api/cms/actions/game.ts` and `core/src/flow-kickoff.ts`. If the timer or another device advances the club, reject a changed fixture or higher price and ask again. I identified this risk from the code and did not reproduce a charge.

### 4 · Stage the next action, then the tiles

I would change the acceptance test in the [Club proposal](../../archive/2026-12-14-stage-the-club-screen.md). After founding a club and skipping the debut replay, I kept the guided hints on and dismissed introductory help. Ready now offered a cup tie, three packs and the arcade. Getting started and the pinned hint both asked me to open a pack. The daily challenge and league road also appeared before the league action.

| Emulated first visit | Visible height | Top of Kick off now | Top of tile grid |
| --- | ---: | ---: | ---: |
| [Pixel 7, Chromium](notes/club-chromium.png) | 839 px | 1,733 px | 1,987 px |
| [iPhone 15, WebKit](notes/club-webkit.png) | 659 px | 1,757 px | 2,011 px |

The tiles start **below** Kick off on both screens. Hiding three of seven tiles would move that button by zero pixels. A returning player benefits from a checklist. A new manager needs to know which action matters first.

**The current guidance does help.** I repeated the check with the first two quests marked complete. With hints on, [HintLayer](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/app/src/features/game/components/HintLayer.tsx#L68-L73) automatically scrolled Kick off into view at 424 px and 332 px respectively. With hints off, it stayed at 1,733 px and 1,757 px. Both engines still scrolled through intermediate positions with reduced motion enabled. Keep the highlight and an immediate way to reach the action. Avoid the long animated scroll for players who reduce motion.

Use the six guided steps already defined in `core/src/config-quests.ts`. Offer **Open a pack**, then **Sign a player**, then bring **Kick off your first league match** into the first viewport. Give each one primary action. Bring a feature into view when its step starts, so the player can complete it. Keep help, direct paths, skipped hints, expired timers and outstanding rewards reachable. Bring Ready now forward again for returning clubs.

Test whether a new manager can find the next action without scrolling or reading the same instruction twice. Compare time to first league kick-off, completed quest steps, a second visit and next-day return. Check players who skip the debut separately. In the simulator's opening sample, 39 of 40 average clubs earned promotion inside the opening run, with 12 matches and 36 minutes reported. That is too late to be the only measure of a useful first visit.

### 5 · Move the full-time summary ahead of real league rivals

The [full-time proposal](../../changes/2026-12-14-full-time-summary.md) is the most useful next football feature. A player who gets stuck needs a reason to try a different five. Start with a compact explanation and one action they can take, available after watching, skipping or returning to a result.

**Example for a scored live equaliser**

> Your free kick made it 2–2. Your starting five had two players out of position.
>
> **Review line-up**

Only show those lines when the saved result and starting line-up establish both facts. A narrow defeat against a weaker opponent can simply be an upset. Explain the pre-match odds without claiming a particular player caused the loss. Show a relevant alternative only if it is legal and improves the preview. Let the manager revisit the last result after auto-play moves on.

There is a trap in the proposed momentum graphic. In `core/src/match.ts` the game draws the scores first, then places goals and adds saves and misses. A chart of these events can describe the replay. It cannot explain how pressure caused the result. Use a **chances timeline** if players need one. There are no red-card events, and `GauntletMatchView.tsx` currently supplies zeroes for both expected-goal fields. Do not display those as match data. Test a draw, a goalless game, a late live winner, a skipped match and an unexpected loss.

I would pilot [real opponents](../../changes/2026-12-14-real-opponents.md) after this. The five league rivals are generated by tier. The proposal overstates the amount of new infrastructure required. [Level cups already select saved line-ups](../../../../../apps/pixel-pitch/api/cms/cup/opponents.ts) from `lineup_snapshots`, exclude the player's own club, omit owner IDs and fall back to generated sides. [Cup integration tests](../../../../../apps/pixel-pitch/api/tests/integration/cups-real.spec.ts) cover that route. Crew Clash also supports opposing crews as well as house crews.

Start with one recognisable rival for a league run. Freeze its line-up, rating and identity for fixtures, previews and the table. If every improvement immediately draws a stronger opponent, spending on the squad can feel pointless. Disclose that the opponent is a saved team. Cover a thin player pool, inappropriate club names, account deletion, privacy and replay consistency. Measure repeat encounters and promotion rates against the generated league before expanding.

#### Would goal replays be worth it?

**Try an optional, four-to-six-second pixel-art highlight from the full-time report.** I would start with one open-play move. A winger reaches the byline, a defender turns to cover, a team-mate arrives and the keeper commits. Try a tap-in, a diving save and a shot off the post. Let someone watch three versions in a row. Can they tell what happened without the text, identify their player and recognise the finish described by the commentator? If the football still feels convincing after repeated viewing, add more moves.

The old pitch view removed in `6f50f69` moved the ball from midfield towards goal over a 24-second match. It had no moving players. For a short clip, frame the last third from a slightly raised angle, use the club's colours and animate the few players affecting that chance. The existing [goal scene](../../../../../apps/pixel-pitch/app/src/features/game/lib/goal-scene.ts), [keeper poses](../../../../../apps/pixel-pitch/app/src/features/game/lib/goalkeeper-sprite.ts), ball, crowd and sound effects give a head start, particularly for a view facing goal. Budget for outfield running, planting a foot, striking and turning. A side view would need different keeper artwork too.

The [match engine](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/27f9fae3411a57773a7f42110cb21847662abf3c/apps/pixel-pitch/core/src/match.ts#L92-L104) records minute, side, player slot and outcome. It does not simulate trajectories or record a continuous passage of play. The [commentator](../../../../../apps/pixel-pitch/core/src/commentary.ts) already picks from [14 goal types, five save types and seven miss types](../../../../../apps/pixel-pitch/core/src/commentary-lines.ts), plus own goals, and sometimes adds a chance to a quiet game. Have it return the chosen play, participants and relevant finish detail alongside the words. Reuse those details for the clip, including the distinction between a shot in off the post and one that stays out. Repeated viewing should give the same play. Treat it as an illustrated reconstruction. Reproducing a player's exact mini-game input would need that play's recorded data.

For one developer familiar with the game, I would allow **two to four days** for a rough, one-angle test and roughly **two to four weeks** for a polished first set of 2D moves, integration and phone checks. These are planning ranges. Complete coverage of every line, every competition and old fixtures would take longer. A complete moving match needs credible movement for all ten players between events. True 3D adds models, animation, lighting, camera work and device testing. I would only invest in either after repeat use of highlights shows demand.

Offer **Watch highlights** at full time, starting with the decisive goal or closest chance in a draw. Keep Continue, Skip and the written report available. Avoid interrupting live moments or extending Gauntlet timers. Measure voluntary repeat viewing over several matches. This is an option to test alongside the full-time card. The decision to drop the continuous pitch view stands.

### 6 · Fix the Crew Clash test now

I reproduced the [reported failure](../../archive/2026-12-14-crew-clash-e2e-failing.md) at `app/tests/e2e/crews.spec.ts:109`. After the six-hour jump and reload, the duel was still waiting to reveal at 18:00. In a temporary copy I preserved every assertion and advanced the browser clock by 35 seconds after each mock-server jump. Reveal, match, arcade day and Sunday chest then passed in Chromium and WebKit.

That points to the two clocks and the cache. `useCrewClash` treats a response as fresh for 30 seconds of browser time. The test advances the mock server by hours while its cached answer can still be fresh. `useRefetchAt` skips boundaries already in the past. This evidence does not establish a production failure or a particular failing weekday.

Use a common clock helper or invalidate the affected cached views when the test advances mock time. Keep the original assertions. Separately test a real elapsed transition with the screen open and a cached return immediately across 18:00, in both UK summer and winter time. A longer real sleep would only slow the suite.

### 7 · Schedule the rest around evidence

| Proposal | Recommendation | What would justify the next step |
| --- | --- | --- |
| [Alerts and icon](../../archive/2026-12-14-notification-icon-and-missing-alerts.md) | Generate the Android silhouette through the brand build. Prioritise completed training and construction. Combine simultaneous finishes. Offer the weekly alert to eligible clubs. | The shared policy defaults to three per day and quiet hours of 22:00–08:00. Schedule a useful local morning reminder for the UK reset. Check cancellation after collection, disabled preferences, a locked phone, cold launch and the exact destination on both platforms. |
| [Shareable club card](../../changes/2026-12-14-shareable-club-card.md) | Offer it after promotion, a cup win or a personal best. Reuse the existing image sharing path. Keep another button off the first Club screen. | Check a long name, offline rendering, cancellation, a saved image and a store link. Keep private IDs out. Measure initiated shares and attributable visits separately. |
| [Localisation](../../changes/2026-12-14-localisation.md) | Try one store market with clear disclosure of the game's current language. Then translate one complete playing experience based on demand. | Compare installs and next-day use by language. Include commentary, config labels, plural forms, dates, notifications, long names and narrow screens before expanding. |
| [Silent sign-in](../../changes/2026-11-30-silent-sign-in.md) | Keep one-tap sign-in while measuring where saves fail. The account club wins in `api/cms/game/guest-link.ts`. Make the two-club case an explicit choice before linking. | Prove that an existing guest club survives cancellation, a reinstall restores the intended club, and a player can move between platforms. |
| [Pass price and second tier](../../changes/2026-12-14-pass-price-and-second-tier.md) | Test one price change once the rewards are settled. Hold the second tier. | Compare total net revenue per eligible player including displaced ads and gem purchases, day-seven return and next-season repeat purchase. |

**Pass maths.** At 35 daily gems versus 15, a complete 28-day season gives 980 versus 420. The daily uplift is at most **560 gems**. Fourteen premium tiers add 25 each, another 350. That gives up to **910 additional gems** on these two sources with all grants and tiers, against 1,200 in the £9.99 pack. A late purchase or missed days can reduce the daily value. Named signings, kits, coins and perks carry additional value.

At constant fees, £4.99 needs about 80% of the £3.99 buyer count to break even on Pass revenue alone. The [12 December base case](../2026-12-12-gameplay-and-growth/report.md) assumes 25,000 installs, 625 payers of any kind and 112,500 active days. At that conversion rate, a 1,000-install cohort yields about 25 payers before splitting by product or price. It can reveal a poor first session, but a handful of Pass purchases cannot settle a price test. Treat the £3,600 estimate as a scenario until there is cohort data.

## What I would watch in the next playtest

1. **First visit.** Ask a new manager to improve their squad and play a league fixture. Record the first unprompted tap, time to kick-off and where they look after the result.
2. **Return after a gap.** Put a finished training session, a ready tie and a new Gauntlet week on the same club. Watch whether the player recognises the most useful action and can return without losing their place.
3. **After three failures.** Ask what they think would improve their chances, then watch whether they change the team, retry unchanged or leave. Compare a short full-time explanation with the current result. Track the next visit as well as the next tap.
4. **Longer play.** Separate time spent making decisions from leaving auto-play running. In the week around day 180 the simulator budgets 157 minutes for casual and 534 for engaged play, using match plus line-up time. Those figures measure scheduled play. Only a playtest can show how much of it holds a manager's attention. Keep an on-screen session easy to end and resume.

## Evidence and limits

- Verified the checkout against GitHub `main` on 15 December. Reviewed the five Pixel Pitch updates from `8d17869` through `5dc5279`, the December reviews, all 12 open proposals and the two dropped match ideas. Used the repository defaults. Live configuration and production analytics were outside the review.
- `pnpm review` passed all 144 tasks, 122 from cache. The Pixel Pitch web build passed in live mode with local URLs and a chunk-size warning. All 312 API integration tests in 34 files passed against a local PostgreSQL database.
- The existing Chromium phone suite had 91 passes, two skips and the one Crew Clash failure above. Smoke tests passed. Separate temporary probes used mock saves, simulated time, failed responses and browser visibility events on Chromium and WebKit. The Crew Clash control run did not change the repository suite.
- No full tablet or multi-device browser run, physical phone, assistive technology, native payment, notification delivery, live account or Lighthouse testing. A simulated hidden tab does not establish what a suspended phone will do.
- The original review used temporary test probes and changed no product code, pricing or live data. The later prototype runs separately from the app.
