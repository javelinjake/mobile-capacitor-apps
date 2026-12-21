# Pixel Pitch: the long game

Status: built
Size: large
Summary: The plan for the long game (stadium stands, level cups, All-Comers, Star Signings, 60-place bench to come): every milestone built.

Built. What was built, milestone by milestone, is in [reference/ENDGAME-HANDOVER.md](../reference/ENDGAME-HANDOVER.md). The text below is the plan as it was written.

A plan, not built. It comes from the 30 November playtest notes and a year of simulated play. Every number marked
PLACEHOLDER is a starting point, to be tuned with the pacing simulation once the rule exists. Rules go in `core` and
numbers in the config, as everywhere else.

## At a glance

| | What changes |
| --- | --- |
| 1. Skills | Every player has one skill, unlocked at 3★ and stronger at 4★ and 5★. Merging matters past 99. |
| 2. Pack odds | Fewer Stars and Legends from Park League 1 up, easing back to today's odds in the Grand League. |
| 3. League names | Park, Floodlit, Stadium and Grand Leagues replace League 5 to 1 and Prestige. Rivals climb past 95. |
| 4. Cups | A knockout cup for each level with penalty shoot-outs, and a weekly cup with a rule against real players. |
| 5. Coins | Things to buy: a transfer list, a Pro pack, stadium stands, a crew treasury, cosmetics. |
| 6. Squad | The bench goes from 20 to 40, and the Players screen gets filters, search and locks for big squads. |
| 7. Playtest | Six fixes, four kinds of pack, tabs on the crew and league pages, and a way to find Club look. |

Then: where each thing lives in the app, what was decided, the order of work and the open questions.

## Why

A year of the pacing simulation on today's config, five clubs for each way of playing. This used a scratch copy of
`core/scripts/pacing.ts` that also counts 99s and coins earned. Adding that to `pnpm pacing` is part of step 4.

- **The squad tops out in about two months.** A casual player (three visits a day) has a line-up averaging 93 to 96 by
  day 30 and 97 to 98 by day 60. Rivals stop at 95 (`league.rivalMaxRating`), so from about day 30 Prestige is a
  treadmill nobody loses.
- **99s arrive early, then luck decides.** The first 99 comes in week 3 to 5 and three of them by about day 35 to 45.
  All five come somewhere between month 2 and month 10, waiting on copies of the right players.
- **Coins run out of uses.** The first month is tight: the stadium and training take everything. The whole stadium
  costs 324,000 and is built by about day 45, and from then on clubs bank 30,000 or so a day: 500,000 by day 60,
  10 million in a year.
- **At 99 a card has nothing left to gain.** More stars only raise the sell price, which is just the copies added up
  (a 2★ Legend sells for 3 × 20,000), and training is blocked.

The fix has three parts: things to do after 99 (skills, cups, and coins worth spending); a ladder with names worth
climbing in place of "Prestige"; and slower Star and Legend odds at the top. Alongside those come a bigger bench and
a Players screen built for big squads.

## 1. Skills

- Every footballer has **one skill**, fixed, shown on the card from the start and greyed out until unlocked. It
  unlocks at 3★ and gets stronger at 4★ and 5★ (levels 1, 2 and 3).
- **Merging never stops mattering.** It is not blocked at 99. Where a merge would add no rating, the card and the
  Packs screen's "ready to merge" say what the star gives instead: "Next star: Shot stopper level 2".
- **The chase is already in the copies maths.** A card needs 9 one-star copies for 3★, 27 for 4★ and 81 for 5★. At
  today's pack rates (about 26 players a day at 10% Stars) one particular Star player reaches 3★ in about 3 months,
  4★ in about 8 and 5★ in about 2 years. Section 2's slower odds make the first of those longer, and the transfer list
  and Position packs (sections 5 and 7) make them shorter, so all three are tuned together.
- Every rarity has skills, so a 5★ Semi-Pro is worth keeping for an "Under 70" cup (section 4).

Starting list. Effects are PLACEHOLDER, given as level 1 / 2 / 3:

