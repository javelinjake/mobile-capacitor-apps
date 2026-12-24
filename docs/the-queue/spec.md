# The Queue: build spec

Three people are waiting outside a door. Nobody’s asked what for. Five hours later the queue goes round the world, and you’re at the front.

| Part | Decision |
| --- | --- |
| Player | People who like a short, odd incremental game with an ending |
| The whole thing | About five hours straight through, or a few minutes at a time for four or five days |
| You control | What to buy next, and when to say “Won’t be long now” |
| You lose when | You can’t |
| Score | None. There’s an ending instead. |
| Price | Free as far as the coast, about 45 minutes in. £2.99 once for the rest. No ads. |
| Built with | TypeScript, React and SVG |

**In version one:** 30 upgrades, seven scenes, five rumours, one ending.

**Not in version one:** leaderboards, a second ending, events, extra purchases.

## Rules

- People join by themselves. More people means more money, but each new person is worth a little less than the last.
- Tap “Won’t be long now” and a few more people join. One tap a second counts, and it’s worth about a third extra.
- Three upgrades are on sale at a time, cheapest first. Buy any of the three, and the next one takes its place. Some bring people twice as fast. The others make everyone spend half as much again.
- The queue moves to its next place when it’s long enough. The picture changes, and so does what people say.
- **Rumours.** Each of the five places after the door has one. Spread it, and the queue drops back to that place’s starting length, but people arrive faster for good. It’s worth 1.2 times at the start of a place and climbs to 1.5 times by the far end. Spread early and lose nobody, or wait and make it count.
- Move on without spreading a rumour and it’s gone.
- **Away.** The queue grows at a twentieth of its speed while the app’s closed, for up to eight hours. It never moves to a new place without you. It stops on the doorstep and waits.
- At 70 million people the queue meets its own front, and it’s your turn.

## Screens

All 15 are on [the Queue page of the canvas](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-qu).

| Screen | What it’s for | What to build |
| --- | --- | --- |
| [Start](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-01-home) | The joke, in one picture | Shown once. After that the app opens on the queue. |
| [Outside the door](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-02-first) | The first minute | Three upgrades visible, one affordable |
| [Along the bypass](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-03-bypass) | The middle hours | The queue folds back on itself as it grows |
| [A new rumour](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-04-rumour) | The one big choice | Says exactly what you’ll lose |
| [You’re next](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-05-front) | The ending | Counters stop. The noise stops. |
| [Where it goes](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-06-places) | How far there is to go | Later places keep their names, so there’s something to want |
| [You’ve come this far](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-07-buy) | The one purchase | Opens by itself once, at the coast |
| [Settings](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-08-settings) | Comfort |  |
| [Parts and rules](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-09-parts) | Colours, type, every kind of person | Build this first |
| [Logo](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-10-logo) | Icon and wordmark |  |

| The other five | What it’s for | What to build |
| --- | --- | --- |
| [Behind the door](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-11-clerk) | The question | One box, 40 letters, no wrong answer |
| [Your ticket](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-12-ticket) | The answer, and the share picture | The ticket alone is what gets shared |
| [While you were away](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-13-away) | Coming back | Only after ten minutes or more away |
| [Seven scenes](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-14-scenes) | Every place, drawn | The rules for people, rows and the door |

[After the ending](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-qu-15-again) is the fifth. It takes over from Start, with the ticket and a way to play again.

### How the screens join up

- **First visit.** Start, then Outside the door. The line under the button says “Say it, and more people join”. After the first purchase it says “Two people: faster. A cup: more money.” After the third it goes.
- **From Round the corner on,** use the bypass layout: scene, place name, three upgrades, and the button at the bottom. The place name opens Where it goes.
- **A rumour** sits beside the place name as a white button with what it’s worth now, such as “Rumour 1.3×”. It opens the newspaper. “Not yet” closes it and costs nothing. Once it’s spread, the button goes until the next place.
- **Reaching a new place** changes the scene in under two seconds and never stops play.
- **The coast.** Until they’ve paid, the queue stops at 159,999 and You’ve come this far opens. Closing it goes back to the queue. Money still comes in, upgrades and the bypass rumour still work, and “Wave them on” takes the place of the main button. Pressing that opens the purchase again. Nothing else ever does.
- **Coming back** after ten minutes or more shows While you were away, over the scene they left. If they’re on the doorstep of a new place the button says “Wave them on”. If not, the title is “Still here, all of them” and the button says “Carry on”.
- **The ending** can’t be skipped the first time. After that, Start is replaced by After the ending.

