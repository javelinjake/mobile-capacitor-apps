# Step 4: filament and boxes

Status: building
Size: large
Priority: 5
Summary: Filament comes from a shop today or on the doorstep tomorrow. Online orders come as boxes of several things, and filling the plate well gets a box done in far less time. The rules are built, and laying a plate out by hand still needs its page.

From the owner, 25 December 2026: "you have to go to the local village to go and buy new filament or order online, things like that and then it arrives the next day."

## Why

About 385 orders in a game, each one a reprint with nothing to decide. And filament is a thing you top up at a counter, so running out is never a story.

## Buying filament

*Built.*

| Where | When you get it | What for |
| --- | --- | --- |
| Pat's or Dov's counter | Now | One spool at the price in `village.json`, as before. Pat's card is stamped for each one, at either counter, and every fifth spool is free, whichever plastic it is |
| Pat's van, from the notebook | On your step at seven tomorrow | Spools in threes, any mix, 15% cheaper, and £4 for the van. Twelve at most on a slip, and as many slips as you like |
| Your own (step 7) | When you have wound it | Beach filament, for nothing |

- **It is a pad of Pat's slips, not a shop on the internet.** There is a button on the notebook's orders page, and one on the printer's page when a plastic has run out ("Order some for the morning"), beside the plastics. A plastic that is on its way says so beside its own name there, with the day as the clock has it ("ASA, due Thu"), so that it never takes a line the last of the five needs. One you could order does not also say which counter sells it, or the page would not fit.
- **Order by five.** The van goes then. After five it comes the morning after next, and the page says so before you press.
- **It works with no signal.** It is a page in a game. Nothing is sent anywhere.
- Ordering opens on day 2, when Pat has told you about the van. Until you have heard it, the notebook says Pat is after a word. Nylon joins the list when the harbour opens, whether or not Dov's reel has been mended.
- 15% comes off each spool, in whole pounds, so the prices on the page add up to the total: PLA £12, PETG £14, ASA £17, TPU £19, Nylon £29. Three of anything is always cheaper than a counter, van and all, but on the cheap ones only by £2.
- What comes by van is not stamped on the card, and nor is the spool Pat has going spare.
- Money leaves when you order. The parcel is a thing on your step with its own picture, along from the front door and out of everybody's way. Press A to open it: it slides out spool by spool. It is in the rack as soon as it is opened, so closing the app half way loses nothing.
- **A parcel is a reason to get up.** The bed never offers a lie-in past the morning one comes, nor while one is waiting to be opened, and the calendar has it down for that morning.
- A parcel left on the step stays there. It never gets wet and nobody takes it. Two make a pile, and are opened one at a time.
- When a job is stuck for want of plastic, the line at the bottom says both ways of getting some. A parcel on the step comes first, then one that is on its way.

**Finishes** are new spools you can only order or be given. They are PLA, so indoors only. Six prints each, £24 with nothing off, because no counter sells them. They join the slip once you have a stall: before that there is nothing to print in one, and £24 would be wasted. When presents can use one (step 6), that rule in `finishesByVan` is the one to widen.

| Finish | What it does |
| --- | --- |
| Silk | Shiny |
| Wood | Looks like a shed and smells of one |
| Glow | Glows after dark, in the world as well |
| Beach | Speckled. Only ever your own, so it is never on a slip |

A finish is for presents, side quests and the stall, where a thing in a finish sells for a third more, in whole pounds: £32 for a £24 box of dragon eggs. It never changes whether a repair works, because a repair cannot be printed in one, and nor can an order. For now only copies for the stall can. The spools stand along the top of the shelf by your printers, wherever that is, and glow is a light there at night.

## Boxes

An online order becomes a **box**: several things for one person, all wanted together.

| | Small printer | Large printer |
| --- | --- | --- |
| Plate | 5 by 5 | 8 by 8 |
| Things in a box | 4 to 7 | 11 to 13 |

