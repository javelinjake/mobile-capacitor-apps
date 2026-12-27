# Adding a big day

Summary: The files a big day needs, in the order to write them, what the frame does for you, and the one command that says what is still missing.

Mending Morning and the Long Table were the first two, and the frame was built with them ([step 9](../changes/2026-12-25-step-09-months-and-big-days.md)). Copy how they are done. Nothing in the frame has to change for a new one: each is data, words, a small game, a page and pictures in files of its own, and a line in each list. The lists have the months in them as comments: put your line under its month, and two people adding two days never write on the same line.

All paths are under `apps/little-fixing/`. `<id>` is the day's name in `core/src/rules/big-days.json`, such as `long-table`. Its date, hours and place are in there already, and the calendar shows them.

## What is missing

```bash
pnpm --filter @ld/little-fixing-core check
```

A day nobody has started on is only a name on the calendar, and `check` lists it under "Big days still to make". Write step 1 or 2 below, and from then on it prints a line for everything that is not there yet, and fails until it is:

- **The set-up:** whoever runs it does not come, nothing to press A on, nothing to print, a gift nobody has, only one way for it to go, or it goes on until you nod off.
- **The map:** somebody standing in a wall or on somebody else, somebody or something nobody can get to, a door or a way across the place that has been blocked, or something put where somebody else stands on that day of the week. It looks before and after your part, in a village with nothing mended and in one with everything.
- **The words:** anybody who comes with nothing to say before, during or after; a way it can go with no words, nobody to mention it the next day or nobody to remember it next year; a thing put out or printed with no words; fewer than three people to mention it, or none of them on the high street; nobody to say something kind when you miss it; nobody to lend you what you did not print. Every line is held to the speech box as well, with the rest of the game's.
- **The app:** no page, no line for it, no sounds on it, no dressing, something put out that is not painted, or no icon for what you print.

The check only proves that everything is there. The tests at the end prove that it works, and only playing it proves that it is any good.

## The rules and the words (`core/src`)

| | File | What goes in it |
| --- | --- | --- |
| 1 | `rules/big-days/<id>.json`, and a line in `rules/big-day-set-ups.ts` | Who runs it (`host`), who `comes` and where they stand, the `things` put out, the one to three `prints`, how long it `takes`, and what you are given for each way it `ends`, the best first. |
| 2 | `story/big-days/<id>.ts`, and a line in its `index.ts` | Everything anybody says. `types.ts` beside it says what each piece is for. Words that belong to the game itself go under `also`, so that `check` reads them too. |
| 3 | `games/<id>/`, and a line in `games/big-days.ts` | The game: pure functions, with every number in a JSON file beside them. What is different this year comes from `bigDayDice(save, '<id>', label)`, which turns on the save and the year, so it is the same whenever you ask that year. |

### How the set-up works

- **Somebody listed twice in `comes`** goes from one place to the next. `from` is the minute of the day they get there, and `isAfter` is where they are once you have done your part: sitting down to eat, or on the platform with the cup. Without either, they are there from when it opens. Whoever runs it is there an hour before, and everybody stays an hour after.
- **`at`** is the tiles nobody can walk through, as `[x, y, wide, tall]`. `tap` is what else counts as a tap on it, for a picture that stands above its tiles. `starts` is on the thing that starts it with an A: a word with whoever runs it does the same.
- **`takes.minutes`** go by in the village as you finish, and half of them if you walk off half way. The clock is stopped while the page is open, so the day never runs out on anybody.
- **`isAllOver`** is for a day with something in more than one place, such as the three stalls at the Fete. The page is told which `thing` you pressed A on, and shutting it is not walking off. Call `soFar` as each is done, and `done` with the last one. If that never comes, what they had got to is by the bed in the morning. Keep the ids of what has been seen to in `answer`, with commas between and the id as the first word of each (`length won, bear lost`), and the frame does the rest: A on one of those only looks at it, and the line at the bottom points at the next one there is a way to. The Clocks Go Forward is one of these. Whoever runs it says `asks` when you talk to them, and not when you press A on a thing in some other room. If one of its things is in a village down the line, `nextDownTheLine` is what the line at the bottom says when that is all there is left.
- **Something can be left out afterwards.** A line in `rules/still-out.ts` says which of the `things` are still there, and until when, and `stays` in their words is what they say for as long as that is. Its picture is a sprite of your own and not an `onTheDay`. A clock that was missed is an hour out until October, and an egg that nobody found is where it was until the next April.
- **`endsAt`** is for one that finishes somewhere else: everybody walks from the allotments to the harbour, and that is where you are when the page shuts. With `onlyFor`, it is only when it goes that one of the `ends`. The same `onlyFor` on somebody in `comes`, with `isAfter`, puts them there only when it went that way.
- **`once`** on somebody in `comes` is a scene that has to have played before they come at all: Bea, Hilda and Cyril come once Much Rattling is mended.
- **`hasNoPage`** is for one with nothing to play at all. A word with whoever runs it does it, and it goes the first way in `ends`. It needs no page and nothing with `starts`. None of them uses it now: the Longest Night has nothing to win, and it does have a page.
- **Going a bit past the end.** Somebody who has begun has until half an hour after it closes to finish, which is `finishBy` in `rules/big-days/numbers.json`. However late that is, everybody is still there for half an hour afterwards (`forAWord`): somebody who comes late is quicker about it, and fewer minutes go by.
- **Two in a row.** The Longest Night is on a Saturday and Christmas dinner is the next day, so for a day or two there are two that are nearly here. Ask `bigDaysSoon`, which has all of them, and never only the first. Both are news, one at a time, and both have something to print.
- **When it opens while people are where they always are.** Do not stand anybody where they would be an hour after it closes on an ordinary day, or on a tile the café, the shop or anybody else needs: `check` says so.

