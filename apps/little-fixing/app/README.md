# Little Fixing

A walk-around game: everything in the village is missing a small part, and you have a 3D printer. There is no api and no sign-in. Product documents are in `docs/products/little-fixing/`.

## Run

```bash
pnpm --filter @ld/app-little-fixing dev          # turn the window from tall to wide to turn the phone
pnpm --filter @ld/app-little-fixing test:unit
pnpm --filter @ld/little-fixing-core test:unit
pnpm --filter @ld/app-little-fixing test:e2e     # the full suite, on your machine

pnpm --filter @ld/little-fixing-core simulate    # 27 kinds of player, 200 games each, against the targets
pnpm --filter @ld/little-fixing-core check       # the writing and the puzzles: does each clue point at one answer, does each part fit a printer, and has each drawing and board of pegs one right answer. Can each thing off the kerb be taken to bits. And what a side quest, a big day, a village or a chapter is still missing, the drawings too
```

On a keyboard: arrows or WASD to walk, Z for A, X for B.

`tests/unit/playthrough.spec.ts` plays the whole game through the real session, from the first morning to the ending with all sixty parts fitted, by walking and pressing A. Change a map, a job or a scene and it says if somebody would get stuck.

## Adding to it

Start at [adding things](../../../docs/products/little-fixing/reference/adding-things.md): which files each kind of thing goes in, which guide to follow, what there already is to build a page from, and what has been drawn and never used. Then `check` says what is still missing. `tests/unit/nothing-missing.spec.ts` asks it the same, so nothing can be merged with a drawing left out.

## Where things are

- Rules: `../core` (`@ld/little-fixing-core`). Plain functions of a save, with no Phaser, React, clock or dice of their own.
  - `src/rules`: jobs, printing, money, boxes people order and the plates they are printed on, the stall, people who work for you, days and the ticket. The sixty repairs, the places, the prices and most of the numbers the rules go by are in `village.json`. Parts from side quests and villages are in `parts/`, a file a set, and the rest of the numbers are in `quests.json`, `villages.json` and `big-days.json`.
  - `src/places`: one map a room, with its doors, what there is to press A at, who stands where and when, and the way from anywhere to anywhere. A village down the line has its own file in `villages/`, here and in every folder like this one: see [adding a village](../../../docs/products/little-fixing/reference/adding-a-village.md). A chapter of the story is a row in `src/rules/chapters.json` and files named after it: see [adding a chapter](../../../docs/products/little-fixing/reference/adding-a-chapter.md).
  - `src/bench`: the small games at the bench, one file a skill, with every number in `numbers.json` beside them. A skill is in the game once it has a line in `skills.ts`.
  - `src/games`: what there is to play away from the bench. `apart.ts` is the rules of taking a thing to bits, `things/` is the twelve there are, and `breaks.ts` is the four ways a thing can break. The numbers are in a `.json` beside them.
  - `src/story`: everything anyone says, and the scenes that play as you walk in.
  - `src/play`: what one press of A does.
  - `src/simulate` and `src/check`: the pretend players and the writing check above.
- `src/game`: the game while it runs. `session.ts` holds the one save and is the only thing that calls the rules. `walker.ts` moves you from tile to tile, `cast.ts` moves everybody else, and `thumbs.ts` turns every kind of button into one held direction.
- `src/world`: Phaser. It reads the session every frame and draws it. The art is painted in code (`art/`) onto small canvases as you walk into a place, and dropped again when you leave. `places/` says what is where in each one. It takes no touches.
- `src/app`: what opens first. `Opening` is the whole of the first download, with `FirstScreen` in it: the title page without its picture, drawn before anything else is asked for. Everything else comes after it in one piece (`the-game.ts`), and Phaser and the world in another, asked for the moment the first is here (together, the title waits for all of Phaser). **Nothing that `Opening` imports may import the rules, the words, a page or any art**, or it all lands in the first download again: `tests/unit/first-download.spec.tsx` follows the imports, and the app's budget in `tooling/apps/apps.config.json` is a little over what it weighs. `index.html` holds the same first screen, for the moment before there is any JavaScript, and `opening.spec.tsx` keeps the two the same.
- `src/assets`: `first.css` is the first screen's, `base.css` is the game's and comes with it, and `shared.css` is what they both need.
- `src/pages`: React. `PlayPage` puts the village, the buttons and the words on the screen. Each `…Panel` is one page over it, and `panels.ts` lists them.
- `src/features`: what those are made of: the buttons, the handheld round the little screen, measuring, the bench, taking things apart, printing, laying out a plate, the notebook, the pegboard, the stall, reading the light across the water, the board of village plans and the ending. What two of them use is in `src/components`: the green mat, the last scene of a story, and the printer's plate you drag things about on (`components/plate`). `src/lib/use-picture.ts` is how any page puts a picture on itself.
- `src/lib/sound`: every sound and tune, made from arithmetic. There are no audio files.
- `src/lib/layout.ts`: where everything goes, both ways up. One art pixel is always a whole number of the phone's own pixels.
- `src/lib/prefs.ts`: the Controls page's choices, kept on the phone.

