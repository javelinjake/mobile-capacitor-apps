# Adding a side quest

Summary: The files a side quest needs, in the order to write them, what each kind of step does, and the one command that says what is still missing.

A side quest is data, words and a few drawings. Nothing in the rules knows any quest by name, so none of them has to change. The notebook, the line at the bottom, the measuring page, the printer, the bench, the pay and the present all come with it. Copy The icy steps (`icy-steps`): it is the plainest of them.

All paths are under `apps/little-fixing/`. `<id>` is the quest's name in the code, such as `icy-steps`.

## What is missing

```bash
pnpm --filter @ld/little-fixing-core check
```

Do step 1, then run it after every step. It prints a line for each thing that is not there yet, and says which file it goes in. When it is quiet, everything is there. One of the app's unit tests asks the same thing, so a quest with a drawing missing cannot be merged.

The check only proves that everything is there. Only playing it proves that it is any good.

## The rules and the words (`core/src`)

| | File | What goes in it |
| --- | --- | --- |
| 1 | `rules/quests.json` | The quest, at the end of the `list`: see below. |
| 2 | `rules/parts/quests.json` | What you make for it: an ordinary part, with `"set": "quests"` and `"comesFrom": "quest"`, the next `number`, and the same `who` as the quest. The clue has to point at one plastic. A job with a `fit` needs a `fitClue`. `skills` and the fact each goes by come together: `plate` with a `plate`, `way` with a `way`. Never `big`: not everybody has a large printer. |
| | `bench/shapes.ts` and `bench/boards.ts` | Only with a `shape` or `gears`: the drawing, or the board of pegs. `check` solves them. |
| 3 | `story/quests/<id>.ts`, and two lines in its `index.ts` | Everything anybody says. `types.ts` beside it says what each piece is for, and TypeScript asks for any that is left out. What a mistake looks like (`looksWrong`) goes with the words for the part. |
| 4 | `story/big-days/longest-night-people.ts` | Under `chose` for one of them: a line for each answer. On the Longest Night everybody looks back over your year, and how a side quest ended is part of it. |

Which place it counts towards, and so what you get for finishing that place, is worked out from the `area` of what you make. There is no list to add it to.

### The quest

| | |
| --- | --- |
| `who`, `from` | Who asks, and the first day they might. No more than two wait for you at once, so it may be later. |
| `month` | Only for one that has to be in a month, such as one about ice. `from` has to be in it. |
| `needs`, `seen` | Parts that have to be in first, and scenes that have to have played. |
| `answers` | The two ways it can go. Both are good, and both stay in the village for ever. |
| `takenAwayBy` | The answers that take what you made somewhere you cannot see it. |
| `things` | What it puts on the maps: the `room`, `at` as `[across, down, wide, high]` in tiles, and `part` on the one that the part goes in. It is there from when you say yes, for ever, unless it has a `from`, an `until` or an `answer`. |
| `stands` | Where whoever asked stands to watch each part go in. Beside the thing, and never in front of it. `check` says so when that tile is in the water or a wall, or when nobody could get to the thing. |
| `gives` | One of `{ "finish" }`, `{ "design" }`, `{ "spool" }` or `{ "stamps" }`. |

What it pays and what it gives, added together, come to within £10 of the quests that start just before and just after it, and always to less than £60. `check` adds it up, and says so when it does not.

### The steps

There are six kinds, in any order after the first. The first is always `hear`, there is one `choose`, and there has to be at least one `make`.

| | What the player does |
| --- | --- |
| `hear` | Listens to somebody: whoever asked, or another `who`. |
| `look` | Looks at one of the `things`. |
| `find` | Picks one of them up. |
| `make` | Measures, prints and fits a part, like any repair. |
| `choose` | Picks one of the two `answers`. |
| `give` | Hands over what they found, to whoever asked or another `who`. |

If a story wants a seventh kind, that is a change to the rules (`rules/quests.ts`, `play/quests.ts`, `story/quests/types.ts`) and not to one quest. TypeScript then names every place that has to know about it.

## The pictures (`app/src`)

| | File | What goes in it |
| --- | --- | --- |
| 5 | `world/art/quests/`, in the file for the place | The painting: `broken`, and one for each answer. Look in `world/art/kit` first. |
| 6 | `world/places/quests.ts` | A line under the room for each of the `things`: `made` for what the part goes in, with a look for `broken` and one for each answer (and `mended`, if it goes in before you choose), and `brought` for something only there to look at or pick up. `comesOf` is anything else that comes of one answer. |
| 7 | `world/art/icons/quests.ts` | An icon for what you make, twelve letters by twelve. |
| 8 | `features/measuring/things.ts` | What the callipers close on, as `'<part> <size>'`. A size that looks the way it always does (a bore, a pin) is there already. |

## Then

1. Run the core tests and the app's unit tests. They go over every quest there is by themselves: both answers are played through, everything can be walked to, and no two icons are the same.
2. One of them will say that the villages on the Playtest page have gone stale, because there is now a quest they have not done. Play them again, which takes about five minutes: `pnpm --filter @ld/app-little-fixing playtest:villages`.
3. Look at it: the thing before, and after each answer, by day and with the lamps on.
4. To jump to it on a test build, add a moment to the Playtest page: see the app's [README](../../../../apps/little-fixing/app/README.md).
5. Add a changeset. A new quest is a `minor`.
