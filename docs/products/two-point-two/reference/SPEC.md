# Two Point Two: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-25-version-one.md) lists each difference. The designs it points to are on the owner's
> design canvas.

Run a whole pit stop with three fingers, in about two seconds. Let go too early and the wheel leaves without the car.

| Part | Decision |
| --- | --- |
| Player | Racing fans, and anyone who can’t leave a time alone |
| One go | Two to four seconds, plus a breath |
| You control | A jack, a wheel gun and a tyre |
| You lose when | You drop the jack before the nut’s tight |
| Score | Time to the thousandth |
| Price | Free with ads between practice goes. £1.99 once removes them and adds four silly cars. |
| Built with | TypeScript, React and SVG |

In version one: one car, a daily stop with one go, unlimited practice, your times, friends’ times by link.

Not in version one: wing changes, whole races, teams, a world table.

## Rules

- The car stops at a slightly different moment each go, between 1.5 and 3 seconds after “Box, box”. The clock starts when it does.
- Jack up: press and hold the left pad. It takes a moment to lift. Keep holding.
- Nut off: hold the right pad until it clicks loose. The time changes a little each go.
- Swap: let go of the gun. Swipe the old tyre off, swipe the new one on.
- Nut on: hold the gun until the nut turns green.
- Jack down: let go of the left pad. The clock stops when the car lands.
- Lifting the jack early never saves time. Dropping it early loses the wheel.
- Holding the gun past green costs you only the extra time.
- In the daily there’s one go. A lost wheel is your result.

| Mistake | What happens |
| --- | --- |
| Jack dropped before the nut’s green | The wheel overtakes the car. No time. |
| Gun let go too soon | The nut’s still pink. Hold again. |
| Tyre swiped before the nut’s loose | It doesn’t move. You lose about 0.2. |
| Pressed before the car stops | Half a second penalty |

## Screens

All ten are on the Two Point Two page of the canvas.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| Home | Today’s table, and your one go |  |
| Three fingers, five jobs | The order | The first practice waits for each step |
| Mid-stop | The game | Nothing you need to see is under a thumb |
| Too early | The famous failure | Says how early, and what the time would have been |
| Your time | The result, in five parts | Purple means your best ever at that part |
| Your times | Getting better | Your five best parts added up |
| Clear the pit lane | The one purchase |  |
| Settings | Comfort |  |
| Parts and rules | Colours, type, wheels, pads | Build this first |
| Logo | Icon and wordmark |  |

## Content

Very little, which makes this the quickest of the 15 to finish.

- One racing car, number 22, that belongs to nobody.
- Four cars in the pack: a van, a tractor, a tuk-tuk and a hearse. Same timings, different wheels.
- 20 lines for the lost wheel: “The wheel had other plans.”
- Eight lines for a good time.

No real series, teams, tyre makers, circuits or colours, and no “F1” in the store listing. All of it needs a licence.

## Numbers

Not simulated. The machine’s part of the time is fixed, so here’s what’s left for the player.

| Part | The machine takes | A good player adds | The stop in the designs |
| --- | --- | --- | --- |
| Jack up | 0.12 | 0.10 | 0.214 |
| Nut off | 0.30 to 0.38 | 0.10 | 0.431 |
| Swap | 0.30 | 0.40 | 0.702 |
| Nut on | 0.45 to 0.55 | 0.10 | 0.618 |
| Jack down | 0.10 | 0.12 | 0.222 |
| Total | 1.27 to 1.45 | 0.82 | 2.187 |

So about 1.3 seconds can’t be beaten, a very good stop is near 2.1, and a first try will be over 4. Under 2.2 should take a few hundred goes. If testers get there in twenty, make the machine’s part longer.

The two nut times change a little each go, or people would play with their eyes shut. In the daily they’re the same for everyone.

## How to build it

