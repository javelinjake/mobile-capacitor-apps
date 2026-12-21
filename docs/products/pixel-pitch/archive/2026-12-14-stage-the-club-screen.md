# Stage the club screen for a new club

Status: built
Size: small
Summary: The first session is staged already, but a new club sees every tile on the club screen on day one.

## Why

Jake thought the first session was already staged, so this records what exists and what is left. Checked in the code on 14 December:

- Staged already: the debut match with its live moment, a 28-step Getting started chain (`core/src/config-quests.ts`), guided hints that point at the next button (`app/src/features/game/lib/hints.ts`, `use-hint.ts`), and systems that unlock by league (grounds buildings, crews, the Gauntlet at Park League 2).
- Not staged: the club screen (`ClubHub`, `HubTiles.tsx`) shows its tiles from the first visit.

The research puts day-1 retention at 25 to 35% for a game like this and names a first session that is too complex as the risk ([report](../research/2026-12-12-gameplay-and-growth/report.md), improvement 1).

## What is needed

Show a tile only once the Getting started step that introduces it is done, or the league that unlocks it is reached. A first visit should show about four things. App-only: the steps live in `core`, the screens in the app. The e2e helper that completes the first steps keeps tests that need every tile working.

## Done when

A new club's first club screen shows about four things, each new tile appears at the step that introduces it, and a returning club sees everything.

## What was built (15 December 2026)

- `core`: `questReached(state, cards, stepId, config)`. The chain has come as far as a step when it is the step to do now or one before it. A step done but not claimed counts as passed, so a player who ignores the quest card is not held back.
- `app/src/features/game/lib/hub-stage.ts`: `HUB_STEP` says which step brings each part in: the arcade tile (`arcade`), the goals tile (`calendar`), today's challenge in Play now, the League Pass and Shop tiles and the starter offer (`matches-3`), and the album and transfer list tiles (`packs-5`). `hubShows` applies it only on the club's first game day (`cups.firstDay`). From the second day, or for a club that skipped the chain, everything shows, so a returning player always sees the stadium and what it earned.
- Always shown: the match, the packs tile, the quest card, the login streak (its day 1 is the `calendar` step's hint), the stadium card, Ready now, Big Chances, and the prompts that already wait for their moment. The stadium card was staged at first, but a new club back a few hours later on its first day could not collect what the stadium earned (three e2e tests caught it), so it stays.
- Not staged: Ready now still lists arcade plays and packs on the first visit, and the bottom tabs are all there. Worth watching in the next playtest.
- Tests: core `quests.spec.ts` (how far the chain has come), app `hub-stage.spec.ts`, and the full phone e2e suite.

## After the 15 December review

The [review](../research/2026-12-15-main-review/report.md) measured the first visit: Kick off now was 1,733 px down on a Pixel 7 and 1,757 px on an iPhone
15, above the tiles, so hiding tiles moved it by nothing. Built in response:

- **The step leads** (`firstVisit` in `app/src/features/game/lib/hub-stage.ts`). On a new club's first day, while on the
  guided Getting started steps, the club screen puts the quest card first and the card its step is about straight under
  it: the match for a league match step, the streak for the daily reward, the stadium for a stand. Then the match, then
  Ready now and the rest, all still there. A returning club (from the second day), one past the guided steps, or one
  that skipped them keeps Ready now first.
- At the first-match step Kick off is on the first screen with no scrolling (e2e `first-visit.spec.ts`).
- **No long glide under reduced motion**: a hint brings its button into view with a jump instead of a smooth scroll
  (`HintLayer.tsx`).

Left: the review's measures for a playtest (time to the first league kick-off, steps completed, a second visit, the
next day's return; players who skip the debut counted apart).