| Skill | Position | What it does |
| --- | --- | --- |
| Shot stopper | GK | The rival's expected goals −3 / −5 / −8% |
| Sweeper | GK | The keeper's slot adds 10 / 20 / 30% of its score to attack |
| Wall | DEF | The rival's expected goals −2 / −4 / −6% |
| Overlap | DEF | The defender's slot adds 10 / 20 / 30% of its score to attack |
| Playmaker | MID | +1 / +1 / +2 chemistry pips for the team, past the usual cap |
| Engine | MID | This slot's score +2 / +4 / +6% |
| Poacher | FWD | Our expected goals +3 / +5 / +8% |
| Clinical | FWD | Big Chances and live moments are easier: the target is 10 / 20 / 30% bigger |
| Captain | any | The whole line-up +1 / +2 / +3% |
| Big game | any | +3 / +5 / +8% in cups, and in crew games if skills count there (see Open questions) |
| Arcade ace | any | Arcade tokens +10 / +20 / +30% while he starts |
| Crowd favourite | any | Stadium coins +5 / +10 / +15% while he starts |

Rules:

- **No stacking.** The same skill twice in a line-up counts once, at the better level, so a line-up wants variety.
- **Where each one applies:** in the line-up score (`scoreLineup`) where it can, otherwise in the match
  (`matchExpectation`), the Big Chance tuning (`playConfig` for a `chance` ticket), or the payout (`finishPlay`,
  `collectStadium`). It's all in `core`, so the app's preview and the server's result agree.
- **Who has what:** `config-skills.ts` lists skills by player id for the Legends and Stars (hand-picked, so the best
  players have character). Every other player gets one drawn from their id from their position's list plus the
  "any" list, so it never changes.
- **Arcade ace and Crowd favourite count from the line-up that played the last league match**, not the one on screen.
  Otherwise a player would swap him in just before collecting and straight back out.
- **Auto pick stays, with no switch to turn it off, and it counts skills.** It adds each active skill's value to the
  score it picks by. The line-up screen lists the active skills. Skills that only matter against some sides (Wall
  against a strong attack) are where picking by hand can beat auto pick.

## 2. Pack odds: slower at the top

The tables use today's names, since that's what was simulated. With section 3's names, League 5 to League 1 are Park 3
to Floodlit 2, and Prestige 1 to 10 run from Floodlit 1 to the Grand League after three titles. At today's pace that
makes the slower odds last from about day 5 to about day 109, easing from day 20.

Leagues 5 and 4 stay as they are, so the first fortnight plays the same. Star and Legend odds come down in Leagues 3
to 1, then climb a step with each Prestige tier until Prestige 10, where they are back to today's League 1. Odds
never go down on a promotion. Pro odds don't change, and Grassroots and Semi-Pro take up the difference
(`packs.oddsByLeague` gets a row for each Prestige tier):

| Tier | Star today | Star proposed | Legend today | Legend proposed |
| --- | --- | --- | --- | --- |
| League 5 | 0.9% | 0.9% | 0.1% | 0.1% |
| League 4 | 3.2% | 3.2% | 0.6% | 0.6% |
| League 3 | 5.5% | 3.6% | 1.1% | 0.6% |
| League 2 | 7.7% | 4.0% | 1.5% | 0.65% |
| League 1 | 10% | 4.5% | 2% | 0.7% |
| Prestige 1 to 10 | 10% | +0.55 a tier, up to 10% | 2% | +0.13 a tier, up to 2% |

What it does for a casual player. These are the same five simulated clubs, each played a year on both tables:

| | Today | Proposed |
| --- | --- | --- |
| Reaches League 1 | day 14 | day 14 |
| Line-up average on day 30 / 60 / 90 | 96 / 98 / 98.5 | 93 / 96 / 97 |
| First 99 | day 23 | day 29 |
| Three 99s | day 34 | day 93 |
| All five 99s | day 89 to 303 | day 104 to 266 |
| Coins earned a day | — | within 10% of today |

Promotion pace doesn't change, but the line-up passes the rivals' 95 a month later and the third 99 comes two months
later. All five 99s still comes down mostly to luck. A slower table (back to today only at Prestige 20) left 2 of 5
clubs without five 99s after a year, which reads as stuck rather than a chase. The climb back depends on how fast clubs
climb the top tiers, which section 3's stronger rivals slow down, so the two get tuned together. Ending the climb back
at Stadium League 1 (tier 11, about day 61) instead of tier 15 would tie it to a name players can see. Try both in the
simulation. Five clubs is a small sample: treat the days as rough.

**This table was simulated with packs as the only way to get players.** The transfer list, the Pro pack and
all-one-position Position packs all add Stars and Legends, so they can undo it. Their limits in sections 5 and 7 are
set to keep the extra small, and the table is run again with them in before any of it is final.

## 3. League names, and the Grand League in place of Prestige

