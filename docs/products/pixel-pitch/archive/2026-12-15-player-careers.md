# M6 · Player careers, milestones and special shirts

Status: built
Size: large
Summary: Player careers, milestones and special shirts.

[Master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## 10. Phase 8 — Player careers, milestones and special shirts

**Purpose: Give managers a reason to keep and care about favourite footballers after they finish upgrading them.**

### 10.1 Club-lifetime career records

Track records by stable club identity and catalogue player identity. A sold and subsequently re-signed footballer retains their history with that club.

Start recording competitive statistics from the feature's release.

| Statistic | Counting rule |
|---|---|
| Appearances | The player was in the recorded starting five |
| Goals | A recorded goal credited to that player |
| Saves | A confirmed save attributed to the fielded goalkeeper |
| Clean sheets | The fielded team conceded no regulation-time goals |
| Wins | A confirmed team victory with the player starting |
| Cup appearances | Participation in a competitive cup match |
| Gauntlet appearances | Participation in a settled Gauntlet attempt |
| Trophies | A confirmed title or cup victory with the player in the deciding side |
| First appearance | Earliest confirmed appearance timestamp |
| Last appearance | Most recent confirmed appearance timestamp |

Count league, cup and Gauntlet matches. Keep debut and friendly statistics separate from competitive milestone progress.

Exclude commentary-only filler events. Record assists only when the actual match data supports them.

Do not award attacking goals for own goals, and do not assign a player credit solely because the commentary substituted an unknown slot with a name.

### 10.2 Player profile

Extend the current player detail experience with three sections.

**Player**

Current ability, stars, training, position, chemistry, skills and next improvement.

**Career**

Appearances, goals, relevant goalkeeper or defensive statistics, trophies, personal records and milestone progress.

**Legacy**

Special shirt designs, unlocked honours, memorable moments and eligible club projects.

### 10.3 Milestones

Use configurable thresholds, initially:

| Achievement | Milestones |
|---|---|
| Competitive appearances | 10, 25, 50, 100, 250, 500, 1,000 |
| Goals | 10, 25, 50, 100, 250, 500 |
| Saves | 10, 25, 50, 100, 250, 500 |
| Clean sheets | 10, 25, 50, 100, 250 |
| Trophies | 1, 3, 5, 10 |
| Personal development | First skill, maximum skill, fully developed |

Make milestones visible during the appropriate full-time result, with a route to the player profile.

A milestone reached during an automatic catch-up should appear once in the return summary, even when multiple matches contributed to it.

### 10.4 Fully developed players

A footballer becomes fully developed when:

- They have reached the configured maximum number of stars.
- They have reached 99 or exhausted the training available to their rarity.
- No further existing development action can improve their playing ability.

This allows a lower-rated favourite to become a club legend even when their maximum possible rating is below 99.

### 10.5 Special shirts

Unlock a cosmetic footballer-specific shirt collection.

| Shirt | Initial requirement |
|---|---|
| Gold trim | Fully developed player |
| Century shirt | Fully developed and 100 appearances |
| Goalscorer edition | Fully developed and 50 goals |
| Goalkeeper edition | Fully developed and 50 clean sheets |
| Champions edition | Fully developed and part of a title-winning side |
| Club legend edition | Fully developed and 500 competitive appearances |

Use distinctive collars, sleeve trim, badges, numbers and subtle decorative details while retaining the club's primary kit identity.

Show the selected shirt in squad views, player profiles, highlights and suitable commemorations.

Special shirts provide no additional rating, skill power or earnings.

### 10.6 Career accounting

Apply career contributions once per settled match revision inside the same authoritative transaction as the result.

When a later chance changes the result:

- Reverse the previous contribution for affected statistics.
- Apply the corrected contribution.
- Preserve the single appearance.
- Prevent duplicate milestone notifications and repeated unlock effects.

Do not persist a separate uncontrolled client-side record of statistics.

## Progress

Built on main; needs a phone check. What is left is listed last.

- **Where careers are kept.** `ClubState.careers`, by catalogue player, so a footballer sold and signed again keeps their record. Written only by the server, in the same write as the club and its reports: `settleCareers` (core) takes every report version a request saves, each with the one it replaces, and the trophies it won. The offline game does the same in `storeMockReports`. Account deletion and export cover it with the club row.
- **Counting (10.1).** From the saved report only (`reportCareerParts`): an appearance for each starter with a footballer in the slot; a goal to the scorer's slot unless the report tells it as an own goal; a save (their shot saved) to the keeper who played; a clean sheet when no goal was conceded in normal time; wins; cup (Cup and All-Comers) and Gauntlet appearances. League, cup and Gauntlet count; the first match and friendlies are kept apart (`friendly`). Trophies (`trophyCredits`): a cup to our starters in the last cup tie saved, a league title (top of the table when going up) to those in the last league match; with no such match nobody is credited. Assists are not recorded: the match data has none.
- **Revisions (10.6).** A revised report takes its earlier version's part back and adds its own, so the appearance stays one and a late goal counts once. A retelling can also change who an earlier goal is told for (an own goal or not), and the counts follow the report. Milestones are marked in `reached` and never news twice.
- **Milestones (10.3).** `matchday.milestones` (appearances 10 to 1,000, goals and saves 10 to 500, clean sheets 10 to 250, trophies 1 to 10). Each is kept on the report of the match that reached it (`report.milestones`), shown on full time with a link to the footballer (`/squad?player=`), and, for matches the player missed, in the club news once, folded to the highest of each (`foldMilestones`). Development (skill unlocked, skill at its best, fully developed) shows as honours on the profile rather than as news: cards change outside matches.
- **Profile (10.2).** The player sheet has Player, Career and Legacy tabs. Career: appearances, goals or saves, clean sheets or wins, trophies, cup and Gauntlet matches, friendlies apart, first and latest match, and progress to each next milestone. Legacy: honours and the six shirts.
- **Fully developed (10.4).** `fullyDeveloped`: the top star and no training left (every session, or rated 99).
- **Special shirts (10.5).** `unlockedShirts`, worn with `POST /api/game/shirt` (`chooseShirt`: only an earned shirt, only the caller's footballer; null takes it off). Trim on the club's own kit (collar, cuffs, hem, badge: `SHIRT_TRIM`), drawn on the squad list, the pitch, the slot picker and the player sheet. No rating, skill or earnings. A shirt chosen but no longer earned (sold and signed again) is not worn until it is.
- **Switch.** `matchday.switches.careers` is on by default; off, nothing is credited and shirts cannot be chosen.
- **Left.** Shirts in the highlights (the replay renderer draws its own players); memorable moments and club projects in Legacy (projects are M8).
- **Checked.** Core careers tests (counting, own goals, empty slots, friendlies, revisions, milestones once, titles, news, shirts); api careers suite (same write as the club, revisions, shirt rules, switch off); app unit tests; in the browser: Career tab after a catch-up, Legacy with a fully developed footballer, wearing the Century shirt.
