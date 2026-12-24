# The weddings: how they are made and checked

Summary: How a wedding is generated, graded, laid out over the year and checked, how to add the next year, and which file holds each number.

The phone never makes a wedding. They are made on a computer, checked, and shipped as files in
`apps/not-next-to-keith/core/weddings/`. The app and the maker share one set of rules (`core/src/rules`), so a clue
cannot mean one thing to one and something else to the other.

## Making one

1. **Lay a table** (`maker/lay-table.ts`): choose the couple, the guests and what the chairs are near, and seat everybody.
2. **Pick clues** (`maker/pick-clues.ts`): list everything true of that table, then keep only what is needed to leave one answer.
3. **Solve** (`maker/solve.ts`): look for a second answer. Two is already too many.
4. **Grade** (`maker/grade.ts`): solve it the way a person would, crossing out chairs in rounds. A wedding that needs a guess
   is thrown away. One or two rounds is gentle, five or more is a proper sit-down.
5. **Write the words and the hints** (`maker/say.ts`, `maker/write-hints.ts`): each clue in the family's voice, and what Nan
   says at each step of the grader's reasoning.

`maker/pick-week.ts` gives each day its size and its rounds from the `WEEK` table in `core/src/config.ts`. The same seed always makes the
same weddings. `maker/by-hand.ts` holds the ones a person wrote: the first two, and 24 December 2026 from the spec.

## Checking

```bash
pnpm --filter @ld/not-next-to-keith-core check:weddings
```

It opens every shipped file and fails if a wedding has no answer or two, needs a guess, has a clue over 38 characters or
more than nine clues, uses fewer than three kinds of clue, or if a date is missing or used twice. The unit tests run the same check, so `pnpm review` and CI do too.

```bash
pnpm --filter @ld/not-next-to-keith-core read-aloud 2027-02-01
```

That prints a week as plain sentences. A computer can prove a wedding works. It cannot tell you it is boring.

## Adding a year

Do it by November:

1. `pnpm --filter @ld/not-next-to-keith-core make:weddings 2028` writes `daily-2028.json`.
2. Add the file to `DAILIES` in `app/src/lib/weddings.ts`.
3. Run the check, and read a month or two aloud.

Always name the year. With no name it makes every file again, and after a change to the maker that would change weddings people are
half way through. Never remake a year that is in a store.

If a phone's date runs past the last file, the game uses an archive wedding for that day, so there is always one.

## Where the numbers are

| Number | Where |
| --- | --- |
| Clue length, most clues, free hints, ads a day, when the purchase and the reminder are offered | `GAME` in `core/src/config.ts` |
| Size and difficulty of each day | `WEEK` in `core/src/config.ts` |
| The family and who has fallen out with whom | `core/src/family/people.ts`, `feuds.ts` |
| What clues, stories and the lines after a wedding say | `core/src/family/wording.ts`, `stories.ts`, `after-lines.ts` |