"League 5 to 1, then Prestige" becomes a ladder named for where the club plays:

**Park League 3 · 2 · 1 → Floodlit League 3 · 2 · 1 → Stadium League 5 · 4 · 3 · 2 · 1 → Grand League**

| Tier | Name | Today's name | A casual player is here (simulated, today's pace) |
| --- | --- | --- | --- |
| 1–3 | Park League 3, 2, 1 | League 5, 4, 3 | day 1 to about day 9 |
| 4–6 | Floodlit League 3, 2, 1 | League 2, League 1, Prestige 1 | about day 9 to day 26 |
| 7–11 | Stadium League 5, 4, 3, 2, 1 | Prestige 2 to 6 | about day 26 to day 71 |
| 12 on | Grand League | Prestige 7 on | from about day 71, then a title about every 12 to 14 days |

- **The rules don't change, only the labels.** Tiers keep their numbers, promotion targets and rewards, and existing
  clubs keep their tier. The names go in the config (`league.levels`: a name and a count of tiers for each level),
  and `leagueLabel` in `core/src/league.ts` reads them instead of "League n" and "Prestige n".
- **The Grand League is the last stop.** Winning it (reaching its promotion points) is a title: "Grand League ·
  3× champions". Underneath, a title is today's move up a Prestige tier, so the points start again, a little higher
  each time, and the rivals get stronger.
- **The +2% coins stays where it is. Crest stars move to titles.** Today every tier past League 1 pays +2% coins for
  good and puts a star on the crest. Keep the +2% for every promotion from Floodlit League 1 up, exactly as now, so
  income doesn't change (section 5's numbers rely on it). Show crest stars for Grand League titles only. Otherwise a
  club arrives in the Grand League with seven stars it got for ordinary promotions.
- **Rivals keep climbing.** The curve stays as it is: +9 a league up to Floodlit League 2 (88), then +2 a tier. Only
  the cap moves: `rivalMaxRating` goes from 95 to about 105 (PLACEHOLDER). Today the cap bites at Stadium League 3.
  With it raised, Stadium League 1's rivals average 100, the Grand League's 102, and the cap is reached after two
  titles. Past 99 only chemistry and skills keep up, so clubs settle at different places on the ladder, and where a
  club settles shows how far it has built.
- **This will slow the ladder, which is the point, and the days above will stretch.** Today the ladder is close to a
  clock: every simulated club reached each league within a day or two of the others, whatever its line-up. Tune the
  cap with the simulation once skills exist, since skills are what's meant to beat it.
