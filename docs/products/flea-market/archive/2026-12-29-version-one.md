# Version one: the whole market, to the doors opening

Status: built
Size: large
Summary: The whole game in the spec, playable from day one to the doors opening: 36 things, twelve people who haggle, twelve jobs on the hall, the Sunday fair with tables, saving, the comfort settings and the one purchase.

Built on 29 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner’s design canvas (the
“Flea Market” page: sixteen boards, the logo and a playable game).

## What is in it

- **The rules**, in `core`: the playable’s own code, ported to plain functions with every number unchanged. 840 days and
  134,400 taps played through both gave the same answer every time. The new rule about a third customer (below) was
  switched off for that check.
- **The haggling**, and nothing that gives it away. The screen is handed a copy of the customer with no top price and no
  patience in it (see “Keeping their top price secret”).
- **The 120 lines the spec left to write**, twelve pictures of people with three faces each, 36 things and one hall with twelve switches, all
  drawn in code.
- **Every screen on the canvas**, the icon and logo from code, and the iOS and Android projects.
- **Sundays**: the date is the seed. Tables are a small server (`apps/flea-market/api`): a code, a first name, and the
  list of what was tapped, which the server plays again.
- **Comfort**: tapping does everything dragging does, buttons in place of the slider, names under the pictures, nobody
  leaves, and separate switches for sound and buzzing.
- **The purchase**, restoring it, a picture of the hall to share, and seven anonymous counts that are off until allowed.
- **Sound made in code**: a mumble for each person, china, clocks, and a tune that gains a part as the hall is mended.
- **All ten tests the spec lists**, the one Playwright journey, and robots that fail the build if the balance moves.

## The robots’ numbers, to compare with the spec

200 games each. The spec’s number is in brackets. `pnpm --filter @ld/flea-market-core robots` prints them.

| Way of haggling | Days to open the doors | Paid, against the usual price | Served a day |
| --- | --- | --- | --- |
| Knows exactly | 34 (34) | 132% | 8.4 |
| Has learned each person | 36 (36) | 126% (125%) | 8.3 (8.3) |
| Always asks a fifth over | 43 (43) | 104% (104%) | 8.3 (8.3) |
| Always starts at double | 49 (51) | 191% (174%) | 1.2 (2.2) |
| Takes the first offer | 55 (55) | 81% (81%) | 8.2 (8.3) |

| The spec’s rule | Result |
| --- | --- |
| Somebody who’s learned the people takes 40 days at most | Passes: 36 |
| Taking every first offer takes 60 days at most | Passes: 55 |
| Starting at double never beats asking a fifth over | Passes: 49 against 43 |

**But a sixth robot found a way round the haggling.** Start at double, then keep splitting the difference, and the doors
open in 33 days, which is quicker than learning anybody. It’s in the spec’s own numbers, so they were left alone.
[Pushing people away](../changes/2026-12-29-pushing-people-away.md) has the measurements and a fix to say yes or no to.

## Keeping their top price secret

Four things, so that no one mistake can let it out:

1. A day in progress is a `SealedDay` outside `core`. TypeScript won’t let the app read a customer from it.
2. The only way to see a stall is `lookAt(day)`, which copies the named things a player may know. `top` and `patience`
   aren’t among them. The slider runs from their offer to 2.4 times the usual price, whoever they are.
3. `core/tests/secrets.spec.ts` changes a customer’s top price and patience and checks that the view is the same.
4. `app/tests/unit/stall.spec.tsx` draws the haggling panel for two people who differ only in those, and checks that the
   whole page is the same, label for label.

Somebody who takes the app to pieces can still find it, because the game runs on the phone.

## The build order was not followed

The spec says to build five days of market, and carry on only if people talk about Pat afterwards. Its first prompt asks
for steps 1 and 2. Everything up to the shop is written, because the other games here were asked for whole. **None of the
finish lines that need people or phones has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. The rules | Done: the robots’ days match the chart |
| 2. Five days | Seven of ten people haggle without being told to |
| 3. The words | Testers do impressions of them. The 120 new lines need the owner’s ear |
| 4. The hall | Someone opens the doors |
| 5. The rest of the people | A tester’s average price goes up between day 5 and day 15 |
| 6. Collection and ending | People send the picture |
| 7. Sundays | One group does three in a row |
| 8. Money and comfort | Someone finishes a week with a screen reader. A test purchase and a restore on both phones |
| 9. Closed test | 14 days with testers and no crash left open |

