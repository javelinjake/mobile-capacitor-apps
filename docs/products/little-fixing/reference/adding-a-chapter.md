# Adding a chapter

Summary: The files a new chapter of the story needs, in the order to write them, the one command that says what is still missing, and how letters get to the mat.

Chapters are added for years on one purchase, so this has to be easy. The Other Light was the first made this way ([step 10](../changes/2026-12-25-step-10-after-the-light.md)): copy how it is done. A chapter is a row, some words, and pictures in files named after it.

All paths are under `apps/little-fixing/`. `<id>` is the chapter's name in the code, such as `other-light`.

## What is missing

```bash
pnpm --filter @ld/little-fixing-core check
```

Do steps 1 to 3, then run it after every step. It prints a line for each thing that is not there yet, in plain words: a letter nobody has written, a job that is not on any map, a scene nobody would know was waiting, a person with no voice, a picture nobody has drawn. When it is quiet about your chapter, everything is there. TypeScript finds the lists that have no line for it.

The check only proves that everything is there. The robot at the end proves that it works, and only playing it proves that it is any good.

## Which kind is it

| | What it is | What it needs |
| --- | --- | --- |
| A village down the line | An hour on the railcar, eleven jobs, three people | [Adding a village](adding-a-village.md), and step 1 here with `"isVillage": true`. Its words for the story page come from its `known`. |
| A story of its own | Something happens here, with jobs, scenes and perhaps somebody new | All of this page |

## The rules and the words (`core/src`)

| | File | What goes in it |
| --- | --- | --- |
| 1 | `rules/chapters.json` | A row at the end: the `id`, `since` (the version of the game it comes out in, such as `1.4.0`), and `"hasLetter": true`. The order is the order the story page tells them in. Anything that comes with an update needs a letter, or nobody would know. |
| 2 | `rules/<id>.ts`, and a line in `ownRules` in `rules/chapters.ts` | When it can begin and when it is over, worked out from the save. Numbers go in `rules/<id>.json`. It has to wait for whatever it follows, and never for a day that can be missed: somebody who comes back a year later carries on where they left it. |
| | A line in `chapterTurns` in `rules/chapter-jobs.ts` | When each of its jobs comes round. After that they never wait for each other's mornings, and never hold up anything else. |
| 3 | `rules/id-types.ts` | The id in `SetId`, and anybody new in `Who`. |
| 4 | `rules/parts/<id>.json`, and a line in `rules/parts/index.ts` | The jobs. Ordinary parts, each with `set` as the chapter's id. The clue has to point at one plastic, and a job with a `fit` needs a `fitClue`. |
| | `bench/shapes.ts` and `bench/boards.ts` | A drawing for each job with a `shape`, and a board of pegs for each with `gears`. |
| 5 | `places/<id>.ts`, and one wrapper in `places/rooms.ts` | What it adds to the rooms there already are: a thing for each job, `by-<job>` for whoever watches it go in, and `scene-<scene>` for the cast. Everything has a `when`, so none of it is there before its turn. |
| 6 | `story/chapters/<id>/`, and a line in `story/chapters/index.ts` | `index.ts` is a `ChapterStory`: `words` (the story page: before, during and after), `letter`, the words for each job, what every mistake looks like, what anybody new says, what it gives everybody else to say, the scenes, and a last scene over pictures if it has one. |
| 7 | `play/outcome.ts` | Only with a last scene: the id in `FinaleId`. One scene `opens` `{ kind: 'finale', village: '<id>' }`. |
| 8 | `play/guide.ts` and `play/whats-on.ts` | Only if it asks for something that is not a job or a scene, as reading the light is: a line at the bottom that says where to go, and a day worth getting up for. |
| 9 | `simulate/distances.json` | `part-<job>` for each job, for the pretend players. |

`before` is on the page while the chapter is next, under the word "Next" and without its name. It must not give away what happens.

## The pictures and the sound (`app/src`)

| | File | What goes in it |
| --- | --- | --- |
| 10 | `world/places/<id>.ts`, and a line in its `index.ts` | Each job as a sprite with `part`, looking different once it is mended. The painting goes beside the place it is in, under `world/art`. |
| 11 | `world/art/icons/<id>.ts`, and a line | An icon for each job, twelve letters by twelve. |
| 12 | `features/measuring/<id>.ts`, and a line in `things.ts` | What the callipers close on, as `'<job> <size>'`. A size that looks the way it always does (a bore, a pin) is there already. |
| 13 | `world/art/people/cast/<id>.ts`, a line, and a voice in `lib/sound/people.ts` | Only for somebody new. No two people may look alike from behind. |
| 14 | `features/finale/<id>.ts`, and a line in its `index.ts` | Only with a last scene: a picture for every `shot` the story names, and what is in it for somebody who cannot see it. |

## Letters

The mat is just inside your front door. One page reads a letter of any kind, and it knows nothing about where the letter came from.

- A chapter's letter comes by itself, the first morning anybody can begin it: also to a village that was finished years ago. It never comes twice, and nobody ever comes down to more than two.
- **A new kind of letter** (an invitation) is two lines: one in `KINDS` in `rules/letters.ts` (its shape is in `rules/letter-kinds.ts`), which says what is `due` on a morning, and one in `letterKinds` in `story/letters.ts`, which gives its words. Its ids are `<kind>:<whatever it is about>`. Nothing on the page, the mat or in the save has to change. When there is only room for some of them, the kinds go through the door in the order they are written.
- **From away and the postcards** are two such kinds, in `rules/away.ts` and `story/away/`. To add a place that writes, add its job to `rules/parts/away.json`, its board or drawing if it has one, a line in `story/away/places.ts`, its words in `story/away/jobs-two.ts`, an icon, and a picture in the app's `world/art/postcards.ts`, at the end of each list. Leave `letters` in `rules/away.json` at 24: that is how long a round is, and changing it would change what every letter anybody has had was about. `check` says what is missing. The new one is the next to come for anybody who has had the first twenty-four, comes once, and opens the book again until its postcard is on the wall.
- A letter that this version of the game does not know is dropped when a save opens, and the save is fine.

## The book

The page that adds everything up counts a new chapter by itself, and its jobs if they are in a village. For somebody who had filled it in, it says "There's more now" until they have done the new part, and then everybody comes to the gate again. The Playtest page has a village for it. Something of a new kind is one line in `bookRows` (`rules/book.ts`), its words in `story/book.ts`, and where to go for more of it in `play/book-next.ts`. It must be something that can always still be done, whatever order somebody plays in: `tests/simulate-book.spec.ts` has a robot fill in the whole book, and its player in `simulate/kinds.ts` has to know how to do the new thing.

## Then

1. Play it. Every picture before and after, upright and sideways, by day and after dark, with "Steady lights" on and off, by thumb and by keyboard. Read all of it out loud.
2. Give it a robot. `tests/unit/other-light.spec.ts` plays one from the morning after the ending to the end of the chapter, doing only what the line at the bottom says. If the robot stops, so would a player.
3. Give it a line or two on the Playtest page (the app's README says how).
4. Give the pretend players the way through it in `simulate/chapters.ts`, run `pnpm --filter @ld/little-fixing-core simulate`, and see how long it takes.
5. Write the changeset. The letter tells the players who are there already; the store notes tell everybody else.
