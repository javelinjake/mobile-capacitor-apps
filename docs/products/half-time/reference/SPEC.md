# Half-Time: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The designs it points to are on the owner's
> design canvas.

## The game on one page

You run a small country’s electricity for two minutes at a time. Hold the grid at 50 Hz while the nation watches telly, then survive the moment everybody puts the kettle on.

| Part | Decision |
| --- | --- |
| Player | People who like Mini Metro: calm to look at, tense to play |
| One day | 120 seconds of play, with one clear moment of panic |
| You steer | Gas (slow), hydro (fast, limited), imports (dear, 6 seconds late) |
| You can’t steer | Wind and nuclear |
| A bad day | Frequency falls below 48.8 Hz and towns start going dark. You always reach the end of the day. |
| Score | Three lights: nobody in the dark, steady, under budget |
| Price | Three days and today’s grid free, then £4.99 once. No ads. |
| Platforms | iPhone, iPad and Android at launch. Steam after. |
| Built with | TypeScript, React and SVG in the existing Capacitor monorepo |

**In version one:** 12 days, five power sources, a daily challenge, a share picture, a colour-blind-safe palette, English only.

**Not in version one:** building or moving power lines, a free-play mode, other countries, leaderboards, accounts.

## Rules

Power made must equal power used, every second. Frequency is the one number that tells you whether it does.

- Too little power and frequency drops. Too much and it rises. The needle takes 2.5 seconds to catch up, so you feel the lag.
- Demand follows a forecast you can see. Surges are marked on it with the time and the number of kettles.
- Gas moves slowly towards where you set it: 0.1 GW a second. Start it before you need it.
- Hydro is immediate while you hold the button, up to 1.2 GW. The reservoir holds 20 seconds at full flow and refills slowly when you let go.
- Imports come in 0.5 GW steps up to 3 GW. Each change takes 6 seconds to arrive and costs about three times as much as gas.
- Wind follows its own forecast, with gusts. Nuclear is steady and can’t be turned.
- Below 48.8 Hz, one town goes dark every 1.5 seconds until frequency recovers. Each one takes 0.6 GW off demand and comes back after 15 seconds.
- Above 50.5 Hz, a wind farm switches itself off for 10 seconds and you lose 1 GW.
- The day always ends. You’re never thrown out halfway.

| Frequency | What you see | What it means |
| --- | --- | --- |
| 49.8 to 50.2 Hz | Needle in the green band | Steady. This time counts towards your score. |
| 49.5 to 49.8, or 50.2 to 50.5 | Amber band | Drifting |
| 48.8 to 49.5 | Red band, low hum rises in pitch | Act now |
| Below 48.8 | Screen edge pulses, a town goes dark | Blackouts have started |
| Above 50.5 | A wind farm stops turning | You’ve made too much |

### The three lights

| Light | How to earn it on Cup final |
| --- | --- |
| Nobody in the dark | No town switched off all day |
| Steady | In the green band for 70% of the day |
| Under budget | £1.05m or less |

Each day sets its own targets for the last two. Carbon is shown and compared with your best, but doesn’t earn a light.

### What’s real and what isn’t