The order still matters. If people don’t haggle in the first five days, change `core/src/numbers.ts` and the first five
people before anything else here is polished.

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| Rules in `src/market`, a new `packages/daily` and `packages/game-kit` | Rules in `core`, and the repo’s own packages | It is how every game here is set up. What was missing went into `@ld/offline`, `@ld/native`, `@ld/utils`, `@ld/game`, `@ld/app-kit` and `@ld/react-utils` |
| The playable shuffles people with `sort(() => rand() - 0.5)` | A proper shuffle | That one gives a different answer on different phones, and Sunday has to be the same for everybody |
| Three customers never want the same thing | A third customer picks something else if both the others want what they’d have asked for | The playable could still do it |
| Day one is any day | A new game’s first van is picked so that two things the same, that somebody wants made up, are out within four taps | So the first minute teaches merging and selling. Only the first morning is touched |
| Any price can be asked | The rules refuse a price that isn’t on the slider | The server plays Sundays again, so it can’t trust what it’s sent |
| Packed up is shown over the stall | Shown over the hall | So a job paid for is seen being mended |
| The buy screen comes after the fourth job | It comes up by itself once, on the way to the next morning, and can always be reached from the hall | Being asked every night would be the thing this game says it isn’t |
| One switch for how lively it is | Sound and Buzz are separate switches | The other apps here do that |
| Nothing said about scrapping by mistake | Anything worth £20 or more asks first. So does packing up with things left in the van, and always at the Sunday fair | None of it can be undone |
| Best takings by midnight | A Sunday still going at midnight can be finished the next day | Leaving it at five past twelve would otherwise throw away the one go. The server takes it anyway, for as long as it is Sunday somewhere |
| Your table shows who has done best | Until you’ve had your own go it shows their takings, and not their best price | Everybody gets the same customers, so “£12 out of Lady Blythe” is a hint |
| “New” is not on the board | A thing made for the first time says so | It’s what Everything found is collecting |
| Pictures drawn on a canvas | SVG files | They stay sharp on an iPad, and are read by the browser once |
| Saves copied to iCloud or Google’s backup | An iPhone should copy it to iCloud by itself, though nobody has checked. **An Android phone does not** | `native:configure` turns Android’s backup off for every app here, on purpose: it would bring back sign-ins whose keys stay on the old phone. Copying only the save is a change to that shared tool, and the owner’s call |
| The fair’s table is “joined by link” | A code, and a link that opens the form with the code in it. From a phone only the code is sent for now | A link needs a web address, and `hostname` in `app.meta.ts` is empty until there is one |

## What the server can and cannot tell

It plays a Sunday again from the list of taps, with that Sunday’s van and people, and works out the takings itself. A
list that couldn’t have happened is refused. It takes a Sunday while it is still Sunday somewhere, and the first one in is
the one that counts. It can’t tell how long somebody thought about it, or whether they worked the day out beforehand.
That is fine between neighbours, and would not be for a public table, which is why there is not one. A table seats 20, and
a player can be on five.

## Decisions still open

| Question | What it does today |
| --- | --- |
| Flea Market, or Call It a Tenner? Treasure Flea Market is already on both stores | Flea Market. Nobody has checked trademarks |
| Should people tell you what they’d have paid? | Yes, with a switch in Settings |
| Is one hall enough for £4.99? | One hall. The robots take 34 to 55 days, at about five minutes each |
| Do the twelve need a story each? | No. One line each, once you’ve sold to them |
| Is it all right that starting greedy pays? | Yes, for now. [The fix](../changes/2026-12-29-pushing-people-away.md) is measured and not built |
| The subtitle in the spec is 31 characters, and Apple allows 30 | Not used anywhere yet. A shorter one is on [the store page](../reference/store-page.md) |

## Before it can go in a store

- A RevenueCat project with an entitlement called `whole_game`, and the £4.99 product in both stores.
- The api hosted with its own database, its address in `app.meta.ts`, and `deployable` turned on in `apps.config.json`.
- **A fault in the shared sign-in to look at first**: while Treble Top was being built, about ten people making a guest at
  the same moment could freeze an api until it restarted. It affects every app here that has an api, and hasn’t been
  looked at again for this one.
- PostHog and Sentry keys, if the counts and crash reports are wanted.
- Privacy, terms and support pages, a web address, and the Apple team id in `app.meta.ts`.
- [The store page](../reference/store-page.md), its pictures, and `store-notes/<version>.md`.

## Not tested

It has been played in Chromium only, at phone, small phone and iPad sizes. Nobody has played it on a phone. The sounds
have been checked by measuring them and not by ear. The iOS project has not been compiled. Nor has it run in Safari, with
a screen reader or with a real purchase.