- **What else changes with the names:**
  - every "League 1" and "Prestige" in the app's copy, the league help sheet and the alerts
  - crews unlock at Park League 1 (today's League 3)
  - the pack art: one Club pack per level, using the four pictures there are: bronze for Park, silver for Floodlit,
    gold for Stadium, red for Grand. The Star pack keeps the holo picture. The "L5"–"L1" printed on the art is
    replaced by short forms: P3, F1, S5, G
  - the stadium page (section 5) can match the level: a park pitch, then floodlights, then stands

## 4. Cups

A club is in **two cups at most at any time**: the cup for its level, and the All-Comers Cup.

**Level cups.** Every club is entered in its level's cup automatically. It plays with its league line-up, against
clubs of the same level: real clubs' line-up snapshots (`lineup-snapshots`, as the crew games use) where there are
enough, otherwise computer sides of the same strength. That also makes them work in the offline playtest build.

| Level | Cup | Rounds | When |
| --- | --- | --- | --- |
| Park League | Park Shield | 3 | Once, from day 2: the first cup, which also teaches cups |
| Floodlit League | Floodlit Trophy | 4 | Each week, from Monday (about 2 of them at today's pace) |
| Stadium League | Stadium Cup | 5 | Each week, from Monday (about 6 of them) |
| Grand League | Grand Cup | 6 | Each week, from Monday |

- **Knockout, one tie a day.** Lose and you're out until next week's cup, as in a real cup. The league goes on
  alongside.
- **A club promoted mid-cup finishes the cup it entered.** The next week it's in the new level's cup.
- **No new kick-off times.** A tie can be played any time that day. If it hasn't been played by the end of the day,
  it plays itself.
- **Draws go to a penalty shoot-out, which the player takes.** They shoot five with the penalty game and face the
  rival's five in the keeper game. The server replays the taps with the tie's seed, as it does for arcade plays. An
  unplayed shoot-out is settled on ratings (the keeper against the takers, with Shot stopper counting), so missing a
  day never knocks a club out on its own.
- **Rewards:** coins and Pass XP for each round reached. The winner gets the cup in the trophy cabinet and a Star
  pack. Packs only for winning, so the cups don't undo the slower odds (section 2). PLACEHOLDER, checked in the
  simulation.

**The All-Comers Cup.** One a week for every level, against real players, with a rule:

- **The rule rotates**, from a list in the config. Examples: Under 85 or Under 70 (every starter rated that or less),
  One nation, No Legends, Semi-Pro and below, Album team (all five from one album team), Keepers' week (keeper skills
  count double). The rule is what makes it fair: in an "Under 70" week a Park club can knock out a Grand club.
- **It has its own line-up**, which has to meet the rule. The server checks it, and auto pick works inside the rule.
  The league line-up is untouched.
- **Opponents are other players' cup line-ups**, paired by strength from the snapshots. The server plays the rounds,
  seeded with a weekly secret as the Clash is.
- **Play until 3 defeats or 7 wins** (PLACEHOLDER). This is on purpose unlike the level cups' knockout: pairing
  thousands of clubs that play at different times is simpler this way, and nobody is out on day one.
- **A coin entry fee** (PLACEHOLDER), which is a coin sink.
- **Rewards by wins**, and a weekly leaderboard like the daily challenge's.
- **Shoot-outs** work as in the level cups.

Server: `defineAction`s under `/cup/...` (`enter`, `set-lineup`, `play-tie`, `shootout`, `claim`). The server works
out every result from the line-ups and snapshots. A club's cup runs are an `ownedCollection`. In the offline playtest
build the All-Comers Cup plays against a made-up field, as the Clash plays a house crew.

**What a day asks of a player** once cups are in: league matches that play themselves, the daily challenge, the
arcade, a crew duel, and now one cup tie, or two in a week with both cups. Every cup game plays itself if it's
missed, so cups add something to do without adding something to fail.

## 5. Coins

**Players earn plenty. What's missing is things to spend it on.** Coins a casual player earns a day in the simulation,
from every source and before spending:

| Days 1–14 | Days 15–30 | Days 31–60 | Days 61–90 | Days 181–365 |
| --- | --- | --- | --- | --- |
| about 13,000 | about 23,000 | about 29,000 | about 31,000 | about 35,000 |

In the first month nearly all of it goes on the stadium and training, so new early costs have to stay small. From
month two about 30,000 a day is spare. So the plan adds places to spend coins and leaves income alone. Late-game buys
are priced in days of income.

A budget for a casual player in month three, the target to tune to:

- a Pro pack most days, about 8,000
- a Star from the transfer list twice a week, about 9,000 a day
- about 13,000 a day left for the stands, enough to build them over about a year

Training, the All-Comers Cup fee, the crew treasury and cosmetics come out of the stands' share, so in practice the
stands take longer than a year. The simulation has to model each new buy before its price is set.

**Coins are never sold for money.** The shop sells gems only, as now. The Starter offer and the Pass keep the coins
they already include.

What coins buy. Prices are PLACEHOLDER:

- **Transfer list.** Each club gets four named players a day, drawn from its id and the day like the signing offer
  (`signingOffer`): two Pros and two Stars, with a 1 in 10 chance that one Star is a Legend instead (PLACEHOLDER). The
  price is ten times the sell value, so buying and selling never pays: Pro 6,000, Star 30,000, Legend 200,000. It's
  the way to target the copies for a player's next star. Two buys a day, of which Stars and Legends at most two a
  week. That limit is what keeps section 2's slower odds meaning something: a Star bought every day would nearly
  double what packs give at the proposed odds.
- **Pro pack.** Bought with coins, with at least one Pro or better: 8,000 coins, one a day. Today's 2,000-coin pack
  stays as it is, one a day, because the first month can't afford 8,000. Three more players a day is about 12% on top
  of what was simulated.
- **Stadium stands.** A stadium page with four stands, each built up level by level, with each level adding coins an
  hour. A full build costs about 5 million (PLACEHOLDER), against today's 324,000. The first levels cost what today's
  do, so the first month plays the same. The art comes from `gen.py`. It replaces today's 10 levels, and existing
  clubs' levels convert to the same income.
- **Training with coins or tokens.** Both prices are shown, and the player picks. This is tokens' second use, after
  Position packs. Tokens never buy arcade energy, or playing would pay for itself.
- **Crew treasury.** Members put coins in, and treasury levels unlock things for the whole crew: a bigger Super
  Computer chest, a crew kit, a crew stadium on the crew page.
- **Cosmetics for coins.** Pitch patterns, balls, crest frames and stand banners. The premium kits stay on gems.
- **The All-Comers Cup entry fee.**

## 6. A bigger bench and a Players screen for big squads

- **Copies never need bench room** (they stack on the card), so merging doesn't need a bigger bench. Cups do, because
  a club keeps different players for different rules. `cards.benchSize` goes from 20 to 40 (PLACEHOLDER). Bought
  places and the Licence's still add to it.
- **Bug from the playtest: filter and sort "not working" after coming from the Packs screen.** In the browser the
  chips do respond, both when the page is opened directly and when it's reached from Packs. The likely cause: the
  Packs screen's "ready to merge" link opens the list on the "Can merge" filter, and on a phone that chip sits past
  the right edge of its row. So it's on but can't be seen. With it on, a nation shows nobody and a sort reorders
  only one or two players. Check this on the phone before fixing.
- **The screen for 60+ players:**
  - Active filters shown as one line at the top ("Can merge · Emberland ✕ Clear"), and nothing selected out of
    sight.
  - One Filter button that opens a sheet: position, rarity, nation, skill, can merge, can train, in a cup line-up.
    This replaces the three scrolling rows of chips.
  - Search by name.
  - New sorts: "Next skill" and "Copies".
  - Lock a player, so selling in bulk never offers him.
  - A compact row option, and only the rows on screen drawn once the list is long.

## 7. From the playtest: fixes and screen changes

**Fixes.** None needs a design decision. Paths are under `apps/pixel-pitch/`.

1. **A "more keepers" Arcade pack with no keeper in it.** The rule only doubles each keeper's chance
   (`packs.positionBoost`), and about 4 in 10 of those packs hold no keeper. It becomes a Position pack: every player
   in it plays the chosen position (`core/src/packs.ts`). One a day brings a chosen position's Star copies about half
   as fast again, keepers most of all (there are only 4 Star keepers), which the simulation has to count.
2. **The Arcade pack says "L4".** It borrows the silver pack's picture, which has L4 printed on it
   (`app/src/features/game/lib/packs.ts`). It gets its own picture with no league on it.
3. **The position dropdown is tiny** (`select-xs` in `PacksScreen.tsx`). Four buttons instead: GK, DEF, MID, FWD.
4. **The 3-2-1 is a different size from the game.** It's a fixed 288px box (`StartCountdown.tsx`) and the game appears
   after it. Show the game's own frame, standing still, with the countdown over it.
5. **Keepy Uppy jumps.** The line under the pitch swaps between three lines of instructions and "Gold ball next" every
   tenth kick (`KeepyGame.tsx`). No text during play: the gold ball already glows, and the instructions go on the
   countdown.
6. **The daily penalty challenge drifts back to easy.** The speed-up is spread over 80 shots but a miss ends the
   attempt, so by shot 10 it's about 10% quicker, less than the random spread on each shot (about ±30% on the ball
   and ±50% on the keeper). Put most of the speed-up in the first 15 to 20 shots and narrow the spread as it quickens
   (`challenge.endless`). Release it at the start of a week, because it changes leaderboard scores.