The surge sizes and the 48.8 Hz cut-off come from the real British grid. Britain’s record TV surge is [2,800 MW in July 1990](https://en.wikipedia.org/wiki/TV_pickup), and that’s the size of the half-time surge in Cup final. In August 2019 the real grid [began cutting people off at 48.8 Hz](https://www.ofgem.gov.uk/sites/default/files/docs/eso_technical_report_-_final.pdf). The timings are squeezed: real gas plants need about half an hour, and here they need seconds.

## Screens

Ten phone screens, one iPad layout, a parts sheet and a playable cup final are on [the design canvas](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#page-halftime). Every link below opens that screen.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| [Playable cup final](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-00-play) | Feel the surge, two minutes start to finish | Runs the same rules and numbers as this spec. Use it as the reference. |
| [Home](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-01-home) | Today’s grid first, then the 12 days | Locked days show their picture and name, so people know what they’d get |
| [Briefing](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-02-briefing) | The forecast, before the clock starts | Always the same three facts: what, when, and what the wind’s doing |
| [A calm minute](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-03-calm) | The normal state of play | The dial is the biggest thing on screen. Everything else is quieter. |
| [The surge](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-04-surge) | The panic | Kettles appear on towns, lines flow faster, towns fill |
| [A blackout](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-05-blackout) | Failure you can recover from | Red frame, dark towns, and the day carries on |
| [Day report](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-06-report) | What happened and why | One sentence naming the decision that mattered most |
| [Daily result](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-07-daily) | The share picture and the week | The top card is the picture. The frequency line is different for everyone. |
| [Your power](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-08-power) | A one-page reference | Opens from the pause menu |
| [Unlock](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-09-unlock) | The one purchase | Price text comes from the store, never typed in |
| [Settings](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-10-settings) | Comfort and access | The colour-safe palette changes the dial, towns and charts together |
| [iPad](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-11-ipad) | Map left, controls right | The same parts in a wider layout. This becomes the Steam layout too. |
| [Parts and rules](https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko#artboard-ht-12-parts) | Colours, type, town states, controls | Build this first as a page of components |

## Content

Twelve days, and each one breaks a habit the last one taught you.

| Day | What happens | What it teaches |
| --- | --- | --- |
| 1. An ordinary Tuesday | A gentle teatime rise. Gas only. | Gas is slow, so lead it |
| 2. Soap night | Two small surges in the ad breaks. Hydro unlocks. | Hydro is for spikes |
| 3. Cup final | 1.4 million kettles, then 1.1 million more. Imports unlock. | Start before the whistle |
| 4. Windy Sunday | Far too much wind, hardly any demand | Too much power is a problem too |
| 5. Heatwave | Fans and freezers climb all day as the wind dies | A long climb, not a spike |
| 6. Christmas dinner | Every oven at once, then nobody moves for hours | A cliff as well as a climb |
| 7. The big freeze | High demand all day and hydro can’t refill | Living without hydro |
| 8. Something’s tripped | A nuclear station drops out with no warning | Keeping something in reserve |
| 9. Royal wedding | Four surges you can see coming, close together | Pacing the reservoir |
| 10. The storm | Wind climbs, then switches off to protect itself | Never trust one source |
| 11. Clocks go back | An hour happens twice, and so does its surge | Reading the forecast properly |
| 12. New Year’s Eve | Silence at 11:59. Everything at midnight. | All of it |

The first three are free. They end on the best one on purpose.

### The six towns

Brewham, Saucerton, Potterby, Milkwell, Urnley and Steeping. All invented, all tea.

### Today’s grid

Everyone gets the same day, made from the date: a shape for demand, one or two surges, a wind pattern and one twist. One go, no retry. Before a day is allowed out, two simulated players try it. The one who does nothing must lose at least one town. The one who plans ahead must be able to keep them all.

### The report’s one sentence

Pick the moment frequency was furthest from 50 and say what caused it. Start with 40 sentences, grouped by cause:

- Gas early enough: “The gas you started four seconds early saved the evening.”
- Gas too late: “The gas arrived just as everyone sat back down.”
- Reservoir empty: “You ran the reservoir dry on the first whistle.”
- Too much power: “You were so ready for half-time that you broke a wind farm.”

## The simulation

The forecast is the real game. Someone who only reacts loses a town in six runs out of ten. Someone who starts the gas four seconds before the whistle keeps every light on.

_(A diagram in the original: simulation run 24 December 2026 · the same wind for all three players.)_

Each way of playing was then run 1,000 times with different gusts. The simulated player sees the dial slightly late and moves one control about every 1.6 seconds, like a person would.

| Way of playing | Runs with no blackout | Blackouts a run | Time steady | Cost |
| --- | --- | --- | --- | --- |
| Never touches it | 0% | 7.6 | 19% | £0.87m |
| Only reacts | 40% | 1.1 | 58% | £1.02m |
| Starts gas 4 seconds early | 100% | 0 | 75% | £1.02m |
| 8 seconds early | 100% | 0 | 70% | £1.05m |
| 12 seconds early | 100% | 0 | 66% | £1.07m |
| 24 seconds early | 100% | 0 | 44% | £1.17m |

That’s the shape to aim for on every day. Doing nothing fails, reacting is a coin toss, and being ready too early costs you two of the three lights. The targets of 70% steady and £1.05m come straight from this table.

### The numbers

| Setting | Value |
| --- | --- |
| Steps a second | 10 |
| A shortfall of 1 GW settles at | 0.7 Hz below 50 |
| Time for the needle to catch up | 2.5 seconds |
| Gas | 1 to 12 GW, moves 0.1 GW a second |
| Hydro | Up to 1.2 GW, 20 seconds at full flow |
| Reservoir refill | A tenth of full flow, only when hydro’s off |
| Imports | 0 to 3 GW in steps of 0.5, 6 seconds late |
| Nuclear | 4 GW, fixed |
| Wind in Cup final | 7.4 GW, easing to 6.6, with gusts of about 0.35 |
| Demand in Cup final | 18 GW at the start |
| Half-time surge | 2.8 GW over 5 seconds, then fades |
| Full-time surge | 2.2 GW over 5 seconds, then fades |
| Cost, per GW each second | Gas £1.1k, imports £3.2k, hydro £0.2k |
| Carbon, per GW each second | Gas 6.5 tonnes. Everything else counts as none. |

Cost and carbon are game numbers, picked for balance. Don’t present them as real prices.

Only Cup final has been simulated. The other 11 days need the same treatment before they’re drawn.

## Money

Three days free, then £4.99 once for everything. No ads, because a full-screen ad after a blackout would ruin the joke.

| Question | Answer |
| --- | --- |
| What’s free | The first three days, as often as you like, and today’s grid every day |
| When it asks | After Cup final’s report, and when someone taps a locked day |
| The purchase | £4.99, one-off: all 12 days and every daily grid you’ve missed |
| On Steam | £4.99 up front, with the first three days as a free demo |
| Restore | On the purchase page and in settings. Apple requires it. |

The price sits above the other two games because this one looks like a proper strategy game and people who like Mini Metro are used to paying for them.

The daily grid stays free on purpose. It keeps the share picture going round, and it gives people who haven’t paid a reason to open the game tomorrow.

## How to build it

The whole country is one plain function. Give it the grid as it stands and what the player’s asking for, and it hands back the grid a tenth of a second later. Screens only draw the result.

_(A diagram in the original: one step of the simulation · 5 parts, 1 loop.)_

The loop at the bottom is why blackouts end by themselves: a dark town needs no power, so the gap closes.

### Where it lives

This goes in the existing Capacitor React monorepo as a new app, with one small shared package that later games can use too. Capacitor’s own docs now list [version 9 as current](https://capacitorjs.com/docs/updating/9-0). It needs Node 24, Xcode 27 and iOS 16 or later, so check which version the monorepo is on before starting.

```text
apps/half-time/
  src/
    grid/         step.ts  demand.ts  wind.ts  score.ts  numbers.ts
    days/         tuesday.ts  soap.ts  cup-final.ts  ...  make-daily.ts
    screens/      Home  Briefing  Play  Report  Daily  Power  Unlock  Settings
    parts/        Dial  Island  Town  Forecast  GasSlider  HydroButton  Imports  Lights
    state/        play-loop.ts  save.ts
    sound/        hum.ts  kettles.ts  crowd.ts
  tools/          simulate.ts  players.ts  check-daily.ts
packages/game-kit/
  save.ts  store.ts  share-image.ts  feel.ts  settings.ts  events.ts
```

### Data

```ts
export type Point = [second: number, gigawatts: number]
export type Surge = { at: number; size: number; rise: number; fade: number; kettles: string }

export type Day = {
  id: string
  name: string
  opensAt: string                     // '7:00 pm'
  seconds: number                     // 120
  demand: Point[]                     // the slow curve under the surges
  surges: Surge[]
  wind: Point[]
  gusts: number
  nuclear: Point[]                    // a drop here is a station tripping
  controls: ('gas' | 'hydro' | 'imports')[]
  targets: { steady: number; cost: number }
}

export type Wants = { gas: number; hydro: boolean; imports: number }

export type Grid = {
  second: number
  hertz: number
  gas: number
  hydro: number
  reservoir: number
  imports: number
  onTheWay: { lands: number; to: number }[]
  dark: { town: number; until: number }[]
  windOffUntil: number
  totals: { cost: number; carbon: number; steady: number; blackouts: number }
}
```

### The heart of it

```ts
export function step(day: Day, grid: Grid, wants: Wants, gusts: Gusts): Grid {
  const second = grid.second + STEP

  const gas = moveTowards(grid.gas, wants.gas, GAS_SPEED * STEP)
  const hydro = nextHydro(grid, wants)
  const imports = nextImports(grid, second)
  const wind = windAt(day, second, gusts) - windSwitchedOff(grid, second)

  const made = nuclearAt(day, second) + wind + gas + hydro + imports
  const used = demandAt(day, second) - grid.dark.length * TOWN_SIZE
  const settlesAt = 50 + (made - used) * HERTZ_PER_GW
  const hertz = grid.hertz + (settlesAt - grid.hertz) * (STEP / CATCH_UP)

  return applyLimits({ ...grid, second, hertz, gas, hydro, imports })
}
```

All the numbers live in `numbers.ts`, named as they are in The simulation. Changing the feel of the game should mean changing one line there.

### Keeping time

The screen may draw 60 or 120 times a second, but the grid must always step 10 times a second. Add up the real time that’s passed and run as many steps as fit. Cap it at five, so coming back from a phone call doesn’t play ten seconds in one frame. Without this, the game runs faster on better phones.

### Drawing

SVG is plenty: six towns, nine lines, one needle. Move the needle and playhead with transforms, and only redraw the made-power line once a second. If an older phone struggles, move that one line to a canvas first.

### Same day, same gusts

Gusts come from a number, not from `Math.random()`. The daily uses the date as that number, so everyone gets the same weather. The 12 days pick a fresh one each try.

### Steam, later

Tauri 2 can wrap the same web build for Windows and Mac. Use the iPad layout and the keyboard controls. Test on a real Steam Deck before promising it, because its built-in browser engine isn’t the same one.

## Access, sound, privacy and the store page

### Access

- Slower days runs at three-quarter speed and still counts. Reaction time shouldn’t decide who gets to play.
- Hydro can be tapped on and off instead of held.
- The colour-safe palette swaps green and red for blue and orange. The band’s name is always written next to the dial.
- A dark town shows a cross, not just a colour.
- Speak the frequency reads out each change of band: “Drifting, 49.7”.
- On a keyboard: left and right for gas, space for hydro, up and down for imports, P to pause.
- Less movement stops the pulsing frame and the flowing lines.
- The game pauses itself if a call comes in or the app is left.

### Sound

The hum is the best control in the game. Play a soft tone that follows the frequency, and exaggerate it tenfold so the ear can hear a drop. Players will react to it before they look at the dial.

Over that: a distant crowd that goes quiet just before half-time, one kettle starting, then hundreds. A blackout cuts the hum dead for half a second. Everything respects the silent switch.

### Privacy

No account, no ads, no tracking across apps. Seven anonymous counts, off until allowed.

| Event | With | Answers |
| --- | --- | --- |
| `day_started` | day, attempt | Do people retry after a blackout? |
| `day_finished` | day, lights, blackouts | Is any day a wall? |
| `day_left` | day, second | Where does it get dull? |
| `first_blackout` | day, second | Is the panic landing where it should? |
| `daily_shared` | lights | Does the picture travel? |
| `unlock_seen` | from where | Is it being asked at the right time? |
| `unlock_bought` | from where | Which day sells it? |

### Store page

| Field | Text |
| --- | --- |
| Name | Half-Time |
| Subtitle | Keep the country’s lights on |
| First line | It’s the cup final. In 38 seconds, 1.4 million people will put the kettle on. |
| Pictures | 1 the surge, 2 the briefing, 3 a blackout, 4 the twelve days, 5 “Nobody noticed” |
| Search words | grid, electricity, power, strategy, minimal, management, energy, kettle |

The name is an ordinary phrase, so football apps will crowd the search. The subtitle has to do the work. Nobody has checked trademarks yet.

The nearest rival is [Mini Grid](https://store.steampowered.com/app/5372790) on Steam. It’s about building the network. This is about riding it, second by second, so say that in the first line everywhere.

## Tests

A test is a small program that sets up one moment, does one thing, and complains if the answer is wrong. This game suits them well, because the grid is a plain function: the same things in always give the same thing out.

### How one works

```ts
import { describe, expect, it } from 'vitest'
import { step } from './step'
import { calmDay, gridWith, noGusts, runFor } from './test-helpers'

describe('too little power', () => {
  it('settles 0.7 Hz lower for each gigawatt missing', () => {
    // 1. Set up: a flat day that needs 18 GW, and only 17 being made
    const day = calmDay({ demand: 18 })
    const grid = gridWith({ making: 17 })

    // 2. Do one thing: let 20 seconds go by without touching anything
    const after = runFor(20, day, grid, noGusts)

    // 3. Check: 50 minus 0.7, give or take a hundredth
    expect(after.hertz).toBeCloseTo(49.3, 2)
  })
})
```

- `describe` names the situation. `it` says what should happen, in plain words.
- `calmDay`, `gridWith` and `runFor` are helpers you write once. They keep each test down to what it’s actually about.
- `toBeCloseTo` is for decimals. Computers store 49.3 as something like 49.29999, so asking for an exact match would fail for no good reason.

Run `pnpm test --watch` (or your package manager’s version) and leave it open while you work. To prove a test is doing its job, change 0.7 to 0.8 in `numbers.ts` and watch it go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| Balanced power holds at exactly 50 | If this drifts, nothing else can be trusted |
| Gas takes 10 seconds to climb 1 GW | The lag is the game |
| Hydro stops when the reservoir’s empty, even if it’s held | Easy to miss |
| The reservoir refills only when hydro’s off | Balance depends on it |
| Imports do nothing for 6 seconds, then arrive | So does this |
| At 48.79 a town goes dark, at 48.81 it doesn’t | The line everyone cares about |
| A second town waits 1.5 seconds | Otherwise all six go at once |
| A dark town comes back after 15 seconds | Recovery |
| Above 50.5 a wind farm stops for 10 seconds | The other way to fail |
| The same day and gusts give the same result twice | The daily has to be fair |
| 60 and 120 frames a second give the same grid after a minute | Fast phones must not play faster |

### Checking the balance

`simulate.ts` plays each day 1,000 times with the players from The simulation and prints the same table. For a day to ship:

- Never touching it loses at least one town in every run.
- Only reacting keeps the lights on in 20% to 60% of runs.
- Planning ahead can win all three lights.
- Starting 24 seconds early loses at least one light.

### Checking the real thing

One Playwright test to begin with: start Cup final at ten times speed, touch nothing, see at least one dark town, reach the report, see the first light unlit.

## Build order

One day, done properly, tells you whether there’s a game. Each step has a finish line, and you don’t start the next one until you’ve crossed it.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. Cup final on a web page | The grid, dial, forecast, three controls, the report | 8 of 10 people who black out press Again without being asked |
| 2. The hum | Frequency tone, kettles, crowd | Someone playing with their eyes shut can tell you when it’s going wrong |
| 3. Three days | Tuesday, Soap night, saving, home, briefing | A new player reaches Cup final with no help |
| 4. All twelve | The other nine, each through the simulator | Every day passes the four balance rules |
| 5. Today’s grid | Daily maker, its checker, share picture, the week | 365 days generate and pass without anyone touching them |
| 6. Comfort | Colour-safe palette, slower days, tap for hydro, spoken frequency, iPad | Someone colour-blind plays Cup final and never asks what a colour means |
| 7. The shop | Purchase, restore, store pages, privacy forms | A test purchase and a restore both work on iPhone and Android |
| 8. Closed test | Crash reports, older phones | 14 days with testers and no crash left open |
| 9. Launch |  | Live on both stores |
| 10. Steam | Tauri build, demo, keyboard help | Plays well on a Steam Deck |

Step 1 is mostly built already: the playable board on the canvas runs these rules. Step 8 has a rule attached. A personal Google Play account opened after 13 November 2023 needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB) before it can release. Google then usually takes up to a week to review.

## Still to decide, and how to start

### Decisions

- Does Half-Time stay as the name, given how many football apps it’ll sit beside?
- Phones first and Steam later, or both together?
- Should today’s grid allow one go or three? One is assumed.
- Should carbon earn a light, or stay as a number to beat?

### First prompt for Claude Code

Start in planning mode, with this document in the repo as `docs/half-time.md`.

```text
Read docs/half-time.md all the way through before writing anything.

We're doing step 1 of the build order only: Cup final on a web page.

Create apps/half-time in this monorepo, following the way the other apps
are set up. Then build:
- src/grid with step.ts, demand.ts, wind.ts, score.ts and numbers.ts
- tests for every row in "The tests to write"
- tools/simulate.ts with the six players from "The simulation"
- days/cup-final.ts
- one screen that plays it, then the report
No home screen, no saving, no sound, no other days yet.

How I like code written:
- Small functions with plain names. One job each.
- No clever one-liners. Someone new should follow it on first read.
- Nothing in src/grid imports React.
- Every number that affects balance lives in numbers.ts with a comment.
- Explain each test to me in a sentence as you add it.

Show me the plan and the file list first. Stop when the simulator's table
is close to the one in the document, so we can compare them together.
```
