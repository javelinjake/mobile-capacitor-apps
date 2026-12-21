# Pixel Pitch: a reason to come back, number formatting, and cup timing

Status: built
Size: large
Summary: A reason to come back: the Gauntlet, the Tactics Room and the Ready now list, number formatting everywhere, and cup timing.

Built on 11 to 14 December 2026 (config version 13). The text below is the spec as it was written, with its "Built so far" notes.

Spec, 11 December 2026. It covers three things from a playtest on Jake's phone:

1. **Coming back is thin.** After 5+ hours away there were a few minutes of things to do: one league match (skipped), and little else. There should be something meaningful to do with no waiting. The league schedule itself is fine.
2. **Numbers print with float noise.** The All-Comers Cup shows "−6.5999999999999994 weaker". Percentages and decimals should be formatted one way everywhere, by a shared helper.
3. **Cups don't say when the next tie is.** "No more ties today. Back tomorrow." gives no time. The daily limit is fine; the timing should be obvious.

Part 1 was settled in chat on 11 December, using `reference/pacing/game-config-v10.json` and `reference/pacing/pacing-report-v10.md`: the Gauntlet (three weekly ladders that play themselves), the Tactics Room and the "Ready now" list. All six build steps are built and the Gauntlet is switched on (config version 13); see "Built so far" at the end of Part 1. Parts 2 and 3 are built.

---

## Background: what the game has today

So a chat without the code has the picture. All numbers come from the game config (`apps/pixel-pitch/core/src/config*.ts`).

**The game.** A football manager and card game. You own a five-a-side club, collect players from packs, pick a formation and a line-up, and play league matches. A match is decided at kick-off (server-side, from a seed) and replayed as a text report, with one "live moment" (a big chance you play as a mini-game: penalty, free kick, run at goal).

**What refills while you're away, and the timers:**

| Thing | How it works | After 5 hours away |
|---|---|---|
| League matches | Kick off every 3 h; 2 extra early kick-offs a day (free at first, then gems) | 1–2 matches to watch or skip |
| Pack shelf | 1 free pack every 4 h, holds 3 (5 with the Pass) | 1 pack |
| Arcade energy | 1 point every 90 min, max 6 (7 with the Pass); a play pays coins, Pass XP and tokens | 3 plays |
| Friendlies | 5 a day, pay coins; no league points | up to 5 (but they are only a match to watch) |
| Level cup | 1 tie a day, weekly cups from Monday | 1 tie, or none if already played today |
| All-Comers Cup | Coin entry, 2 ties a day, until 3 wins or N defeats, against other players' cup teams | 0–2 ties |
| Stadium, grounds, Training Ground, Academy | Build and training timers; one build slot | maybe 1 thing to collect and restart |
| Daily goals, League Pass, calendar | Claims | a few taps |
| Crews | Weekly crew games and treasury | a check-in |

**The gap.** Everything is gated by a timer or a daily cap. That's right for the economy, but it means a return session is a queue of short claims, and once they're done there is nothing to do except wait. The one thing with real decisions (the line-up for the next match) only matters every 3 hours, and a match can be skipped in one tap.

**Rules any answer must follow** (from `AGENTS.md`):
- Game rules live in `core` as pure, deterministic functions of `(state, config, now, seed)`. The app uses them for previews, the api for outcomes.
- Anything that grants a reward is a server action: authenticated, idempotent, rate limited. The server owns time.
- Every number lives in the config.
- Works offline-first: screens render from cached data. A mode with no rewards can run fully on the phone.

---

## Part 1: something to do with no waiting (steps 1 and 2 built)

### What was decided

- Build the **Gauntlet** (1A), the **Tactics Room** that goes with it (1B) and the **"Ready now" list** (1C). Squad challenges come next and are not specced here.
- The Gauntlet is a **ladder**, not a run. A defeat doesn't end anything: you stay on the same rung until you beat it.
- **It plays itself**, but only while the app is open. Nothing can be skipped.
- **Difficulty is the limit**, not a timer or a daily cap. Opponents get stronger every rung, for ever, so every squad gets stuck somewhere.
- **Three ladders:** Mixed, Nations and Clubs. The player picks any nation and any club.
- **Rewards never run out.** Every rung pays up to rung 20, then a chest every 10 rungs for ever. A rung pays once a week.
- **Everything resets on Monday** with a new theme, so everyone starts from easy again with fresh rewards.
- **Ratings stay capped at 99.** After that, a squad keeps growing in the Gauntlet through the Tactics Room and through the Nations and Clubs ladders.

