# Flea Market: the supplied build spec

Summary: The supplied build specification (29 December 2026), kept as written.

> Kept as supplied, copied from the owner’s document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-29-version-one.md) lists each difference. The links go to the owner’s design canvas.

Put two teaspoons together and you’ve got a teacup. Sell it to someone who’ll argue about the price, and use the money to mend the market hall. This is everything needed to build version one.

## The game on one page

A van turns up full of junk. You sort it, put matching things together to make better ones, and sell them to twelve regulars who each haggle in their own way. The money mends the hall.

| Part | Decision |
| --- | --- |
| Player | Someone who likes merge games and hates being told to wait |
| One sitting | A market day, about four or five minutes |
| You do | Merge, sell, haggle |
| Winning | All 12 jobs done and the doors open. It’s a real ending |
| What’s different | The haggling. Everyone’s got a top price, and you learn to guess it |
| Why come back | One more job on the hall, someone new to work out, and a Sunday fair against mates |
| Price | First four jobs free. £4.99 once for the rest. No energy, no adverts |
| Platforms | iPhone, iPad and Android |
| Built with | TypeScript, React and a canvas in the existing Capacitor monorepo |

**In version one:** 36 things to sell, 12 people, 12 jobs, one hall, the Sunday fair, English only.

**Not in version one:** a second hall, trading with other players, decorating, seasonal albums.

The first plan was the usual one for merge games: free, with energy that runs out and new events every week. The big ones have whole teams making those events. This version has an end instead, and a fair that makes itself from the date.

## Rules

### The van

- Each day it brings 38 things. Tap to get the next one out. It goes in the first empty space.
- Most are the cheapest of their line. About one in five starts a step up.
- Just over half the time, it’s a line that somebody waiting wants.
- If there’s no room, put two together or give one to the scrap man for 40% of its price.

### Putting two together

- Two of the same thing make the next one in the line. A teaspoon and a teaspoon make a teacup.
- There are six steps, so the best thing in a line takes 32 of the cheapest.
- Drag one onto the other, or tap one then the other.
- What’s left at night is still there in the morning.

### Customers

- Three stand at the stall at once, and eight come in a day to start with.
- Each wants one exact thing. Four in ten want something they’ve already seen on your stall.
- They’ll wait while you get 12 more things out of the van. There’s no clock, so put the phone down whenever you like.

### Haggling

- When you’ve got what they want, tap them. They make an offer.
- Take it, or slide to a price and ask for that.
- If it’s no more than their top price, it’s sold for exactly what you asked.
- If it’s too much, they come up a bit and lose some patience. Much too much costs them double.
- When their patience runs out, they walk. You keep the thing.
- Nobody walks off at your first price, unless it’s more than twice what they’d pay.
- Afterwards you’re told what they’d have gone to. That’s how you learn them.

### Mending the hall

Each night, the takings go in the pot. Jobs are done in order, and each changes the game a little: more space, more customers, a new line. The twelfth opens the doors.

There’s no rent and no way to lose. A bad day is just a small one.

## Screens