**Packs: four kinds, and one list of what you hold.** Each is named for what it guarantees, never a league number:

| Pack | From | What's in it |
| --- | --- | --- |
| Club pack | the shelf, ads, goals, 2,000 coins (one a day) | three players at the league's odds |
| Position pack | 450 tokens | three players, all in the chosen position |
| Pro pack | 8,000 coins (one a day) | at least one Pro or better |
| Star pack | rewards only | at least one Star or better |

The Packs screen gets a "Your packs" list: every pack the club holds, by kind, to open in any order. Today the shelf
and Star packs have separate buttons and nothing shows what else there is. A pack that's bought still opens at once.

**Crew page: tabs.** Today it's one long page. Tabs, with a badge on any that has something waiting:

- *Crew:* the crew card and anything to collect (the Super Computer chest, the Clash chest) at the top
- *Clash*
- *Super Computer*
- *Wall:* the set messages. There is still no chat.
- *Members:* with the invite code and requests to join

The Crew tab in the bottom bar gets a badge when there's something to collect.

**League page: tabs.** The promotion bar stays at the top. Under it: *Fixtures* (next matches and results), *Table*,
*Cups* (section 4) and *Trophies*.

**Club look.** Today it's at the bottom of the Shop, under the paid offers, and a kit won from the Pass points
nowhere. Tapping the crest on the Club screen opens it, and winning a kit shows a "Wear it now" button.