### How numbers are written

- People and money at the top are written out in full up to a million: 24,102. After that it’s 3.2m and £1.8bn.
- Prices are short from £10,000: £84k. Plain numbers writes them out in full up to a million as well.
- Always round down, so nobody sees a price they can’t pay yet.
- The type at the top steps down a size if the three don’t fit.

## Content

| Place | Starts at | The rumour |
| --- | --- | --- |
| Outside the door | 3 people | None yet |
| Round the corner | 40 | It’s a bus |
| Out of the high street | 600 | It’s cheese |
| Along the bypass | 9,000 | It’s free |
| To the coast | 160,000 | It’s closing |
| Across the Channel | 3.2 million | It’s a door to somewhere else |
| All the way round | 70 million | None. You can see the front. |

### The 30 upgrades

P brings people twice as fast (2.05 times). M makes everyone spend half as much again (1.55 times).

|  | Upgrade | Its line | Price | Does |
| --- | --- | --- | --- | --- |
| 1 | Urn | Tea, for people standing still | £4 | M |
| 2 | Rope and two posts | Now it looks official | £9 | P |
| 3 | A man in hi-vis | He doesn’t know either | £18 | P |
| 4 | Biscuits | One each. He’s watching. | £40 | M |
| 5 | A sign saying Queue | It has an arrow on it | £85 | P |
| 6 | Second kettle | The first one’s only small | £180 | M |
| 7 | Somebody’s uncle | He’s told everyone | £400 | P |
| 8 | Bacon rolls | You can smell them from two streets away | £850 | M |
| 9 | Numbered tickets | They don’t mean anything | £1,800 | P |
| 10 | Folding chairs | For hire. Standing’s still free. | £3,900 | M |
| 11 | A portable loo | People can stay now | £8,400 | P |
| 12 | Loyalty card | Tenth cup free. Nobody’s reached ten. | £18,000 | M |
| 13 | Local radio | Traffic, weather, the queue | £39,000 | P |
| 14 | Souvenir tea towel | “I queued.” | £84,000 | M |
| 15 | Second man in hi-vis | He reports to the first one | £180,000 | P |
| 16 | Rumour of cake | Nobody’s seen it | £390,000 | P |
| 17 | Actual cake | Gone by the time you hear about it | £830,000 | M |
| 18 | A fast lane | It’s the same speed. It costs more. | £1.8m | M |
| 19 | Park and ride | Park here, ride to the back | £3.9m | P |
| 20 | Deckchairs | Facing the queue, not the sea | £8.3m | M |
| 21 | A queue for the queue | You can join it here | £18m | P |
| 22 | Fish and chips | Eaten standing up, as intended | £38m | M |
| 23 | A helicopter for the marshal | He waves from it | £82m | P |
| 24 | Duty-free tea | The same tea. It’s been on a boat. | £180m | M |
| 25 | A ferry lane | Foot passengers at the back | £380m | P |
| 26 | Passport stamp | It says WAITED, and the date | £820m | M |
| 27 | Bilingual tutting | Now everyone can join in | £1.8bn | P |
| 28 | Travel pillow | Shaped like somebody’s shoulder | £3.8bn | M |
| 29 | A satellite | You can see it from space. Space is queueing. | £8.1bn | P |
| 30 | One last cup of tea | On the house. It isn’t. | £17bn | M |

### The Evening Wait

