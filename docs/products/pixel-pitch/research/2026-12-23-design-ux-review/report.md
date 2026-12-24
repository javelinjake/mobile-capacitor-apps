# Pixel Pitch design and UX review, 23 December 2026

Summary: The home screen puts Collect under eight other cards and outlines 13 at once; one collect card, one match card and one To do list fit on the first screen. Also seven bugs, including button styles that are overridden.

All five steps in section 7 were built the same day: see [what was built](../../archive/2026-12-23-design-review-changes.md). The text below describes the app as it was before them.

## The short version

1. **Collect is hard to find because of where it sits and because nothing points to it.** A returning player scrolls 2.5 screens to reach it. The "Ready now" list at the top leaves the coins out on purpose, and can say "All caught up for now" while the stadium is full and earning nothing.
2. **Almost everything on the home screen is highlighted, so nothing is.** A mid-game return shows 13 brightly outlined cards, 11 filled coloured buttons and 8 red badges. The stadium card with the coins is one of the few without an outline.
3. **The game's own button style never shows.** The pixel bevels, the navy secondary buttons and the readable disabled text are all in the code, but the UI library overrides them. This makes every screen flatter than designed, and prices you cannot yet afford are close to unreadable.
4. **The screens with one job are good.** Pack opening, the arcade games, Big Chances and the match replay are clear and have character. The home screen needs the same discipline.