### What the config and the pacing report say

These are the facts the numbers below are built on (`reference/pacing/game-config-v10.json`, `reference/pacing/pacing-report-v10.md`).

- **Squads hit the ceiling fast.** Line-up average is about 94 on day 30 and 99.0 by day 180. All five players are 99 by about day 115 to 150. Without something else to grow, every club would stall on the same Mixed rung every week.
- **Opponents past 99 are already normal.** League rivals go up to 125 (`league.rivalMaxRating`).
- **A 20-point gap doubles expected goals** (`match.doublingGap`). So an opponent 20 points stronger is very hard to beat and one 40 points stronger is close to impossible. That is what makes the ladder stop people.
- **Coins.** A casual club earns about 100,000 coins a week at the start and about 290,000 a week late on.
- **Things to spend coins on run out at about a year.** Stands, the stadium, the four buildings and the looks add up to about 9.2 million coins. The ad-watching profile has every stand and building at its top level by day 365.
- **A watched match takes about 3 minutes** (the opening run: 12 matches in 36 minutes for the average profile).
- **The moment already has a 10-second decision** (`moments.decideSeconds`), and the All-Comers Cup already has "one nation" and "one album team" rules. The Gauntlet reuses both.

---

### 1A. The Gauntlet

**In one line.** Three ladders of matches against opponents who get stronger every rung. You climb until your squad can't win, then come back with a better one.

It opens at league tier 2 (`gauntlet.openTier`), after the first promotion.

#### The three ladders

| Ladder | Line-up rule | First opponent | Each rung adds |
|---|---|---|---|
| Mixed | Any legal line-up (your best team) | 40 | 2 |
| Nations | All five from the same nation. The player picks any nation | 36 | 3 |
| Clubs | All five from the same album team. The player picks any team | 36 | 3 |

- Each ladder has its own progress, rewards and table.
- One ladder plays at a time.
- Nations and Clubs use the rules the All-Comers Cup already has (`oneNation`, `oneTeam`). Reuse that check; don't write a second one.
- Nations and Clubs unlock when the player owns a legal five. A locked ladder shows the closest: "Northvale: 4 of 5". There are four nations (Northvale, Emberland, Greenmoor, Solaria).
- The nation or team can be changed whenever the line-up can. Progress belongs to the ladder, not to the nation or team. Nothing stores the choice: the server reads it from the line-up (all five from one nation is that nation).
- An album team has six players, so a Clubs side needs five of the six. That makes Clubs the long-term ladder: it rewards finishing album teams.

#### Rungs and difficulty

- Rungs count up from 1. There is no top rung and no cap on opponent strength.
- Opponent strength is `startStrength + (rung − 1) × stepPerRung`, set per ladder in config.
- The opponent on a rung is generated from `(week, ladder, rung)`: its strength, formation and names. Everyone faces the same opponents that week, which keeps the table fair. These are generated sides, not other players' teams.
- Only a win clears a rung. After a draw or a defeat the same rung is played again, with a new seed for each attempt.

**What counts towards your strength in the Gauntlet:**