## Where each new thing lives

| Thing | Screen |
| --- | --- |
| Skills | the player's card, and the line-up screen's list of active skills |
| Your packs, the Pro pack, the transfer list | Packs |
| The stadium page and its stands | Club, from the stadium card |
| Cups | League, on the Cups tab. Today's tie also shows in "Coming up" on the Club screen |
| The crew treasury | Crew, on the Crew tab |
| Club look, and cosmetics bought with coins | Club, from the crest |
| Filters, search and locks | Squad, on the Players list |

## Decided in the 30 November session

- Auto pick stays, with no switch.
- Merging isn't blocked at 99. Stars past the rating cap unlock and level up skills.
- Skills, not a rating tier above 99.
- Coins aren't sold for money.
- Players already earn enough coins. The plan adds things to buy and leaves income alone.
- League names: Park, Floodlit, Stadium, Grand. "Prestige" goes.
- Cups by level, and one weekly cup with a rule against real players.

## Later, not in this plan

- **New players each season,** with a new album page. It's the usual way a card game stays fresh, and cheap here
  because the art is generated by code.
- **Something auto pick can't see,** such as form or tiredness that makes a player rotate, if picking by hand should
  matter more than skills make it.

## Order of work

1. The playtest fixes in section 7, the filter bug in section 6 and the Club look link. The Arcade pack gets its own
   art with no league badge, so this doesn't wait on step 2.
2. The league names and the Grand League: labels, pack art and copy, with the rules unchanged.
3. Screens: the Players screen and the bigger bench, the crew and league tabs, and "Your packs".
4. Skills, with merging past 99, auto pick and the card.
5. Pack odds and the rivals' new cap, tuned together in the simulation. The simulation first learns to count 99s and
   coins, play the arcade and buy Position packs.
6. Coins: the transfer list and Pro pack, then the stadium page with stands, then training with tokens, the crew
   treasury and cosmetics. Each new buy goes into the simulation, which reports what it costs in days of income and
   what it does to section 2's table.
7. Cups: the level cups with shoot-outs first, against computer sides to begin with so the server needs no pairing.
   Then real clubs' snapshots in the level cups, then the All-Comers Cup.

**If the game launches before all of this is built,** four things should still go in before launch, because they're
easy to do before there are players and unwelcome after:

- the league names (step 2)
- the slower pack odds (step 5). Odds can be raised for live players at any time. Lowering them takes something away.
- the rivals' higher cap (step 5), for the same reason
- the bench at 40 and the Pro pack's price

Slower odds without skills only move the same wall a month or two later, so skills should follow soon after.

## Open questions: answered

All answered by the owner on 30 November, and built that way:

- Launch comes after skills and cups: everything here is built before launch.
- Transfer list: each club its own players.
- Skills count everywhere, the Crew Clash and the Super Computer included.
- The All-Comers Cup opens at Park League 1, with crews.
- Level cups start every Monday.

## As built: where the build differs

Built on `feat/pixel-pitch-long-game`; `ENDGAME-HANDOVER.md` has the detail, the migrations and what to do before
release. Where the build differs from the text above:

- **The rivals' cap is 125, not about 105.** Album power lifts squads well past 99, so a cap of 100 or 105 changed
  nothing in the simulation (handover, M6).
- **The crew treasury's levels make crew chests bigger** (+25%, +50%, +100%). The crew kit and the crew stadium are
  not built.
- **Looks for coins:** pitch patterns, stand banners and crest frames. There is no ball look, and a crest frame shows
  on the player's own screens only.
- **Level-cup ties are kept in the club's state, not as fixtures**, so there is no match replay of a tie: the Cups
  tab shows the score. A tie is played on the line-up of the next visit when the catch-up plays it.
- **A weekly cup is entered on the first visit of the week**, from that day, when there are days enough left to
  play it out; otherwise from next Monday.
- **Sudden death in a shoot-out is settled on ratings**, as is a shoot-out left or skipped.
- **The All-Comers Cup has no shoot-outs**: a level tie goes to the stronger side on ratings. Its ties are played when
  the player presses Play, two a day, and are not played for them: a week left unplayed ends with the wins it has.
  There is no Keepers' week. The run is the api's `cup-entries` row, as planned.
- **All the numbers are still PLACEHOLDERS**, set from the simulation (handover, "Final numbers").