![Today's home screen beside the proposed one, with the same save](images/home-before-after.png)

*Left: today, a mid-game club back after a night away. Right: a mock-up drawn in the running app with its own components, same save. Nothing in the app has been changed.*

## How this was checked

The app ran on its mock data (`main` at 37c6609) in Chromium at 412 × 915, with spot checks at 375 × 667 and 360 × 740. The saves were a brand new club, the same club five hours later, a club on day two, and a mid-game club (Stadium League 5, in a crew, the Gauntlet open). The later saves were made with the playtest tools, so the amounts are illustrative but the layout is real. 25 screens were captured, plus the pack, player, kick-off, warm-up, arcade and full-time flows. Positions, contrast and text sizes were measured in the browser.

Not covered: a real iPhone or Android phone, sound and vibration, a screen reader, tablet, a live backend, and players. The proposals are judgement and need a playtest.

## 1. Collecting coins

| Save | Collect button is at | Scrolling needed to reach it |
| --- | ---: | --- |
| New club, five hours later | 1,986 px | 1.6 screens |
| Day two, just opened | 2,615 px | 2.5 screens |
| Day two, after "Got it" | 1,682 px | 1.2 screens |
| Mid-game, just opened | 2,631 px | 2.5 screens |
| Mid-game, after "Got it" | 1,889 px | 1.5 screens |
| Day two on a small phone (375 × 667) | 2,665 px | 4.5 screens |

"Kick off now" is lower still: 2,992 px on day two.

Six things add up:

- **It is the eighth or ninth card for a returning player** (`ClubHub.tsx`). News, Ready now, Star Signing, the quest, Play now, the login streak, the starter offer and the save prompt can all come first, and new clubs get "Your road" as well.
- **The list that should point to it leaves it out.** `ON_THE_CLUB_SCREEN` in `lib/ready-list.ts` removes the stadium, the arcade tray, the free pack and the login streak, because they have cards of their own on the same screen. The [spec for the list](../../archive/2026-12-11-return-session.md) said "every item that can be done now is listed".
- **The welcome card suggests the coins are already in.** It says "+4,056 coins, already in your wallet" (match pay). The separate 6,202 coins from the stadium are about 2,400 px further down, under the title "While you were away".
- **The page moves by itself.** When a quest is ready to claim, the hint finger scrolls the page to it. On day two the app opened 751 px down, past most of the welcome card.
- **Your place is lost.** Going from Club to another screen and back returns to the top, or to wherever the hint scrolls. Leaving at 2,546 px and pressing Back came back at 0.
- **The Stadium page cannot collect.** It says "6,202 coins waiting: building collects them first" and has no Collect button, although it is the obvious place to look.

![Ready now says 4 of 4 done, all caught up, with coins, the login streak, a quest reward and a Big Chance all waiting](images/caught-up.png)

*"4 of 4 done. All caught up for now", with 480 coins waiting in a full stadium, a quest reward, the login streak, a Big Chance and the daily challenge still to do. The Club tab says 6.*

**Recommended:** make Collect the first thing on the home screen, always in the same place.

- Back after a gap: one short "While you were away" card with the results in a line, **See all** for the detail, and one Collect button for coins and tokens.
- The rest of the time: the same space holds a slim row with how full the stadium is and when it fills, so nothing below it jumps.
- Add the same Collect button to the Stadium page.
- After collecting, count the wallet up. Today the numbers just change, and the "Double it" button pushes the page down by about 80 px.

## 2. Too much highlighted

Six systems each tell the player what to do next, and they disagree. On the mid-game save, at the same moment:

| Where | What it says to do |
| --- | --- |
| Welcome card | Play 5 Big Chances |
| Ready now, first line | Match 21 to watch |
| Club quests | Take a Big Chance |
| NEXT strip above the tabs, and the finger | A player is ready to merge |
| Play now | Big Chances, Super Computer, daily challenge |
| Tab badges | Club 9+, Packs 6, Squad 9+, Arcade 6, Leagues 1, Goals 3 |

The same thing is also offered several times. The latest match is in the welcome card (twice), Ready now and the last-result card. The free pack is a home tile and a card on Packs. The login streak is on Club and on Goals.

The colour rule in `base.css` is a good one: yellow for the one thing to do, cyan for the second, navy for the rest. The home screen has five filled yellow buttons, five cyan and one orange. The brightest thing at the top of Club, Packs and Arcade is always SHOP.

The badge counts do not help much. The Club badge counts the coins, the tray, the streak, the free pack, album rewards, Big Chances and the challenge. Ready now counts matches, cup ties, goals, packs and energy. Only album rewards are in both, so the two numbers rarely match. The Arcade badge shows whenever there is any energy, which is most visits. Each badge also covers about half of its icon.

**Recommended:** the home screen has three parts, all on the first screen.

1. **Collect** (above): the one filled yellow button.
2. **The next match**: who, when, the odds, then Line-up and Warm up. Paid early kick-off and friendlies go behind "•••" once the free opening run is over. During the opening run "Kick off now" is the main button instead.
3. **To do**: one list, four rows, then "All 11". It replaces Ready now, Play now, the Star Signing card, the login streak card and the last-result card. What runs out soonest comes first. Rewards are claimed in the row.

Below that, in quiet navy: the quest as one row, the tiles, and Coming up. Show one prompt at a time (starter offer, save your club, alerts), never above the list.

Rules to hold to:

- One filled yellow button per screen. A coloured outline only for what is selected.
- SHOP becomes a navy button.
- Tab badges are a dot, and only for something to take or that runs out today. No badge for arcade energy.
- The NEXT strip and the finger stay for the first session. After that, a hint is a row in To do.
- The login streak opens to its seven days when tapped. It takes 289 px today.

This changes a December decision, that each reward is collected where it is earned, so it is yours to make. The reward would still be claimed one at a time.

## 3. Bugs

| # | What happens | Where | Size |
| --- | --- | --- | --- |
| 1 | The button styles are overridden, in development and in a production build. daisyUI (5.7.47) puts its button rules in the `utilities` layer, which beats the app's `components` layer. Lost: bevels, the navy fill on secondary buttons, and disabled text, which is **1.7:1** instead of the intended 7.6:1. | `assets/base.css` | small |
| 2 | "Match 21 to watch" opens Match 22. The list uses the match number from zero; every other screen adds one. | `lib/ready-list.ts:43` | small |
| 3 | "All caught up for now" with coins, the streak and Big Chances waiting. | `lib/ready-list.ts` | small |
| 4 | The line-up comparison has its words run together ("AgainstSolaria Dynamos", "Current2-2", "Best3-1") at 12 px. | `squad/LineupStrength.tsx` | small |
| 5 | "Switch to Wall with your best five: win 10%" when the win chance is already 10%. Any gain is in the draw chance or lost in rounding, and is not shown, so the biggest button on the screen looks pointless. The kick-off sheet does the same and adds "better odds". | `lib/best-formation.ts`, `LineupStrength.tsx`, `KickoffSheet.tsx` | small |
| 6 | "5 of 3 on the shelf": free and reward packs are added past the limit. | `PacksScreen.tsx` | small |
| 7 | "Skip" on the NEXT strip turns off every hint for good. Only a screen reader is told ("Skip all hints"). | `GameTabs.tsx` | small |

![The line-up comparison with words run together, and a switch that offers the same 10%](images/squad-table.png)

![Disabled build buttons, where the price is hard to read](images/disabled-buttons.png)

## 4. The other screens

| Screen | Finding | Suggestion | Priority |
| --- | --- | --- | --- |
| Full time | The payoff is below the fold: the WIN banner, coins, points and any promotion come after the highlight, the timeline and "The difference". | Result and reward straight under the score, then the highlight. | High |
| Full time | "Next match · 20 gems" is the filled orange button and the free Continue is the plain one. | Make the free one the main button. A paid one should not be the default press. | High |
| Everywhere | Two-line text is loose: the type sizes were raised but the line heights were not, so 22 px text sits on 34 px lines. | Set line heights of about 1.2 with the sizes. Tried on day two: the home screen gets 150 px shorter for free. | Medium |
| Welcome back | On day two it is 922 px tall, with six milestone rows that say much the same ("10 appearances"). "Got it" is at the very bottom. | A summary card, with the detail behind See all. | High |
| Squad | The answer to "is my line-up good?" is spread over the score, the odds, a table, the button, the pitch key, chemistry, bars and skills. | Score, odds and one suggestion above the pitch. Put the rest behind "Why this score". | Medium |
| League Pass | 30 tiers and 3,400 px, with "Locked" written twice on every tier not reached. | Show the tiers reached and the next five, then "All 30". Dim the rest without the word. | Medium |
| Transfer list | About 30 identical cyan buy buttons, and the prices out of reach are the unreadable ones from bug 1. | Put "Would start for you" first, use navy buttons, and keep the shortfall readable. | Medium |
| Arcade | Five yellow Play buttons and a paragraph of rules above them. | Yellow for today's bonus game only. Move the rules behind the "i". | Medium |
| Coming up | "Stadium full · Now" and "Pack shelf · Full" sit in a list that cannot be tapped. | Only countdowns here. Anything that is ready belongs in To do. | Medium |
| Album | 4,000 px, nearly all of it empty silhouettes until you have collected a lot. | Teams you have started first, the rest folded by nation. | Low |
| Cups, Packs, Arcade | Standing explanations stay on screen after they have been read once. | Behind the "i" each screen has, or could have. | Low |
| Countdowns | "Resets in 61h 58m". | Days and hours past 48 hours. | Low |
| Daily challenge | "1 pts". | "1 pt". | Low |

## 5. Accessibility

- **Contrast:** main and muted text is strong (muted on a panel is 8.6:1). Disabled buttons fail badly (1.7:1). The blue "Pro" and red "Legend" labels are 3.9:1 on a panel, under the 4.5:1 needed at that size.
- **Small text:** 9.6 to 12 px in the line-up table, the league ladder notes ("YOU", "next"), "Best fit", player cards and the gem pack tags. The game's own smallest size is 15 px.
- **Touch sizes:** nearly everything is 44 px or more. The exceptions are the wallet (36 px tall), team names in the league table (36 px) and the position filters on Packs (37 px wide).
- **Results use letters as well as colour** (W, D, L), which is right.

## 6. What to keep

- One look, held everywhere: the pixel type, navy panels, grass and kits belong together.
- Pack opening: one card, one instruction, one way out.
- Arcade games and Big Chances: the pitch, one big button and one line of help.
- Big Chances show exactly what scoring is worth ("0–0 → 1–0, draw → win, +2 pts, +208 coins").
- The new club's first screen puts the current step first, with the match right under it.
- Gem spends ask first, and prices are clear before you commit.
- Founding a club: a live preview, sensible defaults and one button.

## 7. Suggested order

| Step | What | Size |
| --- | --- | --- |
| 1 | The seven bugs, starting with the button styles, and the line heights | small |
| 2 | Quick relief on today's layout: Collect at the top, coins and streak counted in Ready now, a Collect button on the Stadium page, no automatic scrolling, keep your place on Back | small |
| 3 | The new home screen: Collect, the match and one To do list; calmer badges; NEXT only in the first session | medium |
| 4 | Full time: result and reward first, the free button as the main one | small |
| 5 | Squad, League Pass, Transfer list and Album | medium |

Step 2 fixes the complaint about coins without waiting for the redesign. In the playtest after step 3, measure the time from opening the app to collecting, and whether players can say what to do next after five seconds on the home screen.

The [whole home screen today](images/home-full-today.png), for reference.
