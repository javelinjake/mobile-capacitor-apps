# Pixel Pitch

A pixel-art football club game: open packs, build a squad, play the league and cups on a timer, grow the stadium, join a crew, and climb the Gauntlet. Played in short visits, with plenty that runs while the app is closed.

- Code: `apps/pixel-pitch/` (`app`, `api`, `core` for the rules, `brand`, `art`)
- [Try the 2.5D highlights](reference/replays/prototype.md) to watch a goal, a save and a shot off the post. The viewer runs separately from the game.
- Run, build and release: [apps/pixel-pitch/app/README.md](../../../apps/pixel-pitch/app/README.md), [native release](../../native-release.md); playtest APKs: "Test APKs" in `AGENTS.md`
- How the documents here work: [product documents](../README.md)

Start with the [15 December review of main and the proposals](research/2026-12-15-main-review/report.md) for the follow-up on the Gauntlet fixes, named offers, first visit and pacing comparison. The [Gauntlet recovery fixes](archive/2026-12-15-gauntlet-finish-scope.md) are built; check them on a phone before release. The [12 December gameplay and growth report](research/2026-12-12-gameplay-and-growth/report.md) explains the original recommendations behind the proposals below.

<!-- docs:index -->

## Now

| Change | Status | Size | Summary |
| --- | --- | --- | --- |
| [Pixel Pitch — Matchday, Highlights and Club Legacy](changes/2026-12-15-matchday-highlights-and-club-legacy.md) | building | large | Build watchable match reports, targeted recruitment and lasting club and player history while retaining the 99 cap. |
| [Pixel Pitch reliability and match playback](changes/2026-12-16-game-reliability.md) | building | large | Bind decisions to the displayed game state, protect cached saves and verify match playback and long-term progression. |
| [Full-time summary: why you won or lost, and one thing to change](changes/2026-12-14-full-time-summary.md) | building | medium | Make full time a major part of Pixel Pitch. |
| [Goal replay pilot: a short pixel-art clip from the full-time report](changes/2026-12-15-goal-replay-pilot.md) | building | medium | Create an extensive replay library. |
| [M3 · Connect live moments to the replay](changes/2026-12-15-live-reconstruction.md) | building | large | Connect live moments to the replay. |
| [M9 · Economy, balance and additional recommendations](changes/2026-12-15-matchday-balance.md) | building | large | Economy, balance and additional recommendations. |
| [M0 · Fix the ball visibility and outstanding reliability issues](changes/2026-12-15-replay-inspection.md) | building | large | Fix the ball visibility and outstanding reliability issues. |
| [Player upgrades past 99, and ways to spend every coin](changes/2026-12-14-player-upgrades-and-coin-sinks.md) | agreed | large | A maxed player has nowhere to go, and coins pile up late in the game. Design first, then numbers in the config. |

## Proposed

| Change | Status | Size | Summary |
| --- | --- | --- | --- |
| [Paid routes to packs: what is left after the offers](changes/2026-12-15-paid-routes-what-is-left.md) | proposed | small | Bought packs are named offers now; decide the Pass's bigger shelf and send PEGI the indirect routes before the age-rating questionnaire. |
| [Real opponents](changes/2026-12-14-real-opponents.md) | proposed | large | League rivals are generated clubs, the same five for everyone in a tier; use real clubs' saved line-ups instead where there are enough. |
| [Shareable club card](changes/2026-12-14-shareable-club-card.md) | proposed | medium | An image of the crest, league and record, sent with the phone's share sheet. |
| [Localisation](changes/2026-12-14-localisation.md) | proposed | large | There is no translation layer: every word is in the code. Translate the store listing first, then build a shared layer. |
| [League Pass price test and a second tier](changes/2026-12-14-pass-price-and-second-tier.md) | proposed | small | The pass is 3.99, at the bottom of the usual range; test 4.99 or more in soft launch and consider a second paid tier. |
| [Pixel Pitch: silent sign-in with Play Games and Game Center](changes/2026-11-30-silent-sign-in.md) | proposed | medium | Sign in without a tap using Play Games and Game Center; phase 1 (one-tap Google and Apple) is already built. |
| [Fixture rows: keep what is read, prune the rest](changes/2026-12-16-fixture-retention.md) | proposed | small | League fixture rows grow by about 2.5 MB a club a year and nothing reads old ones; keep the current season and the recent list, prune the rest. |

## Health checks

