# Player careers and special shirts

Summary: How a footballer's record for the club is counted from saved match reports, how milestones are marked, and how special shirts are earned and worn.

Built in [M6](../archive/2026-12-15-player-careers.md) of the [Matchday master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md).

## The record

`ClubState.careers` holds one `Career` per catalogue player: `stats` (appearances, goals, saves, clean sheets, wins, cup and Gauntlet appearances, titles, cups), `friendly` (the first match and friendlies, never counted towards milestones), the first and latest appearance, the milestones `reached` and the `shirt` chosen. Keyed by catalogue player, so a footballer sold and signed again keeps their record.

Nothing else writes it. Every request that saves match reports passes each version it saves, with the version it replaces, to `settleCareers` (core `career-settle.ts`), in the same write as the club: the api in `saveReports` (`cms/game/mutate-club.ts`), the offline game in `storeMockReports`. A report's part is `reportCareerParts`: an appearance for each starter with a footballer, a goal to the scorer's slot unless the report tells it as an own goal, a save of their shot to our keeper, a clean sheet with no goal conceded, a win. A revision takes its earlier version's part back first, so an appearance stays one.

Trophies are credited by `trophyCredits`: a new cup in the cabinet to our starters in the last cup tie saved in that request, a title (promoted top of the table) to those in the last league match. A promotion that was not a title is not a trophy here.

## Milestones

`matchday.milestones` lists the marks for appearances, goals, saves, clean sheets and trophies. A mark passed and not in `reached` is added there and becomes a `CareerMilestone` on the report of the match that passed it (`report.milestones`, shown on full time with a link to `/squad?player=<id>`). For a match the player missed (`missedMatch`), it also goes in `ClubNews.milestones`, folded to the highest of each footballer and statistic (`foldMilestones`). A mark in `reached` is never news again.

## Shirts

`fullyDeveloped`: the top star and no training left. `unlockedShirts` gives the shirts a fully developed footballer has earned: Gold trim, Century (`matchday.shirts.century` appearances), Goalscorer (goals), Goalkeeper (clean sheets), Champions (a title), Club legend (appearances). `POST /api/game/shirt` `{ playerId, shirt }` (`chooseShirt`) wears an earned one or takes it off with null. `shirtWorn` is the one worn while it is still earned.

The app draws the trim over the club's kit (`SHIRT_TRIM`, `lib/player-layers.ts`: collar, cuffs, hem and badge pixels) wherever a squad sprite is drawn (`SquadCard.shirt`). Not yet in the replays.

## Switch

`matchday.switches.careers`, on by default. Off, nothing is credited and shirts cannot be chosen; what was earned stays.