| Rumour | Headline | Story |
| --- | --- | --- |
| Bus | IT’S A BUS | “It’ll be along in a minute,” said a woman with a timetable. It was last year’s timetable. |
| Cheese | IT’S CHEESE, SAYS MAN | “You can smell it from the bypass,” said a man who has been here since Tuesday. The door remains shut. |
| Free | WHATEVER IT IS, IT’S FREE | Nobody has been charged so far, which experts called “a good sign”. The tea is still £2. |
| Closing | LAST CHANCE, PROBABLY | The door will close soon, according to someone further back. It has not yet opened. |
| Somewhere else | DOOR “LEADS SOMEWHERE” | A scientist has confirmed there is another side to it. She has joined at Calais. |

### What people say

One line at a time, every 20 to 40 seconds, from someone on screen. Never the same line twice until a place runs out.

**Outside the door**

- I thought you knew what it was.
- I’m only here because you were.
- Is this the end or the start?
- It must be good. Look at us.
- I’ve left the oven on.
- You go first. No, you.
- I said I’d be ten minutes.
- Does that door open outwards?
- I’ll just see who comes out.

**Round the corner**

- Can you see the door? I can see a hat.
- My sister’s further up. She won’t wave.
- He pushed in. I’ve written it down.
- I came out for milk.
- It moved! No. He bent down.
- I’m saving this for a friend. I’m saving that one too.
- I don’t want it. I want to know.
- This is the good side of the road.
- We’ve moved three steps since lunch.

**Out of the high street**

- I work in that shop. I can see my boss.
- We met in this queue.
- My dentist’s behind me. I’m not turning round.
- I can tell it’s cheese by the shoes.
- I’ve never been this far from the front of anything.
- If it isn’t cheese I’m going home.
- Excuse me, is this the queue for the cash machine?
- I was behind a tall man. I miss him.
- I’ve got a ticket. It says 4.

**Along the bypass**

- That lorry’s been behind us since nine.
- It was my birthday at the roundabout.
- Someone’s put up a shelf.
- The baby’s walking now.
- My post comes here.
- There’s a queue in the lay-by. It isn’t ours.
- I said I’d wait in the car. The car’s queueing.
- My neighbour’s got a better bit.
- We’ve got a residents’ meeting on Thursday.

**To the coast**

- I can see the sea. It’s waiting too.
- The tide came in. Nobody moved.
- A gull’s pushed in.
- We’re on our second postcode.
- I told my boss I’m on a call.
- You lose your place if you paddle.
- He proposed. She’ll tell him when we get there.
- It’s closing! What is?
- I’ve forgotten what inside is like.

**Across the Channel**

- Is this still the same queue?
- Pardon. Sorry. Pardon.
- I’ve been tutted at in Flemish.
- We’re an hour ahead of the front now.
- My passport photo was taken here.
- I’ve learned French. He’s learned patience.
- Same tea, funny cups.
- There’s a gap near Lyon. Nobody’s admitting it.
- I only popped out.

**All the way round**

- I can see the back of someone I know.
- Is that my sister’s hat?
- Don’t look now, but we’re in front of ourselves.
- It’s very quiet up here.
- Hang on. That’s the door.

### The ending, step by step

1. The counters stop. Then the sound stops. Nothing happens for three seconds.
2. “You’re next”, with the open door and only you in front of it. The button says Go in.
3. The screen goes dark for a second and a half, then the clerk: “Sorry about the wait. What was it you wanted?”
4. The player types up to 40 letters, or nothing. The button says “That, please”.
5. She doesn’t comment on it. She stamps a ticket, with one loud thump. It’s the only big sound in the game.
6. The ticket: number 70,000,001, what they wanted, how long they waited, and every rumour they spread. If they typed nothing, it says “Nothing, thanks”. The stamp says JOIN THE BACK.
7. “It’s just down there, on the left. You can’t miss it.”
8. “Join the back” runs the credits, a slow walk down the whole queue. The uncle, both men in hi-vis, the gull, the tall man, whoever made the game, and last of all the player.
9. It ends on the first screen, with four people outside the door instead of three. The app opens there from now on, with “Start again” and “My ticket”.