| Document | Date | Summary |
| --- | --- | --- |
| [Pixel Pitch health check, 2026-12-16](health/2026-12-16.md) | 2026-12-16 | Result: partial |

## Playtests

| Document | Date | Summary |
| --- | --- | --- |
| [Pixel Pitch playtest, 8 December 2026](playtests/2026-12-08.md) | 2026-12-08 | Playtest of the grounds build: twelve notes, what changed for each, and two answers. |
| [Pixel Pitch playtest, 1 December 2026](playtests/2026-12-01.md) | 2026-12-01 | Pixel 11 playtest: what was fixed straight away and the plan for the rest. |

## Research

| Document | Date | Summary |
| --- | --- | --- |
| [Pixel Pitch design and UX review, 23 December 2026](research/2026-12-23-design-ux-review/report.md) | 2026-12-23 | The home screen puts Collect under eight other cards and outlines 13 at once; one collect card, one match card and one To do list fit on the first screen. Also seven bugs, including button styles that are overridden. |
| [Pixel Pitch and starter code review — 16 December 2026](research/2026-12-16-code-review.md) | 2026-12-16 |  |
| [Pixel Pitch save growth, new to five years](research/2026-12-16-save-growth/report.md) | 2026-12-16 |  |
| [Pixel Pitch review of main and the December proposals](research/2026-12-15-main-review/report.md) | 2026-12-15 | The earlier fixes are on main. Separate Gauntlet taps across clubs, settle the remaining paid rewards and try an optional replay alongside the full-time summary. |
| [Matchday and club legacy review, 15 December 2026](research/2026-12-15-matchday-review/report.md) | 2026-12-15 |  |
| [Pixel Pitch: product review, 12 December 2026](research/2026-12-12-first-review.md) | 2026-12-12 | First review (12 December): gameplay, comparisons, features, revenue and usage, from the code plus quick online research. Superseded where the deep report corrects it. |
| [Pixel Pitch plays fair but hides its football](research/2026-12-12-gameplay-and-growth/report.md) | 2026-12-12 | Deep research (12 December): fair and deep but hides its football; four routes from money to packs; features ranked; year-one revenue and usage; growth and soft launch. |
| [Pixel Pitch needs retention before revenue](research/2026-12-07-business-model/report.md) | 2026-12-07 | Business model review (7 December): a pass plus gems, no loot boxes, small expected size; retention before revenue. Partly corrected by the 12 December report. |

## Reference

| Document | Date | Summary |
| --- | --- | --- |
| [Player careers and special shirts](reference/CAREERS.md) |  | How a footballer's record for the club is counted from saved match reports, how milestones are marked, and how special shirts are earned and worn. |
| [Costly actions and lost answers](reference/COSTLY-ACTIONS.md) |  |  |
| [Pixel Pitch: crews handover](reference/CREWS.md) |  | Crews, the Super Computer Clash and the Crew Clash: what was built, milestone by milestone. |
| [Device budgets](reference/DEVICE-BUDGETS.md) |  |  |
| [Pixel Pitch: the long game, handover](reference/ENDGAME-HANDOVER.md) |  | What was built from the long-game plan, milestone by milestone. |
| [Pixel Pitch: a longer first session, club grounds, and news that is never lost](reference/GROUNDS.md) |  | A longer first session, club grounds and news that is never lost: what was built. |
| [Mock and live parity](reference/MOCK-LIVE-PARITY.md) |  |  |
| [Matchday balance across 200 club-years](reference/pacing/legacy-distribution-v13.md) |  |  |
| [Pixel Pitch late-game report: Player Requests and club projects (15 December 2026)](reference/pacing/legacy-report-v13.md) |  | A year of five late-game profiles under four configs (the game as it was, requests alone, projects alone, both), for M9's economy check of M7 and M8. |
| [Pixel Pitch pacing report, config version 10 (11 December 2026)](reference/pacing/pacing-report-v10.md) |  | Pacing simulation at config version 10, with the Gauntlet's first numbers. |
| [Pixel Pitch pacing report, config version 11 (11 December 2026)](reference/pacing/pacing-report-v11.md) |  | Pacing simulation at config version 11, Gauntlet on. |
| [Pixel Pitch pacing report, config version 12 (11 December 2026)](reference/pacing/pacing-report-v12.md) |  | Pacing simulation at config version 12: Gauntlet on, 60-place bench. Coin banks on day 365 per profile. |
| [Pixel Pitch pacing report, config version 13 with named offers (15 December 2026)](reference/pacing/pacing-report-v13.md) |  | A year with the new Extra, Pro and Position offers on main, compared with the previous shop in the December review. |
| [Match reports and planned replays](reference/replays/match-reports.md) |  | How a match becomes a saved report with a replay planned for each chance, and how the app draws one. |
| [Pixel Pitch 2.5D replay viewer](reference/replays/prototype.md) |  | Run the offline three-chance demo, inspect the movement and decide whether to offer highlights at full time. |

