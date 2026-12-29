# Mudfest: the supplied specification

Summary: The supplied build spec (29 December 2026), kept as written, apart from its byline, its links to private pages and one chart.

> Kept as supplied. Where the game and this differ, the game wins: see [how it works](how-it-works.md) for each difference and why.

You run a music festival for one long wet weekend: book the bands, put the loos somewhere sensible, open the gates and deal with whatever goes wrong. The crowd is real, every pair of feet makes mud, and mud is what beats you.

## The game on one page

| Part | Decision |
| --- | --- |
| What you do | Book three bands a day, set the field up, open the gates, then send three crews wherever they’re needed most |
| A sitting | A day is about three and a quarter minutes, plus setting up. A weekend is about 20 minutes |
| How you lose | You don’t, quite. You get no stars, everybody goes home brown, and you can’t afford the next field |
| How you win | Finish Sunday with enough stars and money to hire a worse field |
| Where it runs | iPhone and Android first, upright, one thumb. Then Steam, where people already buy festival games |
| What it costs | Friday is free. The rest is £4.99, once |
| Why it might work | Nobody has to be told what a bad festival is like |

**In version one**

- Three fields, twenty made-up bands and fifteen sorts of trouble (ten are written and drawn)
- Bars, loos, chip vans and boards to put down
- A crowd you can watch: every little person is ten people, with their own thirst, hunger and bladder
- Weather that’s forecast, so it’s your fault

**Not in version one**

- Real bands, or anybody who sounds like one
- An endless mode, a park to design, or paths to draw for the love of it
- Playing with other people
- Crowd crushes, fights, drugs or anyone getting hurt. The worst that can happen here is a lost wellie

**What changed from the first idea.** The first scope had it in Godot. It’s in TypeScript now, because the crowd turned out to be cheap to run and it can share your other games’ code. The stage doesn’t move, because moving it only made the field harder to read. Everything else in the first scope is still here.

