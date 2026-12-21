# M1 · Build the production replay engine

Status: built
Size: large
Summary: Build the production replay engine.

[Master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md) · How it works now: [Match reports and planned replays](../reference/replays/match-reports.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## Progress on main

- **Core foundation (3.1–3.3).** Every moment of the written report has a stable `id` (a chance takes its event's id from `eventIds`, which survives a saved goal or an added one), its `play` (the family and the positions of its two lines) and its `cast` (the slots involved). Chances added only to fill a quiet report are marked `filler`. `replay-families.ts` names the 27 families and 81 variations and, line by line, which variations each commentary line can be shown with; `planReplay` picks a fitting variation, the flank and the movement from a random stream of its own, so the words and result never change. `match-report.ts` builds a versioned `MatchReport` with both sides' `MatchTeamSnapshot` (players, ratings, looks and shirt numbers on the day) and revises it when a played chance changes the result, keeping each replay that still fits. The cup-tie fixture builder moved from the app to core (`tieFixture`), and a level cup's tie is now told by a key and time the server can rebuild (`cupTieKey`, the response's `now`). The commentary text of existing matches is unchanged.
- Three variations have no line that can tell them yet: rebound B and C, penalty B. The core test lists them; M4 adds their lines.

- **Saved reports (3.4–3.5, league side).** The owner-scoped, server-written `match-reports` collection keeps one row per match (`reportId`), with its summary in columns and the whole `MatchReport` as JSON. `saveClub` saves the report of every match a request settles, the catch-up's on the line-up the club came back to and an action's own (debut, friendly) on the line-up it played (`settledReports`), and writes the next revision when a Big Chance or live moment changes a stored fixture. Only the newest `matchday.history.keep` (60) are kept besides favourites (`reportsToPrune`). `POST /game/reports` (`{ filter, page }`) and `POST /game/reports/one` (`{ id }`) read them; the offline mock keeps them the same way (`mock-reports.ts`). `config.matchday` holds the switches for each part of the plan (only `reports` is on) and the history limits. Account deletion, export and guest linking cover the collection as an owned one.

- **Knockout ties (3.5, cups).** The rules describe every tie they settle (`TieNews` on a flow's result and on `syncClub`'s): a level cup tie played now or by the catch-up, an All-Comers tie, a finished Gauntlet match. `tieReports` writes them with the club's look, through the same `tieFixture` key the app tells them with, so a saved report reads as the one watched. A level cup tie is reported when it is played, and its shoot-out (or ratings) writes the next revision with `decidedBy`, `shootout` and `advanced`. The Gauntlet now keeps the side a match kicked off with (`GauntletMatch.side`) so its report has the right players; a match kicked off before that has none. Report ids: `cup:<cup>:<week>:<startDay>:<round>`, `all-comers:<week>:<round>`, `gauntlet:<matchId>`.

- **Drawing a saved moment (3.1, renderer).** `sceneOf` turns a moment's descriptor into a scene for the existing renderer: the authored scene for its finish, mirrored as planned, with the moment's minute, words and score as it begins, the attacking side in its own strip (`clubKit`, `matchKits` keeps clashing strips apart) and both clubs' short names. A moment without a descriptor, or planned by a newer app, keeps its written lines only. The replay viewer's **sample match** plays a made-up match's report through it. The app reads saved reports with `useReportPage` and `useMatchReport`, and every game answer marks them stale (3.5).

Built. Handed on: the full-time and level cup screens reading the saved report instead of what the screen kept (M2); a played chance that did not change the score recorded on the report (M3); each family's own sequences and the movement parameters (M2, M4).

## 3. Phase 1 — Build the production replay engine

**Priority: High. Establish the shared foundation before authoring the complete animation library.**

### 3.1 Separate football outcomes from presentation

The existing match engine determines scores and creates events. The commentator then chooses the football action and wording.

Retain that model.

The replay system will reconstruct the selected football action using a deterministic, versioned description of the play.

| Layer | Responsibility |
|---|---|
| Match engine in `core` | Scores, timing, outcomes, chances and participating player slots |
| Commentary in `core` | Selects the play family, participants and accurate description |
| Replay planning in `core` | Selects a compatible variation, movement parameters and finish |
| Replay renderer in `app` | Animates the provided description |
| API | Saves authoritative match reports, revisions and career contributions |

The animation must never determine a score, change an outcome, award currency or delay settlement.

### 3.2 Introduce a versioned match report

Add the following conceptual types to Pixel Pitch core.

| Type | Purpose |
|---|---|
| `MatchReport` | Stable identity, competition, result, rewards, teams, moments and summary |
| `MatchTeamSnapshot` | Formation, starting players, names, appearance, shirt numbers, kits and relevant pre-match strengths |
| `ReplayDescriptor` | Play family, variation, seed, participants, finish detail and renderer version |
| `ReplayAction` | A pass, touch, dribble, challenge, shot, save, rebound or reaction |
| `LiveMomentTrace` | Validated information about a manager's played chance |
| `FullTimeSummary` | Verified observations, decisive moment and suggested next action |
| `CareerContribution` | Player statistics attributable to this particular report |

Each saved moment needs a stable identity independent of its minute. Multiple events can occur in the same minute.

Save compact descriptions and relevant starting data. Generate the animation frames locally.

Preserve the following information when a match is played.

- Both clubs' names, crests and kit colours.
- Starting formations and player identities.
- Player appearances, shirt numbers and positions.
- Pre-match odds and genuine tactical modifiers when available.
- Relevant team strengths, chemistry, skills and warm-up effects.
- Final score, rewards and competition consequences.
- The exact commentary selection and replay descriptor.
- Live-moment decisions and the final revision of the result.

Changing a player's current appearance, selling them or changing formation must leave historical reports intact.

### 3.3 Make commentary and animation agree

The current commentator selects from separate pools of setup and outcome sentences. Extend those selections with stable identifiers and compatible football details.

For example, a commentary line describing a curling effort going in off the post must select a compatible finish that actually hits the post.

The same rule applies to near-post shots, chips, deflections, keeper errors, saves tipped behind, rebounds and own goals.

- Select structured football details before constructing the final sentence.
- Preserve the existing score and match-event generation.
- Use a separate seeded random stream for visual selection.
- Keep current commentary available where a compatible animation has yet to be authored.
- Mark chances added purely to make a quiet written report interesting. Exclude these from career statistics, factual performance analysis and decisive highlights.

### 3.4 Save reports across competitions

Use the existing owned fixture records for league fixtures, debut matches and friendlies. Add report references and versioned snapshots without changing their existing numbering.

Introduce an owner-scoped, server-written match report collection for cross-competition history and durable presentation data.

| Competition | Required work |
|---|---|
| League | Capture reports at settlement and update them when a live or banked chance changes the result |
| Debut | Preserve the introductory experience and its free retry |
| Friendlies | Save the report using the existing negative fixture numbering |
| Level cups | Replace reliance on temporary screen memory with saved reports |
| All-Comers Cup | Save the selected line-up, opposition, match and qualification outcome |
| Gauntlet | Capture the side at kick-off and final report at settlement, including the ladder, week, rung and attempt |
| Automatically played fixtures | Generate the same compact report from the authoritative match data during catch-up |

Show shoot-out scores and ratings-based advancement distinctly from regulation-time scores. Do not invent individual penalties where they were never recorded.

Crew Clash football animation can be reconsidered separately once its duel results retain the necessary event data.

### 3.5 Handle changed results safely

A match can change after a banked Big Chance or live moment.

- Keep a stable report ID and increment its revision when the result changes.
- Preserve unaffected replay descriptors.
- Replace the appropriate conceded goal with a save when a defensive chance succeeds.
- Insert a successful attacking chance at its recorded minute.
- Record unsuccessful played chances where supported, without altering the score.
- Update decisive highlight, written commentary, summary and career records together.
- Ensure a successful second attempt supersedes the previous failed attempt for result presentation.
- Invalidate the correct cached report on every device.

Older matches without sufficient data continue to offer their written report. Do not manufacture historical player statistics or imply that generated scenes are exact recordings.