### The thing you print for it

It is one way for all of them. Somebody mentions the day in the two days before, and from then on what they need is on every printer of your own, in a group called "For a big day", under the jobs and over the orders. There is nothing to measure and nothing to carry: start it as you pass, and it is put by for you when it is done. If you never do, whoever runs it lends you something (`lent`), and nothing else changes: it must never be harder for somebody who did not print one. With a choice of two or three (`prints`), the last one you made is the one you bring, and `brought` on the page is its id. If nobody told you, it is on the printer from the day before all the same.

## The page, the pictures and the sound (`app/src`)

| | File | What goes in it |
| --- | --- | --- |
| 4 | `world/art/icons/big-days.ts` | An icon for each thing you print, twelve letters by twelve. |
| 5 | `world/art/big-days/<id>/` | The painting, for the map and for the page. A colour written as `#8FD6CC` belongs in here: ESLint refuses one anywhere else. |
| 6 | `world/big-days/<id>.ts`, and a line in its `index.ts` | What is put out in each room, as sprites. `onTheDay` has them there from the morning of the day until midnight, with a look for `before` your part and one for `after`. Everything in the set-up's `things` needs one of the same name. |
| 7 | `lib/sound/small-<id>.ts`, and two lines in `small-big-days.ts` | Its sounds, from arithmetic: short, quiet and pleasant. |
| 8 | `features/big-days/<id>/`, and a line in `features/big-days/pages.ts` | The page. `page-props.ts` says what it is given. |
| 9 | `tests/unit/big-day-hands.ts` | How the robot plays it: well, badly, and wandering off. For an `isAllOver` day it is handed the `thing` it is standing at, and `ENOUGH` says how many of them each hand goes round. Then a line in `tests/unit/big-days/robots.spec.ts` for how it ought to go. |

**The kit** (`world/art/kit/big-days.ts`) has flags on a string, striped poles, a banner with your words on it, a long table with a cloth, and what stands on one: an urn, mugs, a cake, bags. Its colours are the month's, so the same table is a different table in October. Paint the rest in the colours of a dry day in May and the game does the other months, as [for a village](adding-a-village.md).

**The page** is a `MatPage` with a `BigDayPicture` in it, which paints in dots the size of the village's, whatever the size of the phone. These are there to be used:

| | |
| --- | --- |
| `BigDayPicture` | The picture. `isMoving` is for one that goes along by itself, and `paint` is then given the seconds so far. `isShow` is for one to watch, with nothing to press but the button: sideways it has two thirds of the page. `label` is what is in it, for somebody who cannot see it: write everything there that they need to play. `onLeave` is the × in its corner: `leave`. That is right once it is over as well, as long as your last move said `isOver`: otherwise give it the same as your last button. `onPoint` and `onDrag` are a finger on it, in dots, and nothing may be done only that way. |
| `useSprings` | Numbers that go where they are told, a little late and a little springy. With things calm they are there at once. |
| `useFrames` | Every frame, for something that moves by itself. Give it `!isCalm && …`. |
| `useKeptFocus` | For a page whose buttons change as you go: without it, the keyboard is lost with the button that was pressed. It goes to the filled button at the foot of the page when there is one, so that Enter goes on. |
| `stepThrough` | Where an arrow goes when there are things to choose from in rows. |
| `lf-ways` | Those things, two across, or three with `lf-ways-three`. Each is a `lf-way`. |

`assets/pages/big-days.css` has the room worked out already: on a small phone, or any phone sideways, the name of the day is only there for a screen reader, and the words are closer together. Its classes, like every page's, are seen by the whole game, so look for a name before you use it.

Say `soFar({ went, place, answer })` after every move worth keeping: it is how the day ends if they walk off now. Until the first one, shutting the page costs nothing. It takes two more things, and both are for when the page is shut before the end:

- **`soFar(how, { isOver: true })`** goes with the last move, as soon as there is nothing left to do but hear how it went. From then on B, Android's Back and coming back later are all the same as `done`, and it cannot go any other way. Without it, B on the last screen says they wandered off.
- **`soFar(how, { bookmark })`** is where they had got to, as a short word of your own. If the app is shut half way, the page finds it in `halfDone(save, id)?.bookmark` when it opens again that day, and carries on. Read it back in `core`, and take anything it could not be for a fresh start. Without one the page begins again, and somebody could do the same thing twice.

Say `done(...)` once, at the end. Everything after that (the words, the gift, the calendar, the day after, next year) is the frame's.

`place` and `answer` are for you: a number and a word that are kept with how it went, until next year. If there is something to say about the `answer` as it ends, put it in the words under `answers`, by that word, and it is said first without your page doing anything.

If there is something to say first that depends on what was done and not on how it went (the marrow that came to pieces, the list turning up), put it in the words under `first`, which is handed the save. The frame says it before the ending for the button, for B and for coming back later alike. A page that has already said it on its own passes `[]` as the last thing to `done`.

Never keep where somebody has got to in `answer`: that is what is remembered for a year, and it goes in the `bookmark`. `asBookmark` and `fromBookmark` in most of `core/src/games/` are the ones to copy, and `app/tests/unit/big-days/shut-half-way.spec.tsx` shuts every page at every step and expects the same end.

### When everybody has one thing to say to you

The Longest Night is made of this, and another day could be. Give the words a `toYou`, which has what each person says about this save, and a word with any of them says it once and writes it down (`told`). `stillToHear(village, save)` is who is left, in the order the line at the bottom sends you round. `haveToldYou(save, id)` is who has.

### When you make something that stays

`done({ went, lantern })` puts your lantern in the save, where it is yours after the day is over. It is the only thing there is of that sort.

## What every one of them has to be

- **Never compulsory, never in a hurry.** The best way it can go has to be there for somebody who only thinks and never times anything. The worst still ends kindly, and it is better if it is the funniest.
- **Played by thumb, by keyboard alone and by ear.** The arrows belong to the thing with `data-arrows`, and A presses the one filled button, or the one with `data-main`. There is never more than one filled button, or one thing with `data-main`, and that counts anything `invisible` that is only there to hold a room open. Nor may that have an `id` that something you can press has as well.
- **Readable at 320 by 568 and at 568 by 320, in large words.** Nothing on the page may change size when what is said changes: `MatPage` takes the `longest` thing it will ever have to say.
- **Words that only they would say.** Somebody at your elbow while you play is worth more than another button: the Long Table has a remark for whatever is so just now (`games/long-table/remarks.ts`), and Mending Morning one for each thing settled. Write two lots, and the next year has the other.

## How it goes, whichever day it is

- A big day is always dry (`rules/weather.ts`), and always on the same day of the same month.
- Nobody mentions one in a place you cannot get to yet, and it does not ask anything of you there. It comes round again next year.
- The line at the bottom says the day is on, after a job you asked to be shown and before everything else, and not at all once you have been. In the morning it says when it starts, if there is nothing better to do.
- A stall on the same Saturday still happens. When your day is in the evening the stall is out from eleven until four instead of five until ten (`isStallEarly` in `rules/stall.ts` works that out from your hours), and the morning, the bed and the calendar all say so. If your day is on the pier, play both and see.
- `save.bigDays[id]` has the `year` you went, how it `went`, `place` and `answer`, and `heard` and `made` for this year's news and print. `recalled` is the last day somebody made a point of telling you how it went, which the first person you talk to with a `nextDay` or `lastYear` line does for certain, once each time. So put the best of what there is to say first in each list. While it is going it has `isGoing`, and `isOver` and `bookmark` if the page said so. `haveBeenTo` is whether they finished, and `isOverForYou` whether there is none of it left to do today, because they finished or because it has closed. `lastYearAt(save, id)` is last year's, and null for anything older.

## Then

1. Look at it. The place before, during and after your part, upright and sideways. The page at 320 by 568, 390 by 844, 667 by 375 and 844 by 390, in large words, with "Steady lights" on and off, and once with nothing but the arrow keys, Enter and Escape. Then listen to it.
2. Run the core tests and the app's unit tests. `core/tests/big-days.spec.ts` and `app/tests/unit/big-days/` go over every day there is by themselves: that somebody mentions it, that it is dressed for on the day and no other, that everybody turns up and goes home, that each way it can go happens once a year, that missing it loses nothing, and that somebody remembers.
3. Write tests for its own game: that the best way is always there, that what it asks points at one answer, and that next year is different.
4. Run `pnpm --filter @ld/little-fixing-core simulate`, and see that every place still opens in its month. The neat ones have it go the first way in `ends`, the lazy ones the last.