| Counts | Doesn't count |
|---|---|
| Ratings, stars and training | The warm-up mini-game (there isn't one: it would stop auto-play) |
| Chemistry, album bonus and formation edges | The Manager's Office warm-up (league only) |
| Skills that apply to every match | The Big game skill (cups and crew games only) |
| The Tactics Room (1B) and the week's theme | Prestige coin bonus (Gauntlet coins are flat) |

#### The loop

1. **Between-games window (10 seconds, `gauntlet.lineupWindowSeconds`).** Shows the next opponent, their strength and formation, the win odds, your line-up and a countdown. Three buttons:
   - "Change team" opens `KickoffSheet`, filtered to the ladder's rule. The countdown pauses while the sheet is open.
   - "Best team" picks the strongest legal line-up (`bestFormation` within the ladder's rule).
   - "Stop" ends auto-play.

   If nothing is tapped, the match kicks off with the same line-up as before.
2. **The match.** It plays for `gauntlet.matchSeconds` (75 to start), with the report spread over that time. No skip and no fast-forward. No adverts between Gauntlet matches and no gem shortcuts.
3. **The moment.** One per match, at a minute chosen by the seed: a penalty, free kick or run at goal (never a save, so it is always a goal for us). It appears with the existing 10-second decision (`moments.decideSeconds`).
   - Tapped in time: the player plays the mini-game (`LiveMoment`) and the match clock waits.
   - Not tapped: the chance is gone and the match carries on.
   - A scored moment adds one goal. A missed or ignored moment costs nothing.
   - It gets harder with the rung: `rung × gauntlet.momentDifficultyPerRung`, up to `minigames.difficulty.max`. The Clinical skill still makes it easier.
4. **The result.** A win pays the rung's reward if one is due and moves to the next rung. Anything else stays on the same rung.
5. Back to step 1.

**Auto-play stops when:**

- **Three matches in a row on the same rung end without a win** (`gauntlet.stopAfterWinlessMatches`). Draws count, or a run of draws would never end. The "Stuck on rung 23" screen shows the odds, links to what makes the squad stronger (packs, training, the Tactics Room, change team) and a "Keep trying" button, which starts another three.
- The player taps "Stop".
- The player leaves the Gauntlet screen, or the app goes to the background. No new match starts until the screen is open again.

**A match left unfinished.** Finishing is something the phone sends, so if the player leaves, nothing sends it. A match whose time is up is settled at its base result, moment missed, the next time the player kicks off or opens the Gauntlet. `kickOffGauntlet` already does this; the api's read does the same.

The screen stays awake while auto-play is on.

#### Rewards

- A rung pays **only the first time it is cleared each week**. Replays, draws and defeats pay nothing.
- **Rungs 1 to 20** (`rungRewardsUntil`): every rung pays `300 + 20 × rung` coins.
- **A head start each Monday** (`headStart: 0.5`). A week starts at half of last week's best rung on that ladder, and the rungs it skips are paid at once. A strong squad is not made to replay 30 easy rungs every week. Brought forward from "Check after the first playtest".
- **Every 10th rung, for ever** (`chestEvery`): a chest of `1,000 + 100 × rung` coins and one pack. Rungs 10 and 20 pay both.
- Every first clear also pays 1 Pass XP (`pass.xp.gauntletRung`).
- No gems, no star packs, no named players, and no league points, promotion or cup progress.
- **Table badge.** The top three on each ladder's weekly table get a badge (`gauntlet-podium`), the same way the daily challenge gives `challenge-podium`. No item prizes for rank in v1.

What that pays a ladder in a week:

| Rungs cleared | Coins | Packs |
|---|---|---|
| 13 | 7,720 | 1 |
| 15 | 8,900 | 1 |
| 20 | 15,200 | 2 |
| 30 | 19,200 | 3 |
| 40 | 24,200 | 4 |
| 50 | 30,200 | 5 |

Against a casual club's weekly coins (estimates, to be confirmed by the simulation):

| Club | Likely climb | Gauntlet coins a week | Share of the week's coins |
|---|---|---|---|
| First week | Mixed 13 | 7,720 | about 8% |
| Day 30 | Mixed 34, Nations 15 | 28,100 | about 18% |
| Late (all 99s) | Mixed 40, Nations 30, Clubs 30 | 62,600 | about 22% |

The aim is that the Gauntlet is a useful top-up of about a fifth, not the main source of coins. The climbs assume a squad gets stuck against an opponent about 12 points stronger.

**Why this is safe:** income depends on how high the squad can climb, and each rung pays once a week. A phone left running can't earn more than the squad is good for.

#### The week

- The Gauntlet week starts on **Monday at UK midnight**, on the same clock the cups use (`cupDay`). `nextCupWeekStart` in `core/src/cup.ts` gives the moment, next to `nextCupDayStart`.
- A reset puts every ladder back to rung 1 (or its head start) and makes every reward available again.
- **Themes.** One theme a week, taken in order from `gauntlet.themes`. A theme is a name, a featured nation and a featured album team. A line-up from the featured nation or team gets +3% strength on its ladder (`themeBoost`). A theme never restricts which nation or team can be played. On the Mixed ladder it is a name only.
- Eight themes to start, two for each nation, each with an album team of that nation (`northvale-1` and so on, as `albumSets` names them). A test checks every theme's team exists. With eight, a theme comes round every two months.
- The Gauntlet screen shows the theme and a countdown to the reset (the existing `Countdown`).

#### Weekly table

- One table per ladder. The score is the highest rung cleared; ties go to whoever got there first.
- Two views of the same data: Everyone and Crew (crews open at tier 3).
- Reuse the All-Comers board.

#### Rules and server

Pure functions in `core/src/gauntlet.ts` (built):

- `gauntletOpponent(week, ladder, rung, config)` and `gauntletRating`.
- `gauntletReward(rung, config)`: what a first clear of this rung pays, or nothing.
- `gauntletSide(ctx, ladder, week, formation, lineup)`: checks the ladder's rule and gives the strength with the Tactics Room and theme applied. `gauntletBest` and `gauntletAutoPick` are "Best team".
- `gauntletTheme(week, config)`, `gauntletLadderStatus` (open, or "4 of 5"), `gauntletStuck`.
- `startGauntletWeek`, `kickOffGauntlet` and `finishGauntletMatch`: what the two actions below run.

**Where progress is kept.** A new per-user collection, `gauntlet-runs`, declared with `ownedCollection(...)`: one row per club, week and ladder (the `GauntletRun` type: rung, start, winless, played, clearedAt, and the match in play). The weekly tables (Everyone and Crew) are queries on it. It needs integration tests that one player cannot read or change another's row.

Two server actions, both authenticated, idempotent and rate limited:

- **Kick off.** Checks the line-up is legal for the ladder. Makes the match from a server seed for `(user, week, ladder, rung, attempt)` and works out the base result. Returns the report and the minute of the moment. Refused while another Gauntlet match is still playing; one whose time is up is settled first.
- **Finish.** Accepted only once the match's playing time has passed on the server clock (allowing `minigames.clockSlack`), so a script can't climb faster than a phone. Takes the moment's result. The final score is the base result plus at most one goal. Updates the rung and the winless count, and grants any reward, keyed by `(user, week, ladder, rung)` so it can only be paid once.

**The match length is the Gauntlet's own number.** A league match has no fixed length: each line of the report has its own delay in `MatchTextReplay.tsx`. So the Gauntlet does not reuse it. `gauntlet.matchSeconds` sets how long a Gauntlet match lasts, the app spreads the report over it, and the server refuses a finish before it (less `minigames.clockSlack`).

**Trust in the moment.** The server can't watch a tap game, so the moment is capped at one goal a match. The server replays the taps with the moment's seed, as for every other play (`scorePlay`, with `minigames.minTapGapMs` and `clockSlack`), and refuses a play longer than the match. Log moment score rates per account. No automatic action in v1.

**Offline.** The Gauntlet pays rewards, so matches need a connection. Offline, the screen shows the cached ladders, progress and table with "Connect to play".

#### Config

A new `gauntlet` block:

```json
"gauntlet": {
  "enabled": false,
  "openTier": 2,
  "lineupWindowSeconds": 10,
  "matchSeconds": 75,
  "stopAfterWinlessMatches": 3,
  "momentDifficultyPerRung": 0.02,
  "rungRewardsUntil": 20,
  "chestEvery": 10,
  "themeBoost": 0.03,
  "headStart": 0.5,
  "ladders": {
    "mixed":   { "startStrength": 40, "stepPerRung": 2 },
    "nations": { "startStrength": 36, "stepPerRung": 3 },
    "clubs":   { "startStrength": 36, "stepPerRung": 3 }
  },
  "rewards": {
    "rung":  { "coinsBase": 300,  "coinsPerRung": 20 },
    "chest": { "coinsBase": 1000, "coinsPerRung": 100,
               "rewards": [{ "kind": "packs", "amount": 1 }] }
  },
  "podium": { "top": 3, "badge": "gauntlet-podium" },
  "themes": [
    { "id": "northern-lights", "name": "Northern Lights", "nation": "Northvale", "team": "northvale-1" },
    { "id": "ember-nights", "name": "Ember Nights", "nation": "Emberland", "team": "emberland-2" }
  ]
}
```

- `enabled` is off in the shipped config until the screens exist: no ladder opens and the Tactics Room stays off the grounds (`openBuildings`). The pacing report switches it on.
- Each ladder's rule (one nation, one album team) is in the code (`gauntletRule`), not the config.
- Add `"gauntletRung": 1` to `pass.xp`.
- Optional: a daily goal, `{ "id": "gauntlet", "kind": "gauntletRungs", "target": 3, "reward": { "kind": "coins", "amount": 500 }, "label": "Clear {n} Gauntlet rungs" }`.
- Bump the config version to 11.

#### Screens

- **Gauntlet home.** The week's theme, the reset countdown and three ladder cards. Each card shows the current rung, the table rank and, if locked, what is missing.
- **Ladder screen.** The loop above: the between-games window, the match, the moment and the result.
- **Stuck screen.** As described under "Auto-play stops when".
- **Table.** Everyone and Crew, per ladder.
- **Ways in.** A card on the club screen and a line in the "Ready now" list (1C).
- **Numbers.** Strengths show one decimal place and odds are whole percentages, through the shared helpers in `@ld/utils` (as built in Part 2). No `toFixed`.

#### Add it to the pacing simulation

The simulation has to play the Gauntlet, or there are no numbers to tune against. This is part of the build, not a follow-up.

- **What each profile does:**
  - Idle only: never plays it.
  - Casual: on each visit, auto-plays Mixed until stuck, and misses the moments.
  - Casual who watches every ad: the same as casual.
  - Engaged and skilled: plays all three ladders until stuck and takes every moment.
- All but idle build the Tactics Room when they can afford it.
- **New rows in the report**, for each profile:
  - Rungs cleared a week on each ladder, on day 30 / 90 / 180 / 365.
  - Gauntlet coins a week, and their share of all coins.
  - Minutes of Gauntlet play a week.
  - Day the Nations ladder and the Clubs ladder are first unlocked.
  - Tactics Room level on day 30 / 90 / 180 / 365.
- **Then check:**
  - The Gauntlet's share of coins is near a fifth for the casual profile.
  - Promotion dates move by no more than a few days against version 10.
  - Coins left unspent on day 365 are no higher than in version 10.

**The All-Comers Cup row (answered).** It was the simulation, not the cup. It called `playAllComersTie` with the wrong arguments, every call threw, and `attempt()` hid the error, so no tie was ever played. The scripts were never type-checked; `core/tsconfig.json` now includes them.

#### Telemetry

Record: Gauntlet opened, auto-play started and stopped (with the reason), match finished (ladder, rung, result, moment taken or missed), rung cleared, stuck screen shown, "Keep trying" tapped. These answer how long people stay, how many moments are taken, and where each ladder stops people.

#### Done when

- All three ladders can be played from rung 1, and each plays match after match with no taps.
- Leaving the 10-second window alone keeps the same line-up; "Change team" pauses the countdown.
- An ignored moment disappears after 10 seconds and the match carries on.
- Auto-play stops after three winless matches on a rung, and "Keep trying" starts it again.
- A rung's reward is paid once a week and never again, including when the finish action is sent twice.
- A finish sent before the match's playing time has passed is refused.
- A Nations line-up with a player from another nation is refused by the server.
- Unit tests cover opponent strength per rung, rewards per rung (rungs 1, 10, 20, 21, 30 and 35), legal line-ups, the Tactics Room and theme boosts, and the Monday boundary in winter and summer.
- An e2e test climbs three rungs on auto-play, misses a moment, gets stuck, moves the playtest clock past Monday and sees rung 1 with rewards available again.
- The pacing report has the new rows and passes the three checks above.

#### Check after the first playtest

- **Match length.** At about 3 minutes a match, 20 rungs is about an hour, and a late squad's full week on all three ladders is several hours. That may be exactly right for something to leave running, or it may drag. `gauntlet.matchSeconds` is there to change it without touching league matches.
- **The early rungs for a strong squad.** Built already (`headStart`); check that half of last week's best feels right.

---

### 1B. The Tactics Room

A fifth building in the grounds. It does two jobs: it lets a squad keep getting better in the Gauntlet after its players reach 99, and it gives the Gauntlet's coins somewhere to go.

- **What it does.** Each level adds 2% to the team's strength in the Gauntlet, and only there. League, cups and crew games are untouched.
- **Blurb:** "The side plays above itself in the Gauntlet."
- **Unlocks** at league tier 5, the next tier after the Youth Academy.
- It is built like the other four: same build slot, same timers, same screen.

| Level | Cost | Build time | Gauntlet strength |
|---|---|---|---|
| 1 | 10,000 | none | +2% |
| 2 | 25,000 | 1 h | +4% |
| 3 | 60,000 | 3 h | +6% |
| 4 | 120,000 | 6 h | +8% |
| 5 | 200,000 | 12 h | +10% |
| 6 | 320,000 | 12 h | +12% |
| 7 | 500,000 | 12 h | +14% |
| 8 | 780,000 | 12 h | +16% |
| 9 | 1,200,000 | 12 h | +18% |
| 10 | 1,800,000 | 12 h | +20% |

- **All ten levels cost 5,015,000 coins.** The Gauntlet should pay a casual club roughly 2 million coins in its first year, so the mode takes out more than it puts in.
- For a 99 squad, the full +20% is worth about 10 more rungs on Mixed and about 7 on Nations and Clubs.

**Config (built).** A building with `"id": "tactics"`, `"name": "Tactics Room"`, `"unlockTier": 5` in `grounds.buildings`. Each level has a new field, `gauntletBoost` (0.02, 0.04 … 0.20), which defaults to 0 on every other building's levels. While `gauntlet.enabled` is off it is not shown and cannot be built.

**Not in this round:** more stand levels or more levels on the four existing buildings. The casual profile still has stand levels left on day 365, so the Tactics Room is enough for now. Look again when the simulation shows unspent coins.

**Done when:** the Tactics Room can be built and upgraded from the grounds screen; the Gauntlet's between-games window shows the boosted strength; a league match with the same line-up shows the unboosted strength; unit tests cover the boost at levels 0, 1 and 10.

---

### 1C. "Ready now" list

Today the club screen has a news card (`welcome/NewsCard.tsx`) that says what **happened** while you were away, and a "Coming up" list (as built in Part 3) that mixes ready cup ties with countdowns. What else can be **done now** is spread across tabs and cards.

Add a "Ready now" list under the news: "1 pack to open · 3 arcade plays · Training Ground done · Cup tie to play · Match 14 to watch · Gauntlet: rung 14 on Mixed", each one a tap away, and a progress bar for the session.

- **One rule for the two lists:** "Ready now" holds what can be done this second; "Coming up" holds what has a countdown. A ready cup tie moves from "Coming up" to "Ready now", so nothing is listed twice.
- It reads state the app already has (`waitingToClaim`, energy, timers), plus the Gauntlet's cached progress.
- The Gauntlet line is always there once the Gauntlet is open. On a new week it says "New Gauntlet week: [theme name]".
- **Done when:** every item that can be done now is listed and opens the right screen in one tap; finished items drop off the list; no item appears in both lists; an e2e test returns after a gap and checks the list against the state.

---

### Build order

1. Config block, `core` rules and unit tests.
2. The pacing simulation, so the reward numbers are checked before any screen exists.
3. The two server actions.
4. The Gauntlet screens.
5. The Tactics Room.
6. The "Ready now" list.

### Not in this round

**Next: squad challenges.** A list of briefs: "Five players from three nations, average 70+", "A side with no Epic, beat strength 80", "Two Scottish players and a keeper over 75". The player either hands the players in (they are used up for a reward) or plays a match with that side. It gives the bench and duplicate players a use. Hand-in briefs should only ever take duplicates, so nobody loses their last copy of a player. It needs a brief rules engine in `core`, a list screen and a builder screen.

**Parked:**

- Ratings past 99. It would touch cards, pack odds, training caps and the match engine. The Tactics Room does the same job for the Gauntlet without it.
- The arcade without energy, for practice.
- Match scenarios ("save the game" puzzles).
- New players each season, form or tiredness, and live head-to-head.

### Reuse in other games

These fit `@ld/game` (the shared game kit) as generic pieces:

- **A weekly ladder with a table**: rung state, first-clear rewards, week boundaries, ranks.
- **Auto-play with a stop rule**: play the next one unless the player steps in, stop after N failures.
- **The "Ready now" list**: a welcome-back list fed by each app's own sources.

### How we'd know it worked

There are no players yet, so start with the simulation and playtests: time a return session after a 3h+ gap before and after this lands. Once there are players, PostHog gives session length after a gap, the share of returning sessions that open the Gauntlet, and day-2 / day-7 return.

---

### Built so far (steps 1 and 2, 11 December)

- **Config, version 11.** The `gauntlet` block (switched off), the Tactics Room in `grounds.buildings`, `pass.xp.gauntletRung`. A saved older config still parses: every new field has a default.
- **Rules.** `core/src/gauntlet.ts`, with 20 unit tests (`core/tests/gauntlet.spec.ts`): opponents per rung, rewards at rungs 1, 10, 20, 21, 30 and 35, legal line-ups, the Tactics Room at levels 0, 1 and 10, the theme, the Monday boundary in winter and summer, a finish before time refused, a finish sent twice refused, a scored moment adding a goal, a left match settled, and the head start.
- **The simulation plays it.** `core/scripts/pacing-gauntlet.ts`. Casual clubs auto-play Mixed and miss the moments; the engaged club plays all three and takes them. The report has the new rows and a bank row. See `pacing-report-v11.md`; the same run with the Gauntlet off is `PACING_CONFIG='{"gauntlet":{"enabled":false}}'`.
- **Fixed in passing:** the All-Comers simulation (see above). The cup is winnable: 3.6 to 4.0 wins a run.

**What the simulation says (five clubs a profile, a year).**

| | Casual | Casual, every ad | Engaged |
|---|---|---|---|
| Mixed rung reached in a week, day 30 / 365 | 55 / 59 | 56 / 67 | 86 / 71 |
| Nations rung, day 30 / 365 | not played | not played | 60 / 57 |
| Gauntlet coins a week, day 30 / 365 | 30,200 / 40,800 | 30,200 / 46,800 | 94,440 / 126,000 |
| Share of the week's coins | 11–14% | 8–10% | 26–30% |
| Minutes of play a week | about 160 | about 160 | about 550 |
| Tactics Room level, day 90 / 365 | 2.6 / 6.0 | 3.2 / 10 | 3.0 / 8.8 |
| Coins in the bank, day 365, Gauntlet off → on | 288,000 → 376,000 | 6.0m → 3.1m | 411,000 → 1.9m |

Promotion dates move by a day at most against the Gauntlet off. That check passes.

**Against the spec's checks, and what to decide.**

1. **Clubs climb much further than the spec guessed** (Mixed 55 to 67, not 34 to 40). A squad's strength is not its ratings: chemistry and the album lift a squad of 90s to about 130, and the stop rule only stops one session. Three visits a day is 60 tries a week at the rung a club is stuck on, and luck gets it through a few more. Fine for the table; it matters for the next two points.
2. **Casual coins are a little under a fifth** (11 to 14%). Close enough to leave.
3. **The engaged profile fails both other checks.** About 9 hours of matches a week, 27% of its coins, and 1.9 million coins unspent at the end of the year against 411,000. Almost all of the hours are lost matches: every visit plays three more on each stuck rung. Options, all config or one rule:
   - Stop for the day, not the session: after `stopAfterWinlessMatches` on a rung, no more tries on it until tomorrow (UK day). This cuts the engaged hours most and keeps a casual club where it is.
   - Make rungs steeper (`stepPerRung` 3 on Mixed, 4 on the others), so the climb ends sooner.
   - Shorter matches (`matchSeconds` 45): fewer hours for the same rungs, same coins.
   - More to spend coins on late (the parked "more stand and building levels").
   **Decided (11 December): leave it.** A player may keep trying a stuck rung as often as they like. Every match is played out on the server clock and decided by the server, so there is nothing to cheat, and with the win chance near 1% they will stop of their own accord. The engaged profile's hours and unspent coins are accepted; look again if the playtests or real numbers say otherwise.
4. **Clubs hardly opens in the simulation.** Its players sell any bench player who is not useful, so they rarely hold five of one album team. Real players collecting the album will. The Clubs rows mean little until the simulation keeps album teams.

### Built so far (steps 3 to 6, 11 December)

- **Server.** A `gauntlet-runs` collection (`ownedCollection`: one row per club, week and ladder, written by the server only) with its migration, and three actions under `/game/gauntlet`: the week's view (theme, reset time, the club's runs, the Everyone and Crew tables with public parts only), kick-off and finish. The week's first kick-off starts the run with its head start and gives last week's podium badge. Eight integration tests (`api/tests/integration/gauntlet.spec.ts`): switched off and below its league, one match at a time, no finish before the match's time, a rung paid once however often the finish is sent, the Nations rule, another player's run unreadable and unwritable, the tables, the next week.
- **Screens.** The Gauntlet home (`/gauntlet`: theme, countdown, the Tactics Room's boost, three ladder cards), and each ladder (`/gauntlet/:ladder`) on auto-play: the 10-second window to change the team (formation, pitch, odds, Best team), the report over the match's length, the moment in a full-screen dialog at the rung's pace, the result, and after three winless matches the stuck screen (Packs, Squad, Grounds, Change team, Keep trying). The weekly table with Everyone and Crew. The screen stays awake while it plays, and putting the app away stops it. A tile on the club screen. Live and mock api, and telemetry events.
- **Tactics Room.** On the grounds now that the Gauntlet is on; the ladder screen says how much of a team's strength is the Tactics Room and the theme.
- **"Ready now".** Under the news on the club screen (`lib/ready-list.ts`, built on `readyItems`): a match to watch, cup and All-Comers ties to play, a finished build, training sessions done, an academy intake, packs, arcade energy, goals, League Pass and album sets to claim, and the Gauntlet line ("New Gauntlet week: …" or the furthest rung). A bar counts what this visit has done. A ready cup tie is no longer in "Coming up".
- **Daily goal.** "Clear 3 Gauntlet rungs" (500 coins) is not drawn with the day's goals: the day's first Gauntlet kick-off adds it. Drawing it only for clubs in a high enough league would have made a club's goals depend on how often it synced (the catch-up test caught it).
- **Tests.** e2e `gauntlet.spec.ts` (phone only, about four minutes: three rungs on auto-play with a moment let go, stuck after three defeats, the next week starting part-way up) and `ready-now.spec.ts`; unit tests for the list and the bonus goal.

Not in the pacing report yet: the bonus goal's 500 coins a day for clubs that play the Gauntlet.

---

## Part 2: number formatting, one way everywhere (built 11 December)

**The bug.** The All-Comers Cup printed `Math.abs(opponent.rating - strength)`, and cup strength is not a whole number, so 82 − 88.6 showed as "6.5999999999999994". Elsewhere, percentages and decimals were rounded ad hoc in about 20 files.

**What was built.**
- `@ld/utils/number/format-number` holds `formatNumber`, `formatPercent`, `formatSigned` and `formatSignedDiff`, with tests. `formatPercent` never shows "0%" for a chance that is not zero ("<1%") or "100%" for one that is not certain (">99%"). `formatSignedDiff` works from the rounded values, so the numbers shown always add up, and uses a true minus sign.
- Every percentage and one-place number in the Pixel Pitch app goes through them. The local percent helpers are gone; pack odds use `formatOdds`, built on the shared helper.
- Line-up and cup strengths show **one decimal place** ("strength 88.6", "−6.6 weaker"); player ratings stay whole. The rules already round cup strength to one place and the crew screens already showed one place, so this is the consistent choice.
- `formattedNumbers()` in `@ld/config-eslint` bans `toFixed` and `toPrecision`. It is on for Pixel Pitch and the template, so new apps start with it.
- Not done: Brick Car and Muddle Club still use `toFixed` (for times, distances and masses, without float noise), left for their own branches. Undisclosed Fee was not swept.

---

## Part 3: cups say when the next tie is (built 11 December)

**Before.** "No more ties today. Back tomorrow." gave no time, and a ready tie was easy to miss.

**What was built.**
- The cups' day turns over at **UK midnight** (`cupDay`, the crews' clock), not UTC. `nextCupDayStart` in `core/src/cup.ts` gives that moment, tested in winter and summer.
- "No more ties today" is a framed box with a live "Next tie in 5h 39m" and "Ties come back at 00:00 every day" (in the phone's own time), on the All-Comers screen, the All-Comers card and the level cup card. At zero it fetches again, so the tie appears without leaving the screen.
- **Coming up** on the club screen lists "A cup tie to play · Ready ›" or "2 All-Comers ties to play", and once they are played, "Next cup tie" with its countdown.
- The Leagues tab badge counts every playable cup tie, the All-Comers ones included. As with every badge, guided quest steps hold it back.
- A "Your cup tie is ready" alert at midday on the day the level cup's next tie comes back, with its own switch in Settings ("Cup tie ready").