- **A box is all one plastic**, because a printer holds one spool. So what you have in the rack matters, and so does ordering the night before.
- Large boxes are PLA, PETG or ASA. In TPU or Nylon there is not enough to gain by packing one well. They start once you have a large printer and 20 repairs behind you, and then three boxes in ten are large.
- One box a morning to begin with, and two from 28 repairs. One more comes once the ticket machine works and brings visitors, and one more on a Friday once the market is lit. The book holds five. A box that finds it full does not come, and there is another the next morning.
- **Two from 28 repairs and not from 20**, as this page first said. From 20, June brought in £1,211 where it used to bring £700.
- A box pays what its things sell for, all at once, when it is posted. No box has a deadline. One packed well pays no more than any other: what you get for it is the printer back sooner, and it counts towards knowing how.
- The friends of somebody from the stall are in Monday's box, with other things in the same plastic. One who wanted another plastic is in the Monday after's.
- Nobody is sent anything big. A big thing has a plate to itself, so there is nothing to pack.
- Every box is worth packing well. When a morning's box is drawn, `core` packs it the lazy way and then a good way, and draws again unless the good way is quicker.

Tried with a script on the real things and the blocks below, 25 boxes for each plastic: one worth packing always turned up, in one to two draws on a small plate and two to six on a large one, in under a tenth of a second. Packing well saved 36% to 45% of the printing time. It works from day 2 too, when there is hardly anything to sell. A test holds a morning of boxes to a tenth of a second.

### Filling the plate

The plate is a grid. The box's things are blocks beside it.

- **Drag a block on, tap it to turn it.** Six ways round, so it can lie flat or stand up. With keys: arrows move it, A turns it, B puts it back.
- **A plate takes as long as its tallest block**: three hours for each square of height. A tall thing on a plate of flat ones holds them all up. In the same trial a box took about 6 hours packed well and 10 and a half packed lazily: done by the van at five, or not until tomorrow.
- A box can take more than one plate. Lay them all out at once and they wait in a queue.
- **Room left over? Drop in something for the stall.** Spare squares are how the stall's box gets filled from now on.
- **Your repairs can share.** Two repairs in the same plastic go on one plate, and so do a repair and a box. This is what makes a day trip in step 8 worth planning.
- "Fill it for me" is always there. It works, and it is the lazy way.
- It is a neat job when all of it is laid out in one go and takes no longer than the good way `core` found. Taking a plate of it back off the queue undoes that.
- The travelling printer never takes a plate, and nothing in a finish goes on one.
- The rules are built, and the page where you do it by hand is not. For now the printer's page shows a box with what is in it, what it pays and how many plates it makes, and one button, "Fill it for me". `BoxToPrint.tsx` is what the page takes the place of.

### The blocks

Every thing you can sell gets `block`, in squares, lying flat. Big parts have none: one big part takes the whole large plate, as now. `check` fails if a small one has none, or if one cannot lie flat on a small plate.

| Block | Things |
| --- | --- |
| 3 × 1 × 1 | shelf-pegs, claw-finger, stall-pegs, guards-whistle, helter-skelter-hooks, hive-roof-catch, skylight-catch, music-box-key, cable-clips |
| 4 × 1 × 1 | gate-handle, reel-handle, tide-clock-hand, station-clock-hand, fair-organ-keys, hatch-catch, lighthouse-door-handle |
| 2 × 2 × 1 | radio-knob, digger-wheel, steam-tap-knob, parcel-scale-feet, ticket-machine-gear, seed-drill-wheel, telescope-focus-knob, salt-shaker-lid, star-map-pins, suitcase-wheel, fog-bell-pad, model-train-coupling |
| 3 × 2 × 1 | shower-bracket, letterbox-flap, missing-f, vent-clips, crane-switch, candyfloss-guard, hive-spacers, hook-a-duck-rings, cup-hooks, pattern-drawer-pulls |
| 2 × 2 × 2 | printer-feet, washing-machine-foot, queue-post-tops, walking-stick-foot, bench-end-caps, canteen-urn-tap, fender-plugs, signal-lever-cap, plant-pots |
| 3 × 2 × 2 | tram-lever, ghost-train-jaw, scarecrow-hand, water-butt-tap, hose-joint, coin-scoop, net-floats, dragon-eggs |