## Archive

| Change | Status | Date | Summary |
| --- | --- | --- | --- |
| [The design review's five steps](archive/2026-12-23-design-review-changes.md) | built | 2026-12-23 | A new home screen (Collect, the match, one To do list), the result first at full time, calmer screens, and the bugs found by the 23 December design review. |
| [M8 · Repeatable club projects](archive/2026-12-15-club-projects.md) | built | 2026-12-15 | Repeatable club projects. |
| [Keep Gauntlet finishes separate when switching clubs](archive/2026-12-15-gauntlet-finish-scope.md) | built | 2026-12-15 | Keep the original taps and retry key for one club’s match without reusing them for the next account on the device. |
| [Gauntlet fixes from the 15 December review](archive/2026-12-15-gauntlet-review-fixes.md) | built | 2026-12-15 | A lost finish never strands a match, nothing kicks off while hidden, one match at a time, the moment under reduced motion, Monday's new week, and the Tactics Room link. |
| [M1 · Build the production replay engine](archive/2026-12-15-match-report-engine.md) | built | 2026-12-15 | Build the production replay engine. |
| [M6 · Player careers, milestones and special shirts](archive/2026-12-15-player-careers.md) | built | 2026-12-15 | Player careers, milestones and special shirts. |
| [M7 · Targeted recruitment and specific player purchases](archive/2026-12-15-player-requests.md) | built | 2026-12-15 | Targeted recruitment and specific player purchases. |
| [Three playable 2.5D highlights](archive/2026-12-15-replay-prototype.md) | built | 2026-12-15 | A standalone viewer shows a first-time goal, a fingertip save and a curling shot off the post, with slow motion and scrubbing. |
| [M5 · Match history, favourites and memorable moments](archive/2026-12-15-report-history.md) | built | 2026-12-15 | Match history, favourites and memorable moments. |
| [Close the routes from paid money to random packs](archive/2026-12-14-close-paid-routes-to-packs.md) | built | 2026-12-14 | Packs are never sold, but money can still reach random packs four indirect ways, which PEGI may rate as paid random items (age 16). |
| [Confirm before every gem spend](archive/2026-12-14-confirm-every-gem-spend.md) | built | 2026-12-14 | Only buying a bench place asks first; the arcade refill and plays, warm-up retry and club look spend gems straight away. |
| [Crew Clash e2e test fails](archive/2026-12-14-crew-clash-e2e-failing.md) | built | 2026-12-14 | The test that plays a week against a house crew fails, with or without the Gauntlet, and was not caused by the recent work. |
| [A Gauntlet that plays with the screen off](archive/2026-12-14-gauntlet-off-screen.md) | dropped | 2026-12-14 | Dropped: the Gauntlet is played on screen and stays that way. |
| [Notification icon, and alerts for a finished build, training and the new Gauntlet week](archive/2026-12-14-notification-icon-and-missing-alerts.md) | built | 2026-12-14 | Android shows no game icon in the top bar, and three alerts that matter are not scheduled yet. |
| [Stage the club screen for a new club](archive/2026-12-14-stage-the-club-screen.md) | built | 2026-12-14 | The first session is staged already, but a new club sees every tile on the club screen on day one. |
| [A watchable match with players moving on a pitch](archive/2026-12-14-watchable-match.md) | dropped | 2026-12-14 | Dropped: the text report stays and can be skipped; only a full-time summary is added. |
| [Pixel Pitch: a reason to come back, number formatting, and cup timing](archive/2026-12-11-return-session.md) | built | 2026-12-11 | A reason to come back: the Gauntlet, the Tactics Room and the Ready now list, number formatting everywhere, and cup timing. |
| [Pixel Pitch: the long game](archive/2026-11-30-the-long-game.md) | built | 2026-11-30 | The plan for the long game (stadium stands, level cups, All-Comers, Star Signings, 60-place bench to come): every milestone built. |

<!-- /docs:index -->