**Who else is out there.** [Festival Tycoon](https://store.steampowered.com/app/1326270/) and [SoundFest](https://store.steampowered.com/app/4619060/) are both on Steam, for longer sittings at a desk. The closest is [A Festival Management Roguelite](https://store.steampowered.com/app/5026870/), which has you draft the bands and manage the crowd as it happens, but it’s for Windows and hasn’t got a date. I found nothing like it for a phone in 20 minutes, and no other game called Mudfest. I haven’t checked trademarks.

## Rules

### The weekend

1. You start Friday with £6,000, one bar and one block of loos.
2. **Book.** Each day has three slots, and each slot offers two bands: a cheaper one and a bigger one. The forecast is on the same screen.
3. **Set up.** Put things on the field. Anything you bought today can go back for a full refund until the gates open. After that it stays for the weekend.
4. **Open the gates.** 1,100 people on Friday, 1,600 on Saturday, 2,100 on Sunday. The clock runs from 2pm to 11pm.
5. **Afterwards.** You get up to three stars, a graph of the day’s mood, and the two things people moaned about most, with a tip.
6. Overnight you get the next day’s ticket money: £2,400 for Saturday, £3,600 for Sunday. The mud dries a little, by 15%.

### What you can put down

| Thing | Cost | Size | What it does |
| --- | --- | --- | --- |
| Bar | £700 | 2 squares | Serves 3 at once, 4.5 seconds each. Makes £16 a go |
| Loos | £450 | 2 squares | Take 4 at once, 5 seconds each. Full after 22 goes, and shut until a crew empties them |
| Chips | £600 | 2 squares | Serves 3 at once, 4 seconds each. Makes £18 a go |
| Boards | £45 | 1 square | People walk faster on them, and the ground underneath never turns to mud |
| Straw | £40 | 3 by 3 | Thrown by a crew while the gates are open. Takes three quarters of the mud away, for now |

The field is 15 squares by 20. The stage has the top three rows in the middle. Nothing but boards can go right in front of the stage or by the gate.

### The crowd

- Everybody gets thirsty, hungry and full at their own rate. A drink fills the bladder by nearly a third.
- Every second or two, each person picks the thing worth going to most: how badly they need it, less how far it is and how long the line looks.
- After 26 seconds in a line they give up, crosser than before.
- Good music makes people put up with nearly anything, but not a full bladder.
- People turn brown when they’ve had enough.

### Mud

- Mud comes from feet, on wet ground. When it’s soaked, 42 of the little people crossing a square take it halfway to mud. When it’s dry it takes 277.
- Mud slows people down to a third of their speed, so they arrive late and crosser, and it spoils their mood while they stand in it.
- People go round it when there’s a better way, which is how one bad path becomes two.

### Crews and trouble

- You’ve got three crews. Tap a yellow sign and the nearest free one goes. They can only do one thing at a time.
- Twice a day something goes wrong and time stops. You get two answers. Usually one costs money and the other costs a crew, or the crowd’s patience.

### Stars

| Average mood for the day | Stars |
| --- | --- |
| 64 or more | 3 |
| 55 to 63 | 2 |
| 45 to 54 | 1 |
| Under 45 | None |

The Long Hill costs £9,000 and wants 4 stars from the weekend before. The Water Meadow costs £12,000 and wants 5.

## Screens

All of them are on the Mudfest page of the canvas. The crowds, queues and mud in the pictures are real moments from test weekends, not drawn by hand.

| Screen | What it has to do |
| --- | --- |
| Play this | The whole weekend on Bottom Field, playable now |
| Home | One big button that says which day it is |
| Three fields | What each one does to you, and what it costs |
| Book three bands | The forecast, the money and the total, all in view |
| Set the field up | Pick a thing, then tap or drag. Says how many people you’ve got enough for |
| Friday afternoon | Three meters, who’s on, and one line saying what to worry about |
| Trouble | Time stops. Two answers, with the cost on the button |
| The loos are full | Yellow signs on the field, and a button that sends the nearest crew |
| Saturday night, no boards | What going wrong looks like |
| Saturday’s done | Stars, what they moaned about, and one thing to try |
| Sunday night, going well | The busiest it gets: 2,100 people |
| The weekend’s over | Three days of stars, and the next field if you can afford it |
| All twenty bands | Who you’ve had, how big they are and what they bring |
| Settings | Including one that stops the clock for every sign |
| After Friday | The only time the game asks for money |
| The Long Hill | Rain carries the mud down to the gate |
| The Water Meadow | A river, two bridges and one crowd |
| Colours, type and parts | Everything to build the rest from |

The logo is from the first round.

**The look.** Black panels, one acid yellow and one hot pink, like a cheap festival poster. Yellow is always the thing to do next. Titles are in Rubik Dirt and everything else is in Rubik. The field is the only thing with any other colours in it.

## Content

### Twenty bands

Pull is how big a draw they are, out of five. I made all of the names up, but somebody may have got there first, so search for each one before launch.

| Band | Pull | Cost | What comes with them |
| --- | --- | --- | --- |
| The Big Shop | 5 | £1,300 | Always ten minutes late |
| Weather Permitting | 5 | £1,450 | Fans drink a lot |
| Sheila | 5 | £1,600 | No trouble at all |
| Layby | 4 | £750 | Everybody jumps. Bad for grass |
| Moist | 4 | £850 | Better in the rain |
| Brass Neck | 4 | £900 | Fans drink a lot |
| Uncle Disco | 3 | £400 | Everybody jumps. Bad for grass |
| The Passive Aggressives | 3 | £400 | Always ten minutes late |
| Tractor Factor | 3 | £500 | Will tow a van out for you |
| Big Coat | 3 | £500 | Better in the rain |
| Cheese Board | 3 | £500 | Fans eat a lot of chips |
| The Car Park Attendants | 3 | £500 | Bring their own generator |
| The Lost Property | 3 | £550 | No trouble at all |
| The Contraflow | 2 | £200 | Always ten minutes late |
| Slightly Damp | 2 | £250 | Better in the rain |
| DJ Roundabout | 2 | £250 | Everybody jumps. Bad for grass |
| Kevin and the Extensions | 2 | £250 | Bring their own generator |
| Nan’s Carpet | 2 | £300 | No trouble at all |
| Dad’s Shed | 1 | £100 | Fans eat a lot of chips |
| Half a Shandy | 1 | £100 | Fans drink a lot |

The twists are real rules, not jokes. Jumping makes mud four times as fast in front of the stage. A band with its own generator means no power cuts that day. Tractor Factor, on second, means the headliner’s van never gets stuck.

### Trouble

Ten are written and drawn. Two come up each day, and none of them twice in a weekend.

| What happens | One way out | The other |
| --- | --- | --- |
| The headliner’s van is stuck in the car park | Send the tractor, £600 | They walk it, and start 14 seconds late |
| The power’s gone, and so has the music | Send a crew. No music until they’ve fixed it | Ring the generator man, £400 |
| A bar’s run dry | Send a crew. It’s shut until they get there | Free squash for all, £250 |
| There’s a dog on the stage | Leave him. The front rows love it, but the music stops for 5 seconds | Find his owner. Everyone’s slightly happier |
| The farmer says it’s too loud for the cows | Turn it down. The front rows sulk | Give him a wristband, £300 |
| Forty people have lost a wellie | Sell them odd ones. You make £400 and they resent it | Give them away, £200 |
| Sheep. Quite a lot of them | Send a crew | Call it a petting zoo. People love it and the middle of the field turns to mud |
| The chip van’s been frying in lard | Change the oil, £150 | Say nothing. People find out |
| The council want to look at the loos | Make them a cup of tea. It’s a £500 fine if any are shut | Hire extra cleaners, £350. Every open block is emptied |
| Somebody’s gazebo has got away | Send a crew after it | Wave |

**Five more to write.** Some starters: a wedding party turns up at the wrong field, the headliner wants the loos moved, a man’s selling his own chips over the fence, somebody’s found a badger, and the sun comes out and everybody burns. At least two of these should matter for the rest of the day, because none of the ten do yet.

### Three fields

| Field | What’s different | To hire it |
| --- | --- | --- |
| Bottom Field | Flat and dry | Yours already |
| The Long Hill | When it rains, mud slides down towards the gate | £9,000 and 4 stars |
| The Water Meadow | Always damp, with a river across the middle and two bridges | £12,000 and 5 stars |

### Words

The game never uses more than one line to tell you something. It says what to do, or it says something funny, and it doesn’t try to do both at once.

## The crowd, and what the robots found

I wrote the crowd first, then ten robot organisers to run it. Each one did ten weekends on all three fields.

- **Doing nothing gets you nothing**, and so does spending it all on bars. Good.
- **Boards matter most.** Take them away from the best robot and it drops from 7.4 stars to 2.7. By Sunday that robot has boards on about half the field.
- **Emptying the loos is worth two stars.** That’s the main job for the crews, so it needs to hurt when you forget.
- **Bigger bands are worth it, just.** Booking the dearer band every time gets 7.4 stars and finishes with £14,600. The cheaper ones get 6.1 stars and £19,100. That’s a real choice, but only a small one.
- **The Water Meadow is harder, but the hill isn’t.** The best robot gets 6.2 stars in the meadow and 7.7 on the hill. The hill punishes anybody who skips the boards, and nobody else.
- **A careless player gets about one star.** That’s one extra bar, one block of loos, a chip van and a path each day, with the crews kept busy.

### What the tests changed

- In the first go, people went to the bar as soon as they were slightly thirsty, so a third of the crowd was always in a line. Now they wait until they need it.
- Emptying the loos made no difference at first, because a big enough band cancelled out a full bladder. Now nothing does.
- The loos hardly ever filled up. They hold 22 goes now, down from 90.
- Cheap bands won every time, because the good ones cost so much that there was nothing left for boards. I cut the prices by more than half and made a big band feel bigger.

### What still isn’t right

- There’s too much money about on Sunday. The best robot runs out of places to put things before it runs out of cash.
- The cure for mud is always more boards, and by Sunday the field is mostly planks. Dearer boards every day, or boards that sink, might fix both of these.
- In the trouble cards, always picking the first answer and always picking the second come out the same. The choices are funny, but they aren’t hard yet.

## Money

- **Friday’s free**, as often as you like, on Bottom Field. It’s a proper day with a proper ending, and it takes about five minutes with the setting up.
- **£4.99, once, for the rest**: Saturday, Sunday, the other two fields and everything in them. It’s asked for once, after Friday, and again only if you tap Saturday.
- **No adverts, no coins, no waiting.** The game already has pretend money in it. Selling that for real money would spoil the whole thing.
- **Steam later**, at a few pounds more, with a fourth field and the mouse and keyboard sorted out. The festival games already there cost [about $13](https://store.steampowered.com/app/1326270/) and [about $12](https://store.steampowered.com/app/4619060/), so there are people who buy these.

Friday has to end well enough to make you want Saturday, but not so well that you feel finished. Two stars is about right for a first go. Watch how many people who finish Friday tap Saturday. That one number tells you whether the price or the game is wrong.

## How to build it

### Where it lives

- `apps/mudfest` in the same monorepo as the others: TypeScript, React for the panels, one canvas for the field, Capacitor for the phones.
- `apps/mudfest/src/engine` is plain TypeScript with no React, no canvas and no clock. It’s the part the robots test.
- `packages/game-kit` for sound, buzzing, saving, settings and the shop. There’s no server, and no `packages/daily`.

### Data

```ts
type Need = 'dry' | 'full' | 'food'            // 0 is fine, 1 is unbearable
type KitType = 'bar' | 'loos' | 'chips' | 'boards'

interface Person { id: number; x: number; y: number; dry: number; full: number; food: number; mood: number; goingTo: number | 'stage' | 'home' | null; waiting: number }
interface Kit { id: number; type: KitType; gx: number; gy: number; line: number[]; uses: number; shut: boolean; fresh: boolean }
interface Job { id: number; type: 'loos' | 'straw' | 'power' | 'barrel' | 'sheep' | 'gazebo'; x: number; y: number; done: number; takes: number; sent: boolean }
interface Band { name: string; pull: 1 | 2 | 3 | 4 | 5; cost: number; twist: Twist | null }
interface Trouble { id: string; when: 'act' | 'gap' | 'any'; text: string; ways: [Way, Way] }

interface Field { which: 0 | 1 | 2; day: 0 | 1 | 2; t: number; money: number; wet: number; mud: Float32Array; boards: Uint8Array; solid: Uint8Array; people: Person[]; kit: Kit[]; crews: Crew[]; jobs: Job[] }

// what gets saved
interface Save { version: 1; field: 0 | 1 | 2; seed: number; actions: { day: number; t: number; do: Action }[]; best: Record<number, number>; bandsSeen: string[]; bought: boolean }
```

### The heart of it

`step(field, 1 / 30)` moves everything on by a thirtieth of a second. In order:

1. **Weather.** The ground gets wetter in the rain and dries about three times more slowly.
2. **Service.** Everybody at the front of a line gets a bit closer to being served.
3. **Each person.** Needs go up. Every second or two they pick somewhere to go. They take a step, and leave some mud behind.
4. **Mood.** Work out how good a time they’re having right now, then let their mood drift towards it over about 11 seconds.
5. **Room.** Nobody stands inside anybody else.
6. **Crews.** Walk to the job, do it, wait there for the next one.

**Finding the way.** Don’t give each person their own route. Every 2.5 seconds, work out one map for each bar, loo, chip van, the stage and the gate: how far every square is from it, with mud counted as extra distance. Then each person just steps to the lowest neighbour. It’s about 15 small maps, however big the crowd is.

**The mood sum.** Start at 56. Add up to 115 for a band you can see, then cap it at 105. Take off 26 if they’re thirsty, 42 if they need the loo, 20 if they’re hungry, 14 if they’ve been in a line for more than 10 seconds, 8 if they’re stood at a stage with nobody on it, 5 for rain, and up to 32 for the mud they’re standing in. The cap has to come before the taking off.

**How fast it runs.** With 210 little people a step takes 0.11 milliseconds in Node on a server, and with 400 it takes 0.19. A phone will be slower, but there are 33 milliseconds to do it in. I haven’t tried it on one.

### Drawing

- One canvas, 390 by 520 points, at the phone’s own sharpness.
- The mud is its own small picture, 195 by 260. Redraw it four times a second, blending between squares and then snapping to four flat browns. That’s what gives it a proper edge instead of a grid.
- Sort people, crews, bars and loos by how far down the field they are, and draw them in that order.
- All the pictures are lists of shapes in the playable. Lift them from there as they are.

### Saving

The same seed and the same taps always give the same weekend, so save the seed and the taps, not the crowd. A day replays in under a second. If the phone rings, you come back to exactly where you were, paused.

## Access, sound, privacy and the store page

### Access

- **Stop for every sign.** The clock waits until you’ve dealt with each one. This turns it into a game with no hurry in it at all.
- **One button for crews.** “Send a crew” does the oldest job, so you never have to hit a small target on a moving field.
- **Not just colour.** Shut loos have a cross on them. People who’ve had enough turn brown, and with the setting on they also get a small cloud.
- **Bigger squares.** Zooms in for setting up, because a square is only 26 points wide.
- **Less rain.** Hides most of the falling lines. It follows the phone’s own “reduce motion” setting to start with.
- **Keyboard and screen reader.** Arrow keys move round the field and Enter does the thing. Say what’s on the square and how long the line is. Read out the one-line note whenever it changes, but no more than once every five seconds.

### Sound

- One loop for each pull from 1 to 5, and it gets better as the bands do. Pull 1 is somebody’s dad with a keyboard.
- Crowd noise that follows the mood meter, rain, and a squelch that gets louder as the mud does.
- A buzz when a yellow sign goes up. Everything has its own switch.
- Get the music written, or buy it with a licence that covers games. Don’t use anything that sounds like a real band.

### Privacy

There’s no account and nothing leaves the phone, except the shop’s own purchase check. If you want to count how many people get past Friday, use the shops’ own numbers first.

### Age rating

There’s a bar, so answer the shops’ alcohol questions honestly. I haven’t checked what rating that gives you. If you want the lowest one, change three things: the bar sells tea and squash, the barrel is a tea urn, and Half a Shandy needs a new name.

### Store page

> **Mudfest.** Book the bands. Put the loos somewhere sensible. Watch it rain.
>
> Run a music festival for one long wet weekend. Every person on the field gets thirsty, gets hungry and needs a wee, and every one of them makes mud. Friday’s free.

The first picture should be Saturday night with no boards. It’s the whole joke in one go.

## Tests

### How one works

A test sets up a tiny bit of the game where you already know the answer, runs it, and checks that the game agrees. This one is about a bar.

- A bar serves 3 people at once and takes 4.5 seconds over each of them.
- So 12 people is four rounds: 4 × 4.5 = 18 seconds, plus a couple of seconds shuffling forward.
- Each drink makes £16, so that’s 12 × £16 = £192.

```ts
import { expect, test } from 'vitest'
import { lineUp, newField, putKit, step } from '../engine'

test('a bar gets through twelve people in about twenty seconds', () => {
  const field = newField({ seed: 1 })
  const bar = putKit(field, 'bar', 7, 11)
  lineUp(field, bar, 12)              // twelve thirsty people, already waiting
  const before = field.money

  while (bar.uses < 12 && field.t < 60) step(field, 1 / 30)

  expect(field.t).toBeGreaterThan(18) // four rounds can't be quicker than this
  expect(field.t).toBeLessThan(23)    // and they shouldn't be dawdling
  expect(field.money - before).toBe(192)
})
```

Mine took 20.2 seconds and made £192. If somebody later changes how lines move and this goes up to 40, the test says so before a player does.

### Tests to write

| Test | What should happen |
| --- | --- |
| Mood sum | Thirsty and standing in half mud, with no band: 56 − 26 − 16 = 14 |
| A big band can’t hide a full bladder | Pull 5 and needing the loo: capped at 105, then − 42 = 63 |
| Loos fill up | They shut after 22 goes, everybody waiting leaves, and a yellow sign goes up |
| A crew sorts it | The nearest free crew goes, takes 7 seconds once it’s there, and the loos open again |
| No crew free | The sign stays up and nothing is lost |
| Boards | The ground under a board never gets any muddier |
| Mud | A soaked square is half mud after 42 crossings, and a dry one after 277 |
| Going round | With a muddy short way and a dry long way, people take the dry one |
| Putting things down | You can’t build on the stage, at the gate, on top of something else or in the river |
| Changing your mind | Anything bought today gives its whole price back. After the gates open, it doesn’t |
| Booking | You can’t book three bands you can’t afford |
| Trouble | Never the same one twice in a weekend, no power cut with a generator band, no stuck van with Tractor Factor on second |
| Stars | 64 is three, 63.9 is two, 45 is one, 44.9 is none |

### What the robots check

Run these before every release. They take a few minutes.

- Everybody who comes in goes home. Across 120 days on all three fields, nobody was left behind.
- The same seed and the same taps give exactly the same weekend, down to the last bit of mud.
- Nobody is ever in two lines at once.
- Doing nothing gets no stars. The best robot gets between 6 and 8 on every field. Taking the boards away costs it at least 3.
- A step with 400 little people stays under 4 milliseconds on the oldest phone you support.

### One test through the screen

With Playwright: open the game, book three bands, put a block of loos down by tapping the field, open the gates, run at double speed, answer both cards, and check that Friday’s stars come up. Then close it halfway through Saturday, open it again, and check that you’re back at the same time with the same money.

### Test on people

No robot can tell you whether it’s fun. Give the playable to five people, say nothing, and watch Friday. Note the first time each of them says something out loud, and whether they know why they lost.

## Build order

Each step ends with something you can play or run.

1. **Queues only.** The app, an empty field, the gate, two bars and one block of loos already placed, 110 little people and no mud. Watch it for three minutes. If you don’t want to reach in and move the loos, stop here and rethink.
2. **Setting up.** Put things down, take them back, open the gates, run out of money.
3. **Weather, mud and boards.** With the tests for all three, and the mud drawn properly.
4. **Bands and booking.** Three slots, two choices, the forecast, and the twists.
5. **Crews and yellow signs.** Loos that fill up, straw, and the button that sends the nearest crew.
6. **Trouble and the end of the day.** Ten cards, stars, moans and the graph. Friday’s finished now. Give it to people.
7. **The robots.** All of them, on Bottom Field, then tune Saturday and Sunday until the numbers look like the ones above.
8. **The hill, the meadow, the last five troubles, music and settings.** Then the shop, for one purchase.
9. **Test on phones and send it in.** If you use a personal Google Play account, you need [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465) before you can launch, so start that during step 7.

## Still to decide, and how to start

### Decisions

- **Is it a bar, or tea and squash?** I’d keep the bar, because it’s truer and funnier. Check what rating that gets you before step 4, since it changes a band, a card and a picture.
- **What should boards cost by Sunday?** They’re too good at £45. I’d try £45, £60 and £90 across the three days, and see what the best robot does.
- **Phone first, or Steam first?** Phone first, because Friday free is easy to pass on to somebody. But the festival games people pay for are all on Steam, so don’t leave it a year.
- **The name.** I found no game called Mudfest. There may well be real events called that, so check before you pay for an icon.

### First prompt for Claude Code

Save this page into the repo as `docs/mudfest.md`, then paste this:

```text
Read docs/mudfest.md. We're building Mudfest in this monorepo as apps/mudfest.

Do step 1 of the build order only: queues, no mud.

- Put the engine in apps/mudfest/src/engine as plain TypeScript. No React, no canvas,
  no Date.now, no Math.random. Pass in a seeded random number maker.
- Write newField, putKit, openGates and step(field, dt), with the needs, lines and
  mood sum exactly as the spec has them. Leave mud, weather, bands, crews and trouble
  out, but leave room for them.
- Work out one distance map for each place people go, and share it. Don't find a
  path for each person.
- Draw the field on one canvas at 390 by 520 points. Circles for people and plain
  boxes for the bars and loos are fine for now.
- Write the twelve-people-at-a-bar test first and watch it fail, then make it pass.
  Then write the loos test and the mood sum tests.
- Add a script that runs a whole Friday with no screen and prints the average mood,
  the money taken and how many people went home.

Before you write any code, show me the file list and anything in the spec that's
unclear or contradicts itself. When it's done, run the tests and the script and show
me what they printed.
```

### What hasn’t been checked

- Nobody has played this but robots and me. The robots don’t get bored.
- It hasn’t run on a real phone.
- The playable is Bottom Field only. The hill and the meadow have been run by robots, and drawn from those runs, but you can’t play them yet.
- I haven’t checked the game’s name or the band names for trademarks.