What they typed stays on their phone. It only leaves if they share the ticket.

## Numbers

These come from a simulator that plays the whole game, rumours and time away included. It’s in the build pack as simulate.js, and the game’s own rules have to match it.

| Player | Time played | Finishes on | Longest wait to buy something |
| --- | --- | --- | --- |
| Straight through, spreads rumours halfway | **4 hours 57** | Day 1 | 43 minutes |
| Straight through, waits for the full 1.5 | 4 hours 37 | Day 1 | 48 minutes |
| Straight through, spreads at once | 5 hours 50 | Day 1 | 46 minutes |
| Straight through, never taps | 5 hours 52 | Day 1 | 52 minutes |
| Straight through, never spreads one | 9 hours 53 | Day 1 | 96 minutes |
| Ten minutes, four times a day | 2 hours 10 | Day 4 | 17 minutes |
| Five minutes, six times a day | 2 hours | Day 5 | 15 minutes |
| Half an hour each evening | 3 hours 25 | Day 7 | 27 minutes |
| Straight through, buys people first | 5 hours 48 | Day 1 | 94 minutes |
| Straight through, buys in any old order | 5 hours 46 | Day 1 | 62 minutes |
| Straight through, always saves for the dearest | 9 hours | Day 1 | 80 minutes |

So rumours are a real choice, and waiting pays. Buying badly costs time but never gets anyone stuck. The first player reaches the six places at these times:

| Corner | High street | Bypass | Coast | Channel | Round |
| --- | --- | --- | --- | --- | --- |
| 1 min | 6 min | 18 min | 43 min | 1 hr 55 | 4 hr 57 |

### Two things this replaced

- The first version tripled arrivals for every rumour and offered it on arrival, when spreading it cost nothing. With rumours in, that game was over in under an hour.
- It also grew at full speed overnight. Someone popping in four times a day finished before their second evening, and could have reached the ending inside the free hour. That’s why the free part now ends at a place and not on a clock.

## How to build it

```ts
type Queue = {
  people: number; money: number
  arrivals: number   // people a second, 0.12 to begin with
  takings: number    // 0.05 to begin with
  bought: UpgradeId[]
  place: number      // 0 to 6
  rumours: RumourId[]; played: number; seen: number; wanted?: string
}

// speed is 1 on screen and 0.05 away
function grow(q: Queue, seconds: number, speed = 1): Queue {
  const people = q.people + q.arrivals * speed * seconds
  const middle = (q.people + people) / 2
  return { ...q, people, money: q.money + middle ** 0.62 * q.takings * speed * seconds }
}

// how much a rumour is worth now: 1.2 on arrival, 1.5 from four fifths of the way
function worth(q: Queue): number {
  const here = PLACES[q.place].people, next = PLACES[q.place + 1].people
  const way = Math.log(q.people / here) / Math.log(next / here)
  return 1.2 + 0.3 * Math.min(1, way / 0.8)
}
```

A tap adds a third of a second’s arrivals, or 0.34 of a person if that’s more, so early on every third tap brings someone.

- On screen, run grow() ten times a second by the clock, not once a frame. The picture fills in the movement between.
- The Privacy row in settings opens one page with a switch for the counts below, off to begin with. While it’s off the row says “Privacy: nothing leaves your phone”. Once it’s on, it says “Privacy: anonymous counts are on”.
- Coming back runs grow() once a minute of time away, 480 at most, at the slow speed. It stops one person short of the next place.
- Never draw more than about 200 people. Past that, each figure stands for more of them, and the queue folds into rows.
- People stop at 70 million and prices at £17 billion, so ordinary numbers are fine. No big-number library.
- Save every ten seconds and whenever the app goes into the background.

## Access and sound