Sixteen boards are on [the Flea Market page of the design canvas](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#page-fleamarket). Each link opens that screen. The busy stall comes from a real run, stopped partway through day 14.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| [The whole market, playable](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#play-fm-00-play) | Day one to the doors opening, no saving | The tested rules, people and drawings. Port these first |
| [Home](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-01-home) | The hall as it is today | The picture changes with every job |
| [Day one](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-02-first) | Teach merging | Gone after the first teacup |
| [A busy stall](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-03-stall) | The main screen | Green edge round anyone you can serve |
| [First offer](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-04-haggle) | Haggling | The green line only shows once you’ve sold to them before |
| [Too much](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-05-pushback) | They come back at you | The slider’s left end moves up to their new offer |
| [Sold](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-06-sold) | What they’d have gone to | Same panel, no new screen |
| [Notebook](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-07-people) | Everyone you’ve worked out | One line each, never their numbers |
| [The hall](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-08-hall) | What’s next and what it costs | One picture with 12 switches |
| [Packed up](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-09-night) | End of a day | Buy the next job here |
| [Everything found](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-10-found) | The collection | Grey until you’ve made one |
| [Sunday fair](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-11-sunday) | Same day for everyone | One go, then the table |
| [The rest of the hall](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-12-buy) | The only purchase | Shown after the fourth job |
| [Settings](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-13-settings) | Comfort | Saves as you change it |
| [The doors open](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-14-open) | The ending | You can carry on afterwards |
| [Colours, type and parts](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-fm-15-parts) | For building | All 36 things and all 12 faces |

The logo is on [its own board](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-18-flea-market-logo).

## Content

It’s all drawn and working in the playable version.

### 36 things to sell

| Line | £1 | £3 | £8 | £20 | £50 | £125 |
| --- | --- | --- | --- | --- | --- | --- |
| Tea things | Teaspoon | Teacup | Milk jug | Teapot | Tea set | Silver service |
| Lights | Candle | Candlestick | Lantern | Table lamp | Standard lamp | Chandelier |
| Clocks | Loose cog | Wristwatch | Alarm clock | Carriage clock | Mantel clock | Grandfather clock |
| Seats | Cushion | Stool | Kitchen chair | Rocking chair | Armchair | Chaise longue |
| Music | Whistle | Mouth organ | Radio | Accordion | Gramophone | Jukebox |
| Pictures | Postcard | Photo frame | Box camera | Seascape | Portrait | Lost masterpiece |

Prices go up two and a half times a step for twice the bits, so it always pays to make the better thing. It also takes up less room. Music turns up after the third job and Pictures after the eighth.

### Twelve people

**Top** is the most they’ll pay, against the usual price. **Starts at** is their first offer, against their top. **Prices** is how many too-high ones they’ll sit through. Players never see these.

| Who | From day | Top | Starts at | Prices | Says first | What you learn |
| --- | --- | --- | --- | --- | --- | --- |
| Mr Osei | 1 | 115% | 75% | 3 | That’s in nice condition. | Fair man. Starts close to what he’ll pay. |
| Pat | 1 | 150% | 42% | 4 | Seen better in a skip. | Rude about everything. Pays well in the end. |
| Jas | 1 | 85% | 80% | 2 | Aw, I love it! What’s your best price? | Loves it all. Hasn’t got any money. |
| Keith | 1 | 100% | 50% | 5 | There’s a chip in that. | Will go on all day. Never pays over the odds. |
| Vera | 2 | 170% | 55% | 1 | My mother had one of these. | Pays a lot for a memory. Don’t push her. |
| Lol the dealer | 3 | 110% | 60% | 4 | I’ve got three like it in the van. | He hasn’t. He’ll sell yours for double. |
| Gus | 4 | 135% | 70% | 2 | Is it, um, is it for sale? | Too shy to say he wants it. |
| Dee | 5 | 125% | 45% | 2 | Tenner. Cash. Now. | Fast. One silly price and she’s gone. |
| Professor Lund | 7 | 190% | 50% | 3 | Hm. Is it? It might be. Hm. | If he hums twice, it’s worth a lot to him. |
| The twins | 8 | 105% | 65% | 3 | We’ve got pocket money. | Count it with them. |
| Mo | 10 | 130% | 85% | 3 | I’ll be honest, it’s exactly what I’m after. | Honest. Too honest. |
| Lady Blythe | 12 | 220% | 60% | 1 | How quaint. | She’s never asked what anything costs. Don’t make her start. |

Their top moves up or down by a tenth each time, so knowing someone gets you close but never certain.

### Twelve jobs

| Job | Costs | What changes |
| --- | --- | --- |
| Sweep up | £20 | Four more spaces to put things |
| Mend the awning | £45 | One more customer a day |
| Paint the sign | £90 | Music starts turning up |
| Fix the lights | £150 | People wait for 16 things, not 12 |
| Open the tea bar | £230 | Everyone puts up with one more price |
| New stalls | £340 | One in three things in the van starts a step up |
| Mend the floor | £480 | One more customer a day |
| Hang the gallery | £650 | Pictures start turning up |
| Patch the roof | £750 | A bigger van, 46 things |
| The coloured window | £900 | People ask for better things |
| Wind the big clock | £1,100 | One more customer a day |
| Open the doors | £1,500 | The ending |

### Still to write

Four more opening lines for each person, so they don’t repeat themselves, and two lines each for coming up, being cross and saying yes. That’s 120 short lines, and they’re most of the charm.

## Is the haggling worth it?

The first test for this idea was “do people haggle, or skip it?” They’ll skip it if it doesn’t pay, so five robots played the whole game in different ways.

*A bar chart here, “1,000 whole games played by robots, 29 December 2026”: days to open the doors. Knows exactly 34, has learned each person 36, always asks a fifth over 43, always starts at double 51, takes the first offer 55.*

All five merge the same way. Only the prices they ask are different.

| Way of haggling | Paid, against the usual price | Customers served a day |
| --- | --- | --- |
| Takes the first offer | 81% | 8.3 |
| Always asks a fifth over | 104% | 8.3 |
| Always starts at double | 174% | 2.2 |
| Has learned each person | 125% | 8.3 |

- **You can ignore it and still finish.** It’s 55 days, not a dead end.
- **Being greedy doesn’t work.** Starting at double gets great prices from the two or three who stay.
- **People matter more than prices.** Pat’s first offer is 63% of the usual price, and she’ll go to 150%. Jas opens at 68% and stops at 85%. The same trick doesn’t work on both.

### Two things the tests changed

- In the first version, the stall filled up with £50 things that nobody wanted. Now four in ten people ask for something you’ve already got.
- People used to storm off at the first high price. That felt unfair, so now you get one free mistake with each of them.

## Money

The first four jobs are free, which is most of a week in the market and eight of the twelve people. £4.99 once opens the rest.

| Free | £4.99 once |
| --- | --- |
| Days until the lights are fixed | The other eight jobs and the ending |
| Tea things, Lights, Clocks, Seats, Music | Pictures |
| Eight people | The professor, the twins, Mo and Lady Blythe |
| Your first Sunday fair | Every Sunday fair |

- **No energy.** Merge games usually sell you more goes. Plenty of people hate that, so “you never wait” goes on the store page.
- **No adverts and no gems.** There’s one kind of money in the game, and you can’t buy it.
- **It earns less per player than the usual way.** The big merge games make most of theirs from a few people who spend a lot. This makes £4.99 from anyone who likes it. The gain is that one person can run it.

If it does well, sell a second hall with six new lines and twelve new people for another £4.99. Not extra goes in this one.

## How to build it

A market day is one plain object. Every tap changes it through a small function, and the screen draws what it finds. The robots play the same day with no screen.

The tested code sits above `const ART` in `project/fm-00-play.dc.html` on the design canvas. Port it to TypeScript line for line before improving anything.

### Where it lives

```text
apps/flea-market/
  src/market/things.ts     six lines of six, and what each usually goes for
  src/market/people.ts     the twelve, their numbers and all their lines
  src/market/jobs.ts       twelve jobs and what each one changes
  src/market/day.ts        newDay, fromVan, put, sell, scrap
  src/market/ask.ts        ask(): sold, more, cross or gone
  src/draw/                things, faces, and the hall with its 12 switches
  src/screens/             one file per screen in the table above
  api/fair.ts              save a Sunday, get the table
  scripts/robots.ts        plays whole games, prints the chart above
packages/daily/            the Sunday table, shared with One Lap
packages/game-kit/         shared: saving, buying, settings rows, seeded random
```

### Data

```ts
type Thing = { line: 0 | 1 | 2 | 3 | 4 | 5; step: 0 | 1 | 2 | 3 | 4 | 5 }

type Person = {
  id: string; name: string; fromDay: number
  top: number        // 1.5 = will pay half as much again as usual
  startsAt: number   // first offer, as a share of their top
  patience: number   // too-high prices they'll sit through
  lines: { first: string[]; more: string[]; cross: string[]; yes: string[] }
  learned: string    // shown once you've sold to them
}

type Customer = {
  who: string; wants: Thing
  top: number; offer: number; patience: number   // in pounds, worked out when they arrive
  goesLeft: number                               // things out of the van before they leave
  asked: number[]                                // every price you've tried
}

type Day = {
  number: number; seed: number
  van: number; board: (Thing | null)[]           // 21 spaces, then 25
  here: [Customer | null, Customer | null, Customer | null]
  coming: string[]; takings: number
}

type Save = {
  day: number; pot: number; jobsDone: number; board: Day['board']
  soldTo: Record<string, number>; best: Record<string, { price: number; who: string }>
  today: Day | null; paid: boolean
}
```

### The heart of it

```ts
function ask(customer: Customer, price: number): 'sold' | 'more' | 'cross' | 'gone' {
  customer.asked.push(price)
  if (price <= customer.top) return 'sold'

  const silly = price > customer.top * 1.3
  customer.patience -= silly ? 2 : 1

  if (customer.patience <= 0) {
    const firstTry = customer.asked.length === 1
    if (!firstTry || price > customer.top * 2) return 'gone'
    customer.patience = 1          // one free mistake
  }

  // come up 45% of the way to their top
  customer.offer += (customer.top - customer.offer) * 0.45
  return silly ? 'cross' : 'more'
}
```

The real one also rounds offers to prices people say: to 50p under £10, to £1 under £40, then to £5.

### Never let the screen know

`top` must never reach the slider, the button colours or the label a screen reader says. If the slider stopped at their top, everyone would find it in a day. The slider always runs from their offer to 2.4 times the usual price.

### Saving

Save after every tap, including the middle of a haggle. Closing the app on a bad price shouldn’t undo it. The day’s random numbers come from its seed and how many have been used, so save that count too.

### The Sunday fair

The date makes the seed, and the seed makes the van, the people and what they want. Everyone starts with an empty stall and the finished hall. Send the server the list of what you did, not the total. It replays the list and works out the takings itself.

Themes are data: two lines that turn up more often than usual. With six lines there are 15 pairs, so it’s 15 weeks before one repeats, and nobody has to make anything.

## Access, sound, privacy and the store page

### Access

- Tap-tap works everywhere dragging does.
- **Buttons, not a slider** gives you up and down by a pound, for hands that shake or a screen reader.
- **Names on everything** puts a word under each picture. Some of the small things look alike.
- **Nobody leaves** stops people walking off while you think.
- Each space reads out what’s in it, and each customer reads out who they are, what they want and how many goes they’ve got left.
- Two matching things get a dashed edge when you pick one up, so matching doesn’t depend on colour.

### Sound

Voices without words. Everyone mumbles in their own pitch and speed, so you know Pat’s coming before you see her. China clinks, clocks tick, and the hall gets a bit louder and warmer with every job. Merging should sound like picking something up and blowing the dust off.

### Privacy

No account. A first name only, for the Sunday table, joined by link. Saves live on the phone, with a copy in iCloud or Google’s backup. Seven anonymous counts, off until allowed: `day_done` (sales, walked), `haggle_done` (who, first offer taken or not), `job_done`, `fair_done`, `buy_seen`, `buy_done`, `finished`.

`haggle_done` is the one to watch. If most people always take the first offer, the game isn’t working yet.

### Store page

| Field | Text |
| --- | --- |
| Name | Flea Market |
| Subtitle | Merge it, haggle, mend the hall |
| First line | Turn a teaspoon into a silver service. Then argue about the price. |
| Pictures | 1 Pat’s first offer, 2 a busy stall, 3 sold for £70, 4 the hall before and after, 5 “You never wait” |
| Search words | merge, antiques, market, haggle, shop, cosy, no energy, offline |

It’s crowded. [Merge Journey](https://apps.apple.com/us/app/-/id1562679234) already merges antiques, and pawn shop games already haggle, like [Haggle Battle](https://store.steampowered.com/app/3952520) on PC. I didn’t find one that does both. So the first picture is somebody arguing, not a grid of teacups.

**The name needs a decision.** [Treasure Flea Market](https://www.pocketgamer.com/treasure-flea-market/official-launch-android-ios) came out on both stores in January, and it’s also about doing up old things. “Call It a Tenner” would stand out more and says what’s different. Nobody’s checked trademarks for either.

## Tests

### How one works

```ts
describe('asking a price', () => {
  it('forgives your first mistake, but not your second', () => {
    // 1. Set up: someone who'd pay up to £10 and has very little patience
    const vera = customer({ top: 10, offer: 6, patience: 1 })

    // 2. Do two things: ask too much, then ask too much again
    const first = ask(vera, 12)
    const second = ask(vera, 11)

    // 3. Check: she stays the first time and goes the second
    expect(first).toBe('more')
    expect(second).toBe('gone')
  })
})
```

- `describe` names the thing you’re testing. `it` says the promise, in words a player would understand.
- `customer({…})` fills in everything you don’t mention with something dull. You only write the numbers that matter, so whoever reads it knows what matters.
- £12 is under 1.3 times £10, so she’s not even cross. £21 would send her straight out, because it’s more than double. That deserves its own test.
- This one checks two steps because the promise is about two steps. Usually, one is better.

To prove it works, delete the “one free mistake” line and watch the first check go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| Two teacups make one milk jug, and leave one empty space | The whole game |
| Two silver services don’t merge | There’s nothing after them |
| Asking for exactly their top price sells | The best feeling in the game |
| Asking for less than their offer still sells at what you asked | Kind, and no surprises |
| Nobody’s offer ever goes above their top | It would give it away |
| Someone who walks leaves the thing on your stall | Losing both would be cruel |
| Getting something out of a full stall does nothing | And doesn’t use it up |
| Three customers never want the same exact thing they’ve all seen | You could only please one |
| Closing mid-haggle and coming back changes nothing | People will try |
| The same Sunday is the same for two people | It’s a competition |

### Checking the balance

`robots.ts` plays 200 games in each of the five ways. It should fail if someone who’s learned the people takes more than 40 days, if taking the first offer takes more than 60, or if starting at double ever beats asking a fifth over.

### Checking the real thing

One Playwright test: start day one, get things out until two match, merge them, serve whoever wants it at their first offer, and see the takings go up by that much.

## Build order

Five days of market first. If people talk about Pat afterwards, carry on.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. The rules | `market/` in TypeScript, with tests | The robots give the same days as the chart above |
| 2. Five days | Stall, merging, haggling, the first five people | Seven of ten people haggle without being told to |
| 3. The words | All 120 lines, mumbling voices | Testers do impressions of them |
| 4. The hall | Twelve jobs, one picture that changes, saving | Someone opens the doors |
| 5. The rest of the people | Notebook, all twelve | A tester’s average price goes up between day 5 and day 15 |
| 6. Collection and ending | Everything found, the doors, carrying on after | People send the picture |
| 7. Sundays | Fair from the date, replayed on the server, table by link | One group does three in a row |
| 8. Money and comfort | One purchase, buttons for the slider, names, nobody leaves | Someone finishes a week with a screen reader |
| 9. Closed test and launch | Crash reports, older phones | 14 days with testers and no crash left open |

For step 9, a personal Google Play account opened after 13 November 2023 needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Still to decide, and how to start

### Decisions

- Flea Market, or Call It a Tenner?
- Should people tell you what they’d have paid? It teaches quickly, but some testers may hate knowing. There’s a switch for it either way.
- Is one hall enough for £4.99? The robots took 36 to 55 days, which at four or five minutes each is about three to four hours.
- Do the twelve need a story each, or is it funnier if you never find out what’s wrong with Pat?

### First prompt for Claude Code

Put this document in the repo as `docs/flea-market.md`, start in planning mode, and paste:

```text
Read docs/flea-market.md. We're building Flea Market in this Capacitor monorepo.

Build steps 1 and 2 only: the rules, then five days with the first five people.
- Design: https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko (page "Flea Market", boards fm-02 to fm-06, fm-09 and fm-15)
- Tested code: in that artifact, read project/fm-00-play.dc.html. Everything above
  "const ART" is plain JavaScript: seeded random numbers, the things, the people, the day
  and the haggling. Port it to TypeScript in apps/flea-market/src/market with every number
  unchanged. The pictures are lists of coloured shapes in ART.

Write these three tests first and show me them failing: two teacups make a milk jug, asking
for exactly their top price sells, and the first mistake is forgiven but not the second.

Then build the stall and the haggling panel. No hall, no saving between days, no purchase.
Never pass a customer's top price to a component. Show me how you've made sure of that.
```

If your coding tool can’t open the design link, download the canvas and put the files in `docs/design/`.
