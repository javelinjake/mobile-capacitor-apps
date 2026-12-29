# Little Fixing: code review, 29 December 2026

Summary: The game is big but well set up, with almost nothing repeated. What was missing was a safe, quick way to add a side quest, and that is now there. How big it is, what was fixed, and what is left to decide.

Reviewed from `c310c263` (the branch of pull request 33). Nothing in this review changes what a player sees.

## The answer

**It is set up correctly, and it is ready to be added to for years.** The size comes from how much is in the game, and not from code that has been copied about.

- The rules, the words and the pictures are kept apart. The rules know no side quest by name, so a new one needs no change to them.
- Leaving the tests out, 0.12% of it is repeated: 16 short stretches, 182 lines out of about 157,000. It was 0.16% before this review.
- Half of the functions are three lines or shorter, and no file is over 500 lines.
- There was one import loop, no feature reaching into another, and no rule that imports a picture.

The weak spot was in the way new things are added. A side quest could go in with drawings missing, and nothing said so in words anybody could follow.

## How much code there is

**222,855 lines in 1,965 files.** Without the blank lines and the comments it is 172,047.

| | Files | Lines | Code only |
| --- | --- | --- | --- |
| Drawings | 409 | 61,223 | 51,908 |
| The rest of the app: pages, moving about, sound | 650 | 51,505 | 41,988 |
| The rules | 314 | 27,233 | 19,968 |
| The words | 168 | 16,850 | 15,325 |
| Tests | 412 | 65,745 | 42,652 |
| Settings and scripts | 12 | 299 | 206 |
| **All of it** | **1,965** | **222,855** | **172,047** |

There are another 4,477 lines of data: prices, sizes, dates and who asks for what. That is what you change to alter how the game plays. The review itself made the whole thing 238 lines longer: the app and its drawings got shorter, and the checks and their tests are new.

- **It is almost three times the next biggest app here**, Pixel Pitch, at 77,051 lines.
- **Three lines in ten are tests.** They play the whole game through, from the first morning to the ending.
- **Over a quarter of it is drawings.** There are no image files: every picture is painted by code. It is loaded in pieces, as you walk into a place.
- **The story is 12,033 lines of things people say and signs you can read**, all of them checked for length and spelling marks.
- **The engine is the small part.** The rules that decide what happens are about 20,000 lines, and the session that runs the game is 288.

What all that makes: 60 repairs and 93 other things to make for somebody, 20 side quests, 13 big days, 3 villages down the line, 40 small things for the winter, 12 broken things to take to bits, 20 drawings to be given and 46 pages.

## How quick is it to add to

Tried by adding a made-up twenty-first quest from end to end, before and after, and then taking it out again.

| | Before | After |
| --- | --- | --- |
| With only its data | `check` crashed | A plain line for each thing still to do |
| With its words, and no drawings | `check` named one thing, and none of the missing drawings | All of them, each with the file it goes in |
| Files to edit | 11 | 9 |
| Who notices if you forget something | Seven test files, with messages about lists not matching | `check`, and a test that CI runs, with the same plain lines |
| Tests with the old number of quests typed into them | 4 | 0 |

## What was fixed

1. **`check` looks at the whole of a side quest**, and at every icon and every size there is to measure. It says in plain words what is missing and where it goes. It no longer crashes on something half written.
2. **CI runs it.** The half that looks at the drawings was only ever run by hand. It is a unit test now (`nothing-missing.spec.ts`), so nothing can go out with a hole in it.
3. **A quest says things once.** Which place it belongs to is worked out from where its work is, and what a mistake looks like is with the rest of its words. Two lists have gone.
4. **`check` knows the rest of what a quest needs as well**: that it pays about the same as its neighbours, that nobody has to stand in the water, that everything can be walked up to, and that somebody brings it up on the Longest Night. Nobody writing a quest would have guessed that last one.
5. **Saves are safer.** The lists of finishes, skills, printers and games that a save may have in it were copied out by hand. If a new one had been left out, the game would have refused the save of anybody who had it, and started them a new village. TypeScript now refuses to build with one left out.
6. **One way to put a picture on a page.** Nine pages had each copied the same setting up. They share `use-picture` now, and so can the next one.
7. **Four more pieces are shared**: the last scene of a story, choosing one of a few, the foot of a shop page, and the words said there.
8. **The import loop is gone**, and ten leftovers that nothing used.
9. **Two guides**: [Adding things](../reference/adding-things.md), which is where to start, and [Adding a side quest](../reference/adding-a-side-quest.md).

## Left for you to decide

- **About 50 drawings that nothing uses**, painted for the first village: a fridge, a lathe, a wardrobe, the inside of the tram and more. They cost the player nothing, because unused code is left out of the build. They are listed in [Adding things](../reference/adding-things.md), because a new quest could use them. They can go if you would rather have less to look at.
- **Two lines of story that nobody ever sees**: "Nothing's on the printers. It's a very quiet room without them." and "Two beeps. (Name): done." Worth using somewhere, or deleting.

## Not done, and why

- **The big-day pages are long** (up to about 250 lines in one function). Each is one small game, only used once, and tidy inside. Splitting them would move code about and make none of it easier to change.
- **If a save cannot be read**, the game keeps a copy of it on the phone and starts a new village. Nothing yet reads that copy back. It has not happened to anybody, but a button in Settings to try it again would be a good thing to have before a big update.
- **The app's tests are slow**: about ten minutes on GitHub for each push. Most of that is pretend players playing the whole game, which is the best protection there is. If it starts to get in the way, those can run in a job of their own beside the quick ones.
