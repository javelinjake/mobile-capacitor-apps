# Adding things

Summary: Start here. What you might want to add to the game, which files it goes in, and which guide to follow.

The rules are in `apps/little-fixing/core` and know nothing about pictures. The app is in `apps/little-fixing/app` and draws, plays and shows whatever the rules say. So almost everything is added the same way: a row of data, the words for it, then the drawing.

Whatever it is, start with the data and let these say what comes next:

```bash
pnpm --filter @ld/little-fixing-core check   # what is missing, a line for each, and where it goes
pnpm --filter @ld/little-fixing-core ts      # the lists that have no line for it
```

## With a guide of its own

| To add | How big it is | Guide |
| --- | --- | --- |
| A side quest | Nine files, one of them new | [Adding a side quest](adding-a-side-quest.md) |
| A big day on the calendar | A small game of its own | [Adding a big day](adding-a-big-day.md) |
| A chapter of the story | Some jobs, scenes and a letter | [Adding a chapter](adding-a-chapter.md) |
| A village down the line | Three rooms, three people, eleven jobs | [Adding a village](adding-a-village.md) |

## Smaller things

Paths starting `rules/`, `story/`, `games/` and `places/` are in `core/src`. The rest are in `app/src`.

| To add | The data | The words | The drawing |
| --- | --- | --- | --- |
| Something to print and sell, that you are given the drawing of | `rules/designs.json` | `story/designs.ts` | `world/art/icons/designs.ts` |
| Something small in January to March | `rules/small-things.json` | `story/small-things/`, in the file for its kind | None, for most kinds: `world/places/small-things.ts` draws them |
| Something off the kerb to take to bits | `games/things/`, a line in `games/apart.ts`, and its place in the `order` in `games/apart.json` | In with the data | `world/art/apart/`, `world/art/icons/apart.ts`, and a sound in `lib/sound/small-apart.ts` |
| A place that writes to you from away | `rules/parts/away.json` | `story/away/` | `world/art/postcards.ts`: see "Letters" in [adding a chapter](adding-a-chapter.md) |
| Another kind of letter | `rules/letters.ts` | `story/letters.ts` | None: see the same |
| Somebody new | `Who` in `rules/id-types.ts` | TypeScript names every list that has no words for them | `world/art/people/cast/`, and a voice in `lib/sound/people.ts` |
| A page | A `kind` in `play/outcome.ts`, if pressing A on something opens it | | `pages/<Name>Panel.tsx`, and a line in `pages/panels.ts`, which TypeScript asks for |

A new repair in your own village is possible, but there are sixty and the ending counts them. New jobs belong in a side quest, a chapter or a village.

## What a page is made of

Look here before writing anything that sounds like it ought to exist.

| | |
| --- | --- |
| `components/Panel` | An ordinary page: a title, something that scrolls, and buttons that stay put. |
| `components/MatPage` | A page with a picture on the green mat: measuring, the bench, every big day. |
| `components/LastScene` | The end of something: the whole screen, and words that wait for you. |
| `lib/use-picture` and `components/PictureCanvas` | A picture painted in art pixels, as big as whatever it is in. |
| `components/Film` | One that moves by itself, a shot at a time. |
| `components/Pick` | One of a few, all in sight. |
| `components/RoomFor` | Room for the longest words there will be, so nothing moves when they change. |
| `lib/use-said` and `components/SaidFoot` | The foot of a page that stays open while you do one thing after another. |
| `components/plate` | The printer's plate, and dragging things about on it. |

A feature never imports another feature. When two of them want the same thing, it moves to `components` or `lib`.

## Drawn already, and not used

These were painted for the first village and nothing uses them yet. All are under `world/art/kit` unless it says so. Look before you draw one.

| | |
| --- | --- |
| `cookery.ts` | A fridge, wall cupboards, a rail of cups |
| `cupboards.ts` | A wardrobe, a bookcase, a glass cabinet, a case of trains |
| `machines.ts`, `lens.ts` | A lathe, a press, lockers, one piece of a gear |
| `small-things.ts`, `shelves.ts`, `counters.ts` | A television, an open box, a spool, a reel of nylon, scales |
| `wash-things.ts`, `wall-things.ts`, `big-days.ts` | A shower, coat hooks, a party stool |
| `nature.ts`, `vegetables.ts`, `ground.ts` | A plant in a pot, compost, tall vegetables, furrows, planks over the sea |
| `windows.ts`, `lamps.ts` | Windows of the works and the tram by day and night, a pelmet, a peephole, a lit table lamp, a pool of light |
| `ways.ts`, `roads.ts`, `fronts.ts`, `roofs.ts` | A spiral stair, a back way, tram lines going down and round a corner, a tin shed, a roof |
| `tower-inside.ts`, `tram-inside.ts` | The inside of the lighthouse tower: walls, steps, a door. The inside of the tram: seats, the driver's place, a pole |
| `villages/great-wobbling/machinery.ts`, `insides/post-office.ts` | A wicker basket with a bell that spools come in, a parcel nobody has come for |