The canvas is the same element whichever way up the phone is, so turning it never restarts the game. Keep it that way: `VillageWindow` must stay at the same place in `PlayPage`.

## Builds

There is no mock data and nothing to call, so a test build needs no `VITE_` variables. See "Test APKs" in the repo's `AGENTS.md`, and leave out the two mock variables and `VITE_DATA_MODE`.

### The Playtest page

A test build for a phone (`APP_ENV=dev`) and the dev server have a "Playtest" row near the bottom of Settings. It skips to a moment in the year, goes to tomorrow, or puts £50 in the tin. The moments are under the month each is in, with a button for each month at the top. Every big day has one, standing at whatever starts it. Your own village is put to one side the first time you skip, and "Back to my own village" on the same page gives it back. A store build and the web build have none of it, and a build that did would fail (`devOnly` in `vite.config.ts`).

The villages it skips to were played by the robots in `tests/unit`, with the real rules, and are kept in `src/features/playtest/villages.txt`. When a rule, a map or the save has moved on, `tests/unit/playtest.spec.ts` fails and says to play them again, which takes about three minutes:

```bash
pnpm --filter @ld/app-little-fixing playtest:villages
```

To add a moment:

1. Give it a line in `src/features/playtest/moments.ts`: an id, a name and what to try there.
2. Say in `tests/unit/playtest/promises.ts` what has to be true of the village, read from the rules (`shown => shown.room === 'pier' && canPlay(village, shown.save, 'claw')`). The first time that is so, the robot's village is written down.
3. Put its id under the robot that gets there, in `tests/unit/playtest/stories.ts`. If none is ever there at the right time, `FROM_THERE` in the same file plays on by hand from somewhere it is. `on-foot.ts` beside it goes to a room at a time of day and stands at something there without pressing A. `FROM_THERE` already has every big day in the calendar, so a new one needs only the other three.
   A morning years on, that no robot could walk to, is played by the rules alone: `the-book.ts` beside them does all of the book that way.
4. Run the command above. The page puts it in the right month by itself.

A store build needs two things from outside, both in `.env.example`:

- **The ticket.** `VITE_REVENUECAT_IOS_KEY` and `VITE_REVENUECAT_ANDROID_KEY`, and the product set up in both stores as below. Without a key the ticket cannot be bought. In a dev build and in a browser it is free.
- **The counts**, if you want them. `VITE_POSTHOG_KEY`, and `VITE_POSTHOG_HOST` for a project outside the default region. The game asks the player once, sends nothing until they say yes, and never asks at all without a key. The eight things it can count are listed in `src/lib/counts-list.ts`.

### Setting up the ticket in the stores

One product, **£3.99, once, for good**. It opens every place in the game and every chapter added later, so a new chapter never gets a product of its own.

1. **App Store Connect**, In-App Purchases: a **non-consumable** with the product id `village_ticket`. Set the price with the United Kingdom as the base country at £3.99, and let Apple work out the others. Turn Family Sharing on if you want one ticket to do for a family: it cannot be turned off again.
2. **Google Play Console**, One-time products: the product id `village_ticket`, £3.99, with one purchase option of the kind called Buy.
3. **RevenueCat**: add both apps, import `village_ticket` from each store as a non-consumable, attach both to one entitlement called `ticket`, and put them in the **current** offering. The game looks for the product in the current offering, and says "The store isn't answering" when it is not there.
4. **What to call it** in both stores: "The village ticket". "Opens the harbour and everywhere past it, and every new chapter we add. One price, once."

The page never writes the price itself: it shows the store's own words, in the player's own money. The ids are `TICKET` in `src/lib/ticket-store.ts`. Try it with a sandbox account before a release: buy it, delete the game, install it again, and press "I have one".
