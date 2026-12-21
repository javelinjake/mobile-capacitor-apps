# M8 · Repeatable club projects

Status: built
Size: large
Summary: Repeatable club projects.

[Master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## 8. Phase 6 — Repeatable club projects

**Purpose: Give established clubs meaningful, visible ways to spend accumulated coins.**

The latest simulation showed that the two wealthiest profiles completed all 28 stand levels while retaining approximately one million and 2.46 million coins respectively.

Unlock **Club Projects** when every stand reaches its configured maximum. The remaining facilities can continue upgrading normally.

### 8.1 Initial project collection

The following are starting balance proposals for simulation. Store every value in configuration.

| Project | Initial cost | Construction time | Visible result |
|---|---:|---:|---|
| Supporters' banner | 25,000 | 2 hours | New banner behind the goal |
| Commemorative plaque | 50,000 | 4 hours | Permanent achievement plaque |
| Club flag collection | 75,000 | 6 hours | Additional stadium flags |
| Trophy cabinet extension | 100,000 | 12 hours | New display for a selected trophy |
| Club mural | 150,000 | 18 hours | Stadium artwork commemorating a player or season |
| Hall of Fame display | 250,000 | 24 hours | Honoured player displayed at the ground |
| Champions' monument | 400,000 | 48 hours | Permanent title celebration |
| Stadium heritage renovation | 500,000 | 72 hours | Major cosmetic stadium theme |

### 8.2 Project mechanics

- Managers select the project and eligible achievement to commemorate.
- Show the finished appearance, exact price, remaining balance and completion time before purchase.
- Use one dedicated project slot, separate from ordinary building upgrades.
- Store completion timestamps using server time.
- Complete projects while the application is closed.
- Allow previous completed designs to be equipped again without payment.
- Unlock subsequent editions through additional achievements, appearances, promotions, titles and club anniversaries.
- Use configurable price escalation for repeated editions, with a maximum multiplier.
- Keep existing trophies and achievements intact.

Projects grant no additional match strength, skill levels, energy, passive income or competitive advantages.

The stadium renderer should reflect equipped banners, decorations and club colours in replay backgrounds. Historical match favourites retain the decorations present when the match was played.

## Progress

Built on main; needs a phone check. What is left is listed last.

- **Rules (core `projects.ts`).** `matchday.projects.list` holds the eight projects of 8.1 with their prices, hours, what each can commemorate and what it shows. They open when every stand is built in full (`standsComplete`) and the switch is on (`matchday.switches.projects`, now on by default). `ClubState.projects` keeps the one project under way (its own slot, beside the build slot), those built, and which edition of each is on show.
- **What a project commemorates.** `clubHonours`: the club's founding, its match anniversaries (`matchday.projects.anniversaries`: the 100th, 250th, 500th ... match), each promotion, each title, each cup, and each footballer with `playerApps` (50) appearances for the club. Each project takes some of these kinds; a project commemorates each honour once, so a new edition needs a new honour: that is how promotions, titles, cups, appearances and anniversaries unlock further editions.
- **Price.** `projectPrice`: the first edition's price, times `growth` (1.5) for each edition after, at most `maxMultiple` (4) times. Paid with coins in hand and the stadium's pile, as for a stand.
- **Integrity.** `POST /api/game/projects/start` `{ projectId, honour, cost }`: the price shown is checked again in the club's transaction (`price-changed`), with the slot (`building`), the honour (`honour`), the coins (`coins`), the stands (`locked`) and the switch (`projects-off`). Ledger reason `project`, ref `banner:2`. `POST /api/game/projects/equip` `{ projectId, doneId | null }` puts a built edition back on show, or takes it down, for nothing.
- **Time.** The finish time is stored from the server's clock; `settleProject` runs in `syncClub`, so a project finishes while the app is closed and goes on show by itself.
- **Screen.** A Projects tab on the grounds page (`/stadium?tab=projects`). Before the stands are complete it says how far there is to go. Each project shows itself drawn on a small copy of the ground, its price and time; choosing one opens the ground with it finished, what it commemorates, the exact price, the coins left after and the time, then Build. A project under way shows a countdown; built editions can be put on show or taken down.
- **At the ground.** `StadiumDecor` draws each project on the stadium picture: the banner on the East Stand behind the goal, a plaque at the north gates, flags along the outer wall, a cabinet at the south gates, a mural on the west wall, a Hall of Fame on the east wall, a monument by the south-west corner, and the heritage renovation repaints the ground in brick with a gold edge.
- **In replays.** Each report keeps the projects on show when it was first saved (`report.decor`, set in `settleCareers` and kept through revisions), so a favourite keeps the decorations of its day. Its replays put the club's name on the advertising boards, the supporters' banner's words on every other board, and the club's colours on the crowd's flags when the flag collection is on show. Reports from before projects are drawn as before.
- **Left.** Prices and times are placeholders until the economy simulation (M9). A match played while the player was away is stamped with what was on show when it was saved (the catch-up), not at kick-off. Only the banner and flags show in replays; the rest show at the ground.
- **Checked.** Core projects tests (opening, honours, price and slot, finishing by time, refusals, editions and the cap, free re-equip, decor kept through a revision); api projects suite (refusals with their codes, build, finished on a later sync, second edition, re-equip free, another club cannot equip it, ledger); in the browser: the tab, the sheet, a build finishing after the clock moved, the ground drawn with the banner, a later report carrying it, and its replay with the club's name and banner on the boards.