```ts
type Job = 'jackUp' | 'nutOff' | 'swap' | 'nutOn' | 'jackDown'
type Stop = { job: Job; startedAt: number; jack: boolean; gunSince: number | null; tight: number; splits: Partial<Record<Job, number>>; lost: boolean }
type Touch = { pad: 'jack' | 'gun' | 'tyre'; kind: 'down' | 'up' | 'swipe'; at: number }

// touches in order, a finished stop out. No clock inside.
function play(stop: Stop, touch: Touch): Stop
```

- Time comes from the touch itself, not from the screen. Every touch event carries the moment it happened. Reading the clock when the screen redraws is wrong by up to 16 thousandths, and this game is about thousandths.
- Phones report touches at different rates, so two phones can differ by a few thousandths. Say so in settings. It’s one more reason there’s no world table.
- Follow each finger by its own number, because the jack finger stays down for the whole stop.
- Turn off the phone’s edge swipes and double-tap zoom on this screen.
- Pads are 168 by 196 px. Test on the smallest phone you support, with big hands.

## Access and sound

- One finger at a time: tap to hold and tap to let go. It has its own table, and it isn’t labelled easy.
- Left-handed swaps the pads.
- Big targets grows the pads and shrinks the car.
- The nut’s state is a click, a buzz and a word as well as a colour.
- Sound is the point: a gun that changes note as the nut bites, the clank of the jack, then an engine. Learn it by ear and you’ll be faster.

## Privacy and store page

| Count | With | Answers |
| --- | --- | --- |
| stop_finished | practice or daily, time, five parts | Is 2.2 the right wall? |
| wheel_lost | how early | Do people learn? |
| practice_run | goes in a row | Is one more go working? |
| daily_shared | time or lost wheel |  |
| ads_removed | goes so far |  |

| Field | Text |
| --- | --- |
| Name | Two Point Two |
| Subtitle | A pit stop with your fingers |
| First line | Jack, gun, tyre, gun, jack. You’ve got two seconds. |
| Pictures | Mid-stop, too early, your time, three fingers |
| Search words | pit stop, racing, reaction, speed, daily, fingers |

The edge it needs: several fingers at once. Super Pit Stop is a button basher, and Pit Stop Idle is about growing a team.

## Tests

```ts
describe('letting go of the jack', () => {
  it('loses the wheel if the nut isn’t tight yet', () => {
    const stop = playAll([
      hold('jack', 0), hold('gun', 0.2), letGo('gun', 0.6), swipeBoth(0.7, 1.3),
      hold('gun', 1.3), letGo('jack', 1.7),   // the nut needs until 1.75 at best
    ])
    expect(stop.lost).toBe(true)
  })
})
```

| Check | Why it matters |
| --- | --- |
| The five parts add up to the total, to the thousandth | People will add them up |
| A slow screen gives the same time as a fast one | Time comes from the touch |
| A finger sliding off a pad counts as letting go | Otherwise it feels broken |
| Two pads pressed in the same moment both count |  |
| Closing the app mid-daily counts as the go |  |
| Nobody can beat 1.27 | If they do, there’s a hole |

## Build order

| Step | Build | Finished when |
| --- | --- | --- |
| 1. Just the finger work | Two pads, one tyre, a clock, a real phone | Times drop a lot in ten minutes, and people keep going |
| 2. The feel | Clicks, buzz, sound, the lost wheel | Someone can do it with their eyes shut, nearly |
| 3. Your times | Parts, bests, the chart, saving |  |
| 4. The daily | One go, share, group table | A week with six friends |
| 5. Four more cars | The pack |  |

Then the three shared steps: shop, closed test, launch.

## Still to decide, and how to start

- One go a day is harsh when a go lasts two seconds. Best of three is the other choice.
- Does it need the phone flat on a table? Three fingers and no hand to hold it with may decide that for you, so watch for it in step 1.

Start in planning mode, with this file at docs/two-point-two.md.

```text
Read docs/shared.md and docs/two-point-two.md. Plan step 1 only: two pads,
one wheel, a clock, on a web page I can open on my phone.
Take the time from each touch event’s own timestamp. Put play() in src/rules
and write the jack test first. In the plan, tell me how you’ll follow three
fingers at once and stop the browser zooming or going back.
```