- Bigger people draws fewer, larger figures.
- Plain numbers writes £84,000 and never £84k. It’s off to begin with.
- Buttons on the left moves the prices to that side.
- Screen readers hear a summary on request, not every person: “9,214 waiting. You can afford the souvenir tea towel.”
- Sound is shuffling, tutting and an urn. It gets quieter as the queue gets longer, and stops completely at the door.

The reminder is off to begin with. It comes twice a day at most and never between nine at night and eight in the morning. It says what they can afford and nothing else: “You can afford a ferry lane. No rush.”

## Privacy and store page

| Count | With | Answers |
| --- | --- | --- |
| place\_reached | place, minutes played | Does the real pace match the table? |
| rumour\_spread | which, or not yet | Do people take the reset? |
| paywall\_seen | minutes played |  |
| unlock\_bought | minutes played | Is the free part long enough? |
| ending\_reached | days since starting | How many people finish? |

| Field | Text |
| --- | --- |
| Name | The Queue |
| Subtitle | An incremental game about waiting |
| First line | Three people are outside a door. Join the back. |
| Pictures | The start, the bypass, a rumour, where it goes. Never the ending. |
| Search words | incremental, idle, funny, british, story, ending |

The name is hard to search for, so “incremental” in the subtitle matters. The nearest game found is [12 Items or Fewer](https://games-for-people.itch.io/12-items-or-fewer), about managing queues in a shop. Nothing turned up about growing one.

## Tests

```ts
describe('leaving the app overnight', () => {
  it('stops on the doorstep of the next place', () => {
    // 1. Set up: a queue just short of the coast
    const evening = queueAt({ place: 3, people: 150_000, arrivals: 189 })
    // 2. Do one thing: go away for eight hours
    const morning = comeBack(evening, 8 * 60 * 60)
    // 3. Check: they waited for you
    expect(morning.people).toBe(159_999)
    expect(morning.place).toBe(3)
  })
})
```

| Check | Why it matters |
| --- | --- |
| All 11 players in the table finish within 5% of their times | The whole pace rests on it |
| Nothing more grows after eight hours away | Otherwise people sleep through the game |
| Setting the phone’s clock forward a week gives eight hours, once | They’ll try |
| Setting it back never takes anything away | Clocks change, and phones travel |
| A rumour never drops you to an earlier place | It’d feel like a punishment |
| A rumour can’t be spread twice, or after moving on |  |
| Everything up to the coast works without buying | It’s the promise on the screen |
| Someone who’s bought it never sees that screen again, offline too |  |
| Restarting keeps the ticket and the purchase |  |
| Closing the app during the ending brings you back to the same moment | It only happens once |

## Build order

| Stage | Build | Finished when |
| --- | --- | --- |
| 1. Rules | grow, tap, buy, worth, spread, comeBack, and the simulator | All 11 players match the table |
| 2. First ten minutes | People, door, the queue screen, the first eight upgrades, saving | Someone reaches the high street with no help |
| 3. Seven scenes | Every place, folding rows, people shuffling up, what they say | The coast runs smoothly on a four-year-old phone |
| 4. The whole pace | All 30 upgrades, rumours, the newspaper, time away, Where it goes | You can play from start to finish with time sped up |
| 5. The ending | Door, clerk, ticket, credits, starting again | Three people see it and want to talk about it |
| 6. Comfort | Settings, sound, vibration, screen readers, one optional reminder | It passes the access list with sound off and movement off |
| 7. The shop | Purchase, restore, counts, store pictures | A test purchase and a restore work on both phones |

Then the closed test and launch, as in the shared guide.

## Still to decide, and how to start

- The clerk’s ending is written as if it’s settled. Read it to two people before stage 5.
- The name hasn’t had a trademark check, and it’s a hard one to search for.
- Sounds need recording or buying: shuffling, tutting, an urn, a stamp.

The full prompt is PROMPT.md in the build pack. This is the short version, for planning stage 1 only:

```
Read docs/the-queue/spec.md and shared.md beside it. Plan stage 1 only: the
rules, with no screens. Match docs/the-queue/simulate.js within 5% for all 11
players. Show me the plan first.
```
