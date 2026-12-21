# Match reports and planned replays

Summary: How a match becomes a saved report with a replay planned for each chance, and how the app draws one.

Built in [M1](../../archive/2026-12-15-match-report-engine.md) of the [Matchday master plan](../../changes/2026-12-15-matchday-highlights-and-club-legacy.md).

## From a match to a report

The match engine still decides every score and event. Nothing below changes a result, pays anything or delays settlement.

1. **Commentary picks the play.** `commentate` (core `commentary.ts`) tells a fixture from its seed, `commentarySeed(fixture)` = `${no}:${kickoffAt}`. Each chance it tells carries a stable `id` (`eventIds`: side, minute, slot, kind, and a counter, so a saved goal or an added one never renumbers the rest), its `play` (the family of its lines and the position of each line in its pool, or `played` for a Big Chance or live moment told in its own words) and its `cast` (the slots of the shooter, the passer, the defender and the keeper). A chance invented only to fill a quiet report is `filler`: never count it in a career or an explanation.
2. **Replay planning picks the picture.** `planReplay(moment, seed)` (core `replay-plan.ts`) chooses a variation the two lines allow (`LINE_FITS`, `fittingVariations` in `replay-families.ts`), the flank (`mirrored`) and four movement parameters in -1..1, from a random stream of its own (`hashSeed('replay', seed, moment.id)`), so the words and the result never move. The descriptor is versioned (`REPLAY_VERSION`).
3. **The report keeps the day.** `buildMatchReport` (core `match-report.ts`) stores both sides as they lined up (`MatchTeamSnapshot`: name, crest, kit, formation, each player's name, catalogue id, shirt number, rating and look on the day), the score, how a tie was decided, rewards, the events, and every moment with its descriptor. Selling a player or changing a look later leaves it as it was. `REPORT_VERSION` is the shape's version.
4. **A changed result is a revision.** A Big Chance or live moment that changes a stored fixture writes `reviseMatchReport`: the same id, `revision + 1`, the moments told again, and each old descriptor kept where it still fits the new telling. A level cup tie's shoot-out (or ratings) writes `settleTieReport` the same way.

## Which matches, and their ids

| Competition | Id | Written when |
| --- | --- | --- |
| League | `league:<no>` | The match is played (an action or the catch-up), on the line-up it was played with |
| Debut | `debut` | The club is founded; its penalty revises it |
| Friendly | `friendly:<no>` | It is played |
| Level cup | `cup:<cup>:<week>:<startDay>:<round>` | The tie is played; a level tie is decided later by its shoot-out or on ratings |
| All-Comers Cup | `all-comers:<week>:<round>` | The tie is played, on the cup line-up |
| Gauntlet | `gauntlet:<matchId>` | The match is finished (or settled at its base result by the next kick-off), on the side it kicked off with (`GauntletMatch.side`) |

The rules describe what they settled; whoever saves the club writes the reports with the club's look. League matches come from the fixtures a request played (`settledReports`). Knockout ties come as `TieNews` on a flow's result and on `syncClub`'s (`tie-news.ts`), written by `tieReports` (`tie-reports.ts`) through the same `tieFixture` key the app tells them with, so a saved report reads as the one watched. The api does this in `saveClub` (`api/cms/game/mutate-club.ts`), in the action's transaction; the offline game does the same in `mock-store.ts`.

## Where they are kept

The `match-reports` collection is owned and server-written: one row per club and `reportId`, its summary in columns (competition, played at, opponent, score, result, favourite) and the whole report as JSON. Only the newest `matchday.history.keep` (60) are kept besides favourites (`reportsToPrune`). Account deletion, export and guest linking cover it as an owned collection.

| Read | Body | Answer |
| --- | --- | --- |
| `POST /api/game/reports` | `{ filter?, page? }`, filter one of `HISTORY_FILTERS` or `favourites` | `ReportPage`: 20 summaries, newest first, and `hasMore` |
| `POST /api/game/reports/one` | `{ id }` | `SavedReport`, or 404 `report-gone` once it is no longer kept |
| `POST /api/game/reports/favourite` | `{ id, favourite }`, with an Idempotency-Key | `FavouriteResponse` (`favourites` of `limit`); 404 `report-gone`, 409 `favourites-full` past `matchday.history.favourites` (10), 409 `history-off` when the switch is off. The club row is locked while favourites are counted. |

Each summary carries its key moment (`key`: `featuredMoment`, named by `momentLabel`). The app reads them with `useReportPage` and `useMatchReport` (`queries/use-reports.ts`). Every game answer marks them stale; an answer that played or changed matches reads the one on screen again (`takeAnswer`). The cache is per signed-in user and persisted, so a page or match seen once opens offline.

## Match history

`/history` (from League, Results, **All your matches**): the saved matches newest first, filtered All, League, Cups, Gauntlet, Friendlies or Favourites (`?filter=`), 20 at a time with **Older matches** for the next page. Each row has the rival, competition and day, the key moment, the score and result, and a star. `/history/:id` is the match: the score with its star, then full time as it was told (`FullTimeCard` without the advice, which is about the club as it is now). The star changes at once everywhere (`useFavourite`); a refusal puts it back and says why.

`config.matchday.switches` turns each part of the master plan on: `reports` and `history` are on.

## Drawing a saved moment

`sceneOf(report, moment)` (app `replays/from-report.ts`) turns a descriptor into a scene for the existing renderer (`drawReplay`): the family's own sequence for its variation where there is one (`sequenceFor`, `replays/sequences.ts`: all 27 families, three each, chosen by `freshVariations` so a match and the last few do not repeat), shaped by the descriptor's parameters without changing its finish, else the prototype's scene for its finish (`SCENE_FOR`), mirrored when planned so, with the moment's minute and words, the attacking side in its own strip as home (`clubKit`, kept apart from the defenders' by `matchKits`), both clubs' three-letter names and the score as the moment begins. A moment with no descriptor, or one planned by a newer app, has none: show its written lines only.

In the [replay viewer](prototype.md), **A sample match from its report** plays every chance of a made-up match (`sample-report.ts`) through `sceneOf`, as a saved report would be shown. The seed field changes the match.

## Live moments

`MatchReport.live` holds what the manager did in a match's live moment or Big Chance (`LiveMomentTrace`, core `live-trace.ts`): the outcome (scored, missed, let go, ran out), the attempts, and the shot, keeper, accuracy or run. The server works it out from the taps it checks and adds it as a revision after the score's own. The app draws a played moment with the shot where theirs went and gives a missed penalty or free kick a moment of its own (`replays/from-live.ts`). See [M3](../../changes/2026-12-15-live-reconstruction.md).

## Full time

`fullTime(report, config, context)` (core `full-time.ts`) gives the headline, the featured moment, a reel of up to five and the timeline; `matchAdvice` (core `full-time-advice.ts`) the observations the report and squad prove and one action. The app shows them in `FullTimeCard` (league, friendlies, debut, cup and All-Comers ties) and `ResultReplay` (the Gauntlet's one button, which turns auto-play off), playing highlights in `ReplayPlayer`. Fillers are never featured, reeled or put on the timeline. See [M2](../../changes/2026-12-14-full-time-summary.md).

## During a match

League, debut, friendly and cup commentary can use the matching saved report. After a recorded outcome, **Watch replay** opens only the latest revealed highlight. **Auto replays** opts into watching subsequent supported outcomes for this match. Closing or finishing a clip resumes commentary. Reduced motion keeps manual control. A live moment takes precedence once the commentary reaches it: before then (the debut's penalty is always at the end) the chances so far can be watched. Gauntlet playback remains on the result screen. A report that has ended (watched through or skipped) stops: it plays no more sounds behind the result or the highlights. Written commentary works without the report.

The replay, library and full-time switches default on for new configuration. Explicit server overrides win. Library off restricts playback to the first six families. The saved line-up supplies the ten players, shirt numbers, earned shirt trim, hair and skin colours. Sampled shots and keeper movement never modify the outcome. To regenerate visual evidence, run `pnpm --filter @ld/app-pixel-pitch test:e2e tests/e2e/replay-contact-sheets.spec.ts --project=phone` and inspect the Playwright attachments.

## Revisions and club records

Stable event IDs preserve the cast and action through a changed result. A changed score drops obsolete score-dependent context. Keep original reports for outstanding chances in club state so a pruned result can still reverse its career contribution. Old matches without evidence stay written only.

The club stores recent regulation-time margins plus an earlier running record. Revisions within the retained window replace the old margin. Each competitive match can nominate its last eligible goal. The newest three eligible matches in the server week supply choices. One confirmed pick per week keeps the selected scene and snapshots independently of rolling match history. The latest twelve winners appear in History, on the scorer's Legacy tab and at relevant player commemorations.

Saved sides hold catalogue identities, so re-signing restores a place. Saving does not change the current side. Loading resolves owned cards again and labels vacancies. The five slots are templates for the ordinary squad. The Gauntlet team picker can load the same templates into its draft and checks the ladder rule before use. Saving the draft leaves the league side untouched.