The five repairs that use this skill (hive spacers, scarecrow's hand, hook a duck rings, fair organ keys, star map pins) come as several pieces of one job on one plate, with the same rules. A repair on its own takes the minutes it takes now. For these five, that is the time with every piece lying down, and a plate that stands twice as tall takes twice as long.

| Repair | Pieces |
| --- | --- |
| Hive spacers | three of 3 × 2 × 1, and 2 × 1 × 1 |
| Scarecrow hand | 3 × 3 × 1, two of 3 × 2 × 1, and 2 × 1 × 1 |
| Hook-a-duck rings | 4 × 1 × 1, four of 2 × 2 × 1, and 2 × 1 × 1 |
| Fair organ keys | four of 4 × 1 × 1, and two of 2 × 2 × 1 |
| Star map pins | four of 3 × 2 × 1 |
| Lens gear, the fourth piece | 4 × 4 × 2, and seven of 3 × 2 × 2, on the large plate |

Every one of them fits lying down, and never by laying each piece as it comes. `check` holds them to both. Seven teeth of 4 × 2 × 2, as step 5 first had it, go on any way you like, so there was nothing to work out.

Three new everyday things, so that early boxes are not all dragon eggs. All PLA: phone stands (3 × 2 × 1), plant labels (4 × 1 × 1), egg cups (2 × 2 × 2).

## Fewer printers, more to do with them

A printer makes a plateful, so 24 of them is too many. Prices stay as they are.

| Place | Printers now | Printers then |
| --- | --- | --- |
| Box room | 2 | 2 |
| Garage | 4 | 3 |
| Your shop | 8 | 4 |
| The works, bay 1, 2, 3 | 12, 18, 24 | 5, 6, 7 |

Repairs and boxes keep the first four or five busy, and the stall is the rest. **Bay 3 has room for seven and not eight.** The simulator settled it: the seventh has something on about one day in six, for somebody who buys every printer there is, and an eighth would have stood idle. A test fails if any printer a place sells is busy on fewer than one day in eight.

In the works the sixth printer stands in bay 2 and the seventh in bay 3, so that each bay has something in it once it is yours (`places/stands.ts`).

What a plate holds, how many printers a place holds and how many boxes a morning brings are each worked out in one place, from the save: `plateSize` and `printersItHolds` in `rules/printers.ts`, and `boxesToday` in `rules/boxes.ts`. That is where a reward changes them. The big plate is in already: small printers take 6 by 6 once `rewards` has `big-plate` in it, and nothing gives that until step 6.

**Helpers take away the walking, never the choosing.** You lay plates out and they wait in a queue.

| Who | Now | Then |
| --- | --- | --- |
| Bex, by day | Starts whatever sells | Takes a finished plate off and starts the next in the queue |
| Dev, by night, from 5 printers and not 8 | The same | The same, overnight |
| Marta | Boxes the orders | The same |
| Tomasz | Takes them to Pat | The same |
| Wren | Fits a new one when something gives way | The same |

A save with more printers than the new limit keeps every one it has.

## The save

`orders` becomes `boxes`, and a printer's job can be a plate. This raises `SAVE_VERSION` to 2.

```ts
interface Box { id: string, plastic: PlasticId, isLarge?: true, pieces: { item: string, price: number, isDone: boolean }[], day: number, note: number, isNeat?: true }
interface OnPlate { item: string, for?: string, x: number, y: number, block: Block }
interface Plate { id: string, kind: 'small' | 'large', plastic: PlasticId, things: OnPlate[] }
type Job = Print & { left: number, takes: number, plate?: { x: number, y: number, block: Block, print: Print }[] }
// Save: boxes: Box[], nextBox: number, plates: Plate[] (the queue)
```

A thing on a plate says whose it is (`for` is a box, the stall, or nothing for a repair), because a plate can be shared. A finished box is one parcel on the shelf and in your hands, and it goes by the first thing in it.

Upgrade from version 1 (`rules/upgrades.ts`): waiting orders go into boxes of up to five, oldest first, at the same prices, a box to each plastic. Orders that were printed already go in boxes of their own, ready to tape up, and so do the ones in your hands, so that nothing you could have been paid for today has to wait for something else. A print for an order that is on a printer stays there and goes in its box when it is done. No money, print or order is lost. The six saves in `core/tests/saves-v1` were made with the game as it was before, the fullest with 24 printers going, and a test opens every one and adds up the money to come.

## What the simulator says

`pnpm simulate 60`, which is 60 games for each of 14 kinds of player. All 840 reach the end.

| Player | Hours | The light | Boxes | Money that comes in |
| --- | --- | --- | --- | --- |
| Does everything, and packs well | 4.1 | day 46 | packed the good way | £9,136 |
| Lays plates out as they come | 4.1 | day 47 | laid out, never turned | £8,941 |
| Fill it for me | 3.5 | day 47 | one press | £9,227 |
| Ignores boxes altogether | 3.1 | day 51 | none | £3,166 |

- **Nobody is held up.** Every place opens in its month for all 14: the harbour on day 6, the pier on day 16 (17 with no boxes at all), the works on day 29. With no boxes the light comes back on day 51, two days into December and inside the three days we allow.
- **The game is 4.1 hours and not 3.4**, for somebody who lays every plate out by hand. With "Fill it for me" it is 3.5.
- **Packing well does not pay more**, because it is how many boxes come that says how much there is to earn, and a small plate is quick enough for them either way. What it gives back is printers: somebody who packs well has the last printer in the shop free one day in four, and somebody who never does has it free one day in fifty. That is what the side quests, the presents and the villages will want it for. If playtests say it feels like nothing, the place to put something is `finished` in `rules/boxes.ts`.

How often each printer has something on, the busiest first:

| Player | Box room, 2 | Garage, 3 | Your shop, 4 | Bay 2, 6 | Bay 3, 7 |
| --- | --- | --- | --- | --- | --- |
| Does everything | 100 75 | 88 65 42 | 98 93 92 74 | 92 89 86 68 51 47 | never buys it |
| Fill it for me | 100 100 | 91 88 80 | 100 100 100 98 | 99 99 98 95 92 90 | never buys it |
| Buys every printer | 100 73 | 88 65 42 | 98 92 92 76 | a day at most | 92 85 82 67 43 26 17 |

Money that comes in, a month at a time, in pounds:

| | May | June | July | August | September | October | November | In all |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Does everything, now | 633 | 896 | 1,426 | 1,452 | 1,815 | 1,896 | 1,018 | 9,136 |
| The same, before boxes | 392 | 700 | 1,218 | 1,891 | 2,641 | 3,379 | 1,550 | 11,771 |

To the end of August, which is as long as there is a place to save for, it is 5% more than it was. After that it is less, and so is what there is to buy: £3,300 or so goes on places and printers now, and it was £6,000 when there were 24 to fill. What is left over at the end is about the same.

**Eleven repairs pay more than they did**, so that somebody who never prints a box can still pay for what the story needs in time: net floats £50 (was £30), crane switch £30 (18), reel handle £32 (20), salt shaker lid £16 (10), queue post tops £24 (14), tide clock hand £38 (24), hose joint £26 (14), water butt tap £30 (16), hive spacers £38 (22), hive roof catch £22 (14) and seed drill wheel £44 (26).

## Where

- Built, in `core/src`: `bench/grid.ts` (blocks and room), `bench/plate.ts` (the skill), `rules/boxes.ts` (in place of `order-book.ts`), `rules/parcels.ts` (was `orders.ts`), `rules/packing.ts` (lazy and good), `rules/plates.ts` (laying out, the queue, starting one), `rules/printers.ts` (sizes, how many, and the list of workbenches), `rules/upgrades.ts`, `places/stands.ts`, `play/plates.ts` and `story/plates.ts` (what a page calls, and what is said), `check/blocks.ts`.
- Built, in `app/src`: `features/making/BoxToPrint.tsx`, and a row for each box on the notebook's orders page.
- To come: `app/src/pages/PlatePanel.tsx`, and the page for the skill. `plateSkill` is not in `SKILLS` until that is there.
- Built: `core/src/rules/{deliveries,stamp-card,finishes}.ts`, `core/src/play/ordering.ts`, `core/src/story/scenes/van.ts`, and `app/src/pages/{OrderingPanel,ParcelPanel}.tsx` with `app/src/features/ordering`. The parcel is in `places/home.ts`, only there when one has come.

## Tests

- Ordered at 16:59 it comes tomorrow. At 17:00 it comes the day after.
- A parcel left for a week still has everything in it.
- You are never asleep past the morning a parcel comes, and the slip and the calendar say the same morning.
- The fifth spool from a counter costs nothing, and a sixth costs the full price.
- A block cannot go over another or off the edge, however it is turned.
- A plate takes three hours for each square of its tallest block, and a repair on its own takes what it does today.
- A box is never in two plastics, and a repair can only share a plate with the same plastic.
- Every box drawn in 200 mornings is quicker packed well than packed lazily.
- "Fill it for me" always gets every piece on, and is never neat unless it happens to be as quick.
- Bex and Dev only start plates you laid out, in the order you laid them.
- A version 1 save with orders waiting, on printers, on the shelf and in your hands comes through with the same money to come.
- Every printer a place has room for has something to do.
- Somebody who never prints a box still gets the light back in time.
- The parcel, the ordering and the plate work with the network off.

## Done when

In a playtest, somebody turns a block over on purpose to save time, without being told they can.
