# Little Fixing

A walk-around game: everything in the village is missing a small part, and you have a 3D printer. There is no api and no sign-in. Product documents are in `docs/products/little-fixing/`.

## Run

```bash
pnpm --filter @ld/app-little-fixing dev          # turn the window from tall to wide to turn the phone
pnpm --filter @ld/app-little-fixing test:unit
pnpm --filter @ld/little-fixing-core test:unit
pnpm --filter @ld/app-little-fixing test:e2e     # the full suite, on your machine

pnpm --filter @ld/little-fixing-core simulate    # five kinds of player, 200 games each, against the targets
pnpm --filter @ld/little-fixing-core check       # the writing: does each clue point at one plastic, and does each part fit a printer. And what a village down the line is still missing
```

On a keyboard: arrows or WASD to walk, Z for A, X for B.

`tests/unit/playthrough.spec.ts` plays the whole game through the real session, from the first morning to the ending with all sixty parts fitted, by walking and pressing A. Change a map, a job or a scene and it says if somebody would get stuck.

## Where things are

- Rules: `../core` (`@ld/little-fixing-core`). Plain functions of a save, with no Phaser, React, clock or dice of their own.
  - `src/rules`: jobs, printing, money, orders, the stall, people who work for you, days and the ticket. Every part, place and price is in `village.json`, and so is every number the rules go by.
  - `src/places`: one map a room, with its doors, what there is to press A at, who stands where and when, and the way from anywhere to anywhere. A village down the line has its own file in `villages/`, here and in every folder like this one: see [adding a village](../../../docs/products/little-fixing/reference/adding-a-village.md).
  - `src/story`: everything anyone says, and the scenes that play as you walk in.
  - `src/play`: what one press of A does.
  - `src/simulate` and `src/check`: the pretend players and the writing check above.
- `src/game`: the game while it runs. `session.ts` holds the one save and is the only thing that calls the rules. `walker.ts` moves you from tile to tile, `cast.ts` moves everybody else, and `thumbs.ts` turns every kind of button into one held direction.
- `src/world`: Phaser. It reads the session every frame and draws it. The art is painted in code (`art/`) onto small canvases as you walk into a place, and dropped again when you leave. `places/` says what is where in each one. It takes no touches.
- `src/pages`: React. `PlayPage` puts the village, the buttons and the words on the screen. Each `…Panel` is one page over it, and `panels.ts` lists them.
- `src/features`: what those are made of: the buttons, the handheld round the little screen, measuring, printing, the notebook, the pegboard, the stall and the ending.
- `src/lib/sound`: every sound and tune, made from arithmetic. There are no audio files.
- `src/lib/layout.ts`: where everything goes, both ways up. One art pixel is always a whole number of the phone's own pixels.
- `src/lib/prefs.ts`: the Controls page's choices, kept on the phone.

The canvas is the same element whichever way up the phone is, so turning it never restarts the game. Keep it that way: `VillageWindow` must stay at the same place in `PlayPage`.

## Builds

There is no mock data and nothing to call, so a test build needs no `VITE_` variables. See "Test APKs" in the repo's `AGENTS.md`, and leave out the two mock variables and `VITE_DATA_MODE`.

A store build needs two things from outside, both in `.env.example`:

- **The ticket.** `VITE_REVENUECAT_IOS_KEY` and `VITE_REVENUECAT_ANDROID_KEY`, with one product, `village_ticket`, behind the entitlement `ticket`. Without a key the ticket cannot be bought. In a dev build and in a browser it is free.
- **The counts**, if you want them. `VITE_POSTHOG_KEY`, and `VITE_POSTHOG_HOST` for a project outside the default region. The game asks the player once, sends nothing until they say yes, and never asks at all without a key. The eight things it can count are listed in `src/lib/counts-list.ts`.
