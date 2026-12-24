# Any Other Business: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The designs it points to are on the owner's design canvas.

## The game on one page

You’ve just been elected chair of Great Dabbling, the pettiest parish council in England. Swipe each motion through or throw it out, keep four sides happy, and try to last the council year.

| Part | Decision |
| --- | --- |
| Player | Someone with four minutes and a sense of humour. No reading beyond two short sentences a card. |
| One term | 12 monthly meetings, 4 motions each, about 6 to 8 minutes if you last |
| You lose when | Residents, Budget, The Echo or Ducks hits empty or full |
| You win when | You reach the April meeting. Then you can stand again. |
| Why they return | 22 endings, 15 regulars with running stories, and by-laws that carry over to the next chair |
| Price | The first term is free. £2.99 once for everything after that. |
| Platforms | iPhone and Android, portrait. Works offline. |
| Built with | TypeScript and React in the existing Capacitor monorepo |

**In version one:** 350 motions, 15 regulars, 25 running stories, 22 endings, 12 Echo front pages, one unlock, settings, English only.

**Not in version one:** accounts, leaderboards, seasons, voice acting, a landscape layout, other languages, player-written motions.

## Rules

Every rule fits on a card: read, tilt, decide, live with it.

1. The council year runs May to April. Each month is one meeting with four motions.
2. A motion shows who’s asking, what they want, and a two-to-four-word label for each choice.
3. Drag right to approve, left to reject. Letting go past 30% of the card’s width decides it. Anything less springs back.
4. From 12% of a drag, the meters this choice will move show a dot. A small dot is 5 to 11 points, a big dot is 12 or more. The dot never says which direction.
5. All four meters start at 50 and run from 0 to 100. Reach either end and you’re dismissed on the spot.
6. Changes get bigger as the year goes on: multiplied by 0.8 in May, rising by 0.05 a month to 1.35 in April.
7. A decision can set a fact, such as “the pond is now a lake”. Later motions can require one.
8. After the fourth motion you see the minutes. In August, November and February, The Echo’s front page follows.
9. Survive April and you’ve finished a term. You can stand again.
10. The last three facts of your term carry over as by-laws, so the next chair inherits your lake.

| Meter | Empty means | Full means |
| --- | --- | --- |
| Residents | A petition with more names than the village has people | They love you so much they’ve made you mayor of somewhere else |
| Budget | The council is bankrupt and the bench has been repossessed | The county notices the surplus and takes it, and you |
| The Echo | Nobody remembers there’s a council, so it’s abolished | You’re a national story, and not the nice kind |
| Ducks | The ducks leave. So does the only reason to visit. | The ducks have a majority |

### How the next motion is picked

1. If a follow-up is due this month, play it.
2. Otherwise take every motion whose month fits, whose required facts are set, and that hasn’t appeared in the last two terms.
3. Drop any from the two regulars you’ve just seen.
4. Pick one at random, using each motion’s weight.

The deck never quietly rescues or punishes the player. If someone loses, it was their choices.

## Screens

Eleven screens, one parts sheet and a playable test are on the design canvas. Every link below opens that screen.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| Playable test | Feel the swipe with 24 real motions | Same rules as this spec. Use it as the reference for drag, dots and timing. |
| Title | Straight back into the meeting | “Carry on” only shows when a term is in progress. Otherwise “Start a new term” is the yellow button. |
| First motion | Teaches the swipe | Both choices accept the job and change nothing. Shown once, on the very first term. |
| A motion | The whole game, really | The next card sits behind at an angle. Buttons do the same as swiping. |
| Mid-swipe | Shows which meters will move | Dots from 12% of the drag. Stamp fades in, solid at 30%. |
| The minutes | Recap after four motions | One dry closing line, picked by which meter is nearest an end. |
| The Echo | The payoff joke, and the share picture | Headline comes from the month’s biggest swing. Shares as a 1080 × 1920 picture. |
| Dismissed | The ending | One illustration per ending. “Stand again” opens the ballot paper if the game isn’t bought. |
| Endings | The collection | Found ones show their title and cause. The rest show a hint. |
| Regulars | Who you’ve met | Tapping one lists every motion they’ve brought you. |
| Ballot paper | The one purchase | Price text always comes from the store, never typed in. |
| Settings | Comfort and access | “Buttons instead of swiping” turns dragging off completely. |
| Parts and rules | Colours, type, states, movement | Build this first as a page of components. |

## Content

The writing is the game, so it gets a house style, a cast and a first batch that already works.

### House style

- Two short sentences, then stop. 110 characters at most, so large print still fits.
- The regular is always serious. The joke is that they mean it.
- Nobody is stupid, and nobody is the butt of it for who they are. Pettiness is the target.
- No real people, parties, councils or news.
- The two button labels should be funny on their own. Two to four words each.
- About half the motions should have no clean answer: one meter moves the same way whichever you choose. 13 of the first 23 do.

### The 15 regulars

Everybody in Great Dabbling is a bird. It keeps the satire soft and makes the ducks a voting bloc.

| Regular | Bird | Role | What they want |
| --- | --- | --- | --- |
| Gerald | Duck | Allotment committee | A lake. Then a fleet. |
| Mr Rook | Rook | The clerk | Correct minutes |
| Brenda | Goose | Neighbourhood watch | To have seen it first |
| Kev | Gull | Kev’s Chips | The good spot by the pond |
| Sandra | Magpie | Treasurer | Anything shiny |
| Nigel | Pigeon | Parking | A level kerb |
| Dr Anand | Owl | Heritage society | 1974 back |
| Dot | Wren | WI president | Nothing. She’s telling you. |
| Cllr Pike | Heron | Planning | To say no, at length |
| Mr Featherstone | Peacock | Owns the manor | To be looked at |
| Maureen | Hen | Village hall | A quiet life and the only key |
| Olive | Robin | School council, aged 9 | To know why |
| Rev. Dove | Dove | St Drake’s | A roof |
| Clive | Cockerel | Resident | Silence, except him |
| Quentin | Swift | Reporter, The Echo | A quote |

### The first 24 motions

These are in the playable test, with the numbers shown here. Mr Rook’s welcome is the 24th and moves nothing. Numbers are before the monthly multiplier.

| Regular | Motion | Approve | Reject |
| --- | --- | --- | --- |
| Kev | I’d like to park the van by the pond. The ducks are fine with it. I asked. | **Chips at last**: Residents +10, Budget +14, Echo −7, Ducks +9 | **Protect the view**: Residents −10, Budget −6, Ducks −8 |
| Nigel | I measured every kerb. One is four millimetres out. I’d like £9,000 and a week alone with it. | **Fix the kerb**: Residents −6, Budget −18, Echo +8 | **Live with it**: Residents −9, Budget −8, Echo −7 |
| Dot | The cake stall needs a second table. This isn’t a motion, dear. I’m letting you know. | **Yes, Dot**: Residents +14, Budget −9, Echo −8 | **No, Dot**: Residents −19, Echo +9 |
| Gerald | Motion to rename the pond a “lake”. The signs have already been printed. | **It’s a lake now**: Residents −8, Budget −7, Echo +9, Ducks +18 | **Bin 400 signs**: Residents +12, Budget −10, Ducks −18 |
| Rev. Dove | The church roof needs £14,000. The Lord will provide. He suggested I ask you. | **Pay up**: Residents +12, Budget −19, Echo −7, Ducks −6 | **Hand out buckets**: Residents −14, Budget −6, Ducks +8 |
| Brenda (needs the lake) | It’s a lake now, so it needs a lifeguard. I’ve bought the shorts. | **Hire Brenda**: Residents +8, Budget −17, Ducks −9 | **It’s two feet deep**: Residents −8, Budget −6, Echo +10, Ducks +8 |
| Mr Featherstone | I propose lighting the manor from dusk, at the council’s expense. People enjoy looking at me. | **Light him up**: Residents −10, Budget −14, Echo +8, Ducks −7 | **Leave him dark**: Residents −7, Budget +16, Echo −9 |
| Cllr Pike | Someone has painted their front door blue. The approved blue is a different blue. Make them repaint. | **Rules are rules**: Residents −16, Budget +9, Echo +7 | **It’s just blue**: Residents −7, Budget +9, Echo −9 |
| Maureen | Yoga and karate have both booked the hall for six. I say let them sort it out. | **Let them**: Residents −9, Echo +18 | **Hire a second hall**: Residents +8, Budget −16, Echo +6 |
| Clive | The church bells wake me at seven. I’d been up two hours by then, shouting. Silence them. | **Silence the bells**: Residents −14, Budget −6, Ducks +7 | **Ring them louder**: Residents +18, Echo −8, Ducks −9 |
| Olive | My class would like to come and see what the council actually does. | **Show them round**: Residents +16, Budget −7, Echo −9 | **Good question**: Residents −10, Echo −8 |
| Gerald (needs the lake) | A lake needs a ferry. I’ve found a captain. He’s a duck. | **Launch it**: Residents +16, Budget −18, Echo +9, Ducks +18 | **They can swim**: Residents −8, Budget +8, Echo −8, Ducks −17 |
| Sandra | There’s £212 left over, and I’ve seen a very shiny sign. | **Buy the sign**: Residents +8, Budget −12, Echo +6 | **Save it**: Residents −8, Budget +16, Echo −9 |
| Nigel | There’s a car on the green that hasn’t moved since May. I’d like to fine it. It’s yours. | **Fine me**: Residents +18, Budget +12, Echo −7 | **What car?**: Residents −15, Echo +16 |
| Brenda | Someone’s been feeding the ducks after dark. I’ve drawn a picture. It’s you. Ban it. | **Ban night bread**: Residents +9, Echo −8, Ducks −18 | **Keep the picture**: Residents −9, Budget −6, Echo +8, Ducks +10 |
| Cllr Pike | Clive wants a shed. I’ve written ninety pages on why not. Please adopt all ninety. | **Adopt the pages**: Residents −10, Budget −7, Echo −8 | **Let him shed**: Residents +16, Budget −6, Echo −8, Ducks −7 |
| Dr Anand | The memorial bench has faced the wrong way since 1974. I’ve mentioned it monthly. | **Turn it round**: Residents +14, Budget −9, Echo −8 | **It likes the bins**: Residents −8, Budget +16, Ducks +8 |
| Mr Featherstone (needs the lake) | I’d like to buy the lake. Name a price. Not that one. | **Sell it**: Residents −14, Budget +19, Echo +9, Ducks −19 | **It’s not for sale**: Residents −7, Budget −7, Echo −8, Ducks +14 |
| Dot | The WI needs the council chamber for its calendar. Bring your own scone. | **I’ll be Mr June**: Residents +16, Budget +16, Echo +16 | **Is there another way?**: Residents −16, Echo +7 |
| Mr Rook | We’ve run out of paper for the minutes. I’ll need your approval in writing. | **Sign his wing**: Residents +8, Budget −8, Echo −7, Ducks +7 | **Stop the minutes**: Residents −8, Budget +10, Echo −18 |
| Kev (needs the lake) | Tourists keep asking for lake fish. We’ve got none. I’ve got frozen. | **Close enough**: Residents +8, Budget +14, Echo +8, Ducks −9 | **That’s a lie, Kev**: Residents −9, Budget −8, Echo −7, Ducks +9 |
| Quentin | Off the record, is it true the council’s run by ducks? | **Yes**: Residents −8, Echo +17, Ducks +14 | **No comment**: Residents +7, Echo +9, Ducks −10 |
| Gerald | Ducks get one vote between them. We’d like one each. | **One each**: Residents −12, Echo +8, Ducks +19 | **One is plenty**: Residents +9, Budget +16, Echo −8, Ducks −19 |

### What the 350 are made of

| Kind | How many | Job |
| --- | --- | --- |
| One-offs | 200 | Fresh cards that need nothing set up |
| Story cards | 100 | 25 stories of about four cards each, played out over a term |
| Seasonal | 30 | Fetes, bonfires, snow, the Christmas lights. Each locked to its month. |
| Rare | 20 | Seen about once every ten terms |

### Six of the running stories

1. **The lake.** Pond, lake, lifeguard, ferry. Then Gerald proposes it’s a sea.
2. **Kev.** Van by the pond, frozen lake fish, a food inspector, Kev for chair.
3. **The blue door.** One door, then the street, then a blue party with candidates.
4. **The roof.** Buckets, a raffle, a donated roof from a much bigger church.
5. **Olive.** A visit, a question, a report, her own meeting. Hers runs on time.
6. **The bench.** Dr Anand gets it turned round. It turns out it was right before.

### The 22 endings

Eight come from the meters, two for each. The other 14 reward odd behaviour.

| Ending | How to get it |
| --- | --- |
| A petition with more names than people | Residents empty |
| Mayor of somewhere else | Residents full |
| The bench has been repossessed | Budget empty |
| The county takes the surplus | Budget full |
| Abolished by accident | The Echo empty |
| Clip of the week | The Echo full |
| The ducks leave | Ducks empty |
| The ducks have a majority | Ducks full |
| A full year | Reach April |
| Dot has relieved you | Say no to Dot three times |
| It’s a sea now | Finish the lake story |
| Admiral of the pond | Launch three ferries |
| Kev for chair | Finish Kev’s story |
| The blue party wins | Let the blue door spread |
| Olive is better at this | Approve everything Olive asks |
| Mr June | The WI calendar goes national |
| No record of this meeting | Stop the minutes and never restart them |
| The manor has annexed the green | Sell Mr Featherstone the lake, then light the manor |
| A cathedral, somehow | Pay for the roof every time |
| Clamped | Let Nigel fine you four times |
| Honorary duck | A full year with Ducks above 80 since November |
| Point of order | Mr Rook finds two of your by-laws that contradict each other |

## Balance

A new player should lose once, late enough to care. In simulation the middle first-timer lasts 31 motions, which is the December meeting, and 14% finish the year.

[chart: simulation run 24 December 2026 · a made-up deck of 350 motions with the numbers below]

Each simulated player picks the safer choice some of the time and guesses the rest: never for Guessing, 60% for a First-timer, 80% for a Regular, 92% for an Expert. These are models of players, not real people, so check them against your first ten testers.

| Setting | Value |
| --- | --- |
| Meters start at | 50 |
| Small change | 8, give or take 30% |
| Big change | 18, give or take 30%. About three in ten changes are big. |
| Meters touched by a choice | 2 or 3 |
| Monthly multiplier | 0.8 in May, up 0.05 a month, 1.35 in April |
| Motions a term | 48 |

### Rules for anyone writing motions

The first draft of the 24 motions failed, and it’s worth knowing why. In 60 random games, 36 ended with The Echo full, because most jokes made news. A second draft where every motion had an obvious right answer was far too easy: 96% of first-timers survived all of it.

1. Add up every change to a meter across the whole deck. It should land within 10% of zero.
2. Give about half the motions a meter that moves the same way on both sides.
3. Rerun the simulation whenever 20 motions are added. All eight meter endings should appear, none in more than a third of losses.

The current 24 are close. Residents and Budget still lean downwards, so the next batch should give more back to both.

## Money

One price, asked once, after the first ending. No ads, no subscription, no coins.

| Question | Answer |
| --- | --- |
| What’s free | The whole first term, however long it lasts, plus the endings and regulars pages |
| When it asks | When “Stand again” is tapped after the first term. Never mid-meeting. |
| Price | £2.99, one-off, for everything including later motions |
| If they say no | They keep what they found. The ballot paper is on the title screen’s main button from then on. |
| Restore | On the ballot paper and in settings. Apple requires it. |

The format has sold before. Reigns, the swipe-to-rule game this borrows its shape from, has [sold over two million copies](https://gamesradar.com/how-reigns-convinced-two-million-people-to-swipe-right-to-rule-their-kingdom-and-captured-the-game-of-thrones-license), roughly 80% of them on phones. It charges up front. Giving the first term away replaces the trust that a known name buys.

The risk is the free part being too generous. If fewer than 3 in 100 people who finish a first term buy, try ending the free part at the November meeting before touching the price.

## How to build it

The rules are plain functions with no screen code in them. Screens read the result and draw it. That split is what makes the game easy to test and easy to change.

### Where it lives

This goes in the existing Capacitor React monorepo as a new app, with one small shared package that later games can use too. Capacitor’s own docs now list [version 9 as current](https://capacitorjs.com/docs/updating/9-0). It needs Node 24, Xcode 27 and iOS 16 or later, so check which version the monorepo is on before starting.

```text
apps/any-other-business/
  src/
    rules/        decide.ts  pick-next.ts  endings.ts  minutes.ts  headlines.ts
    content/      motions/*.json  regulars.ts  endings.ts  headlines.ts
    screens/      Title  Meeting  Minutes  Echo  Dismissed  Endings  Regulars  Ballot  Settings
    parts/        Meter  MotionCard  Stamp  Choice  Portrait  Paper
    state/        term-store.ts
    portraits/    one SVG component per bird
  tools/          simulate.ts  check-content.ts
packages/game-kit/
  save.ts  store.ts  share-image.ts  feel.ts  settings.ts  events.ts
```

`game-kit` is only for things two games would both want: saving, the store, share pictures, sound and vibration, settings, and event counting. Everything else stays in the app.

### Data

```ts
export type Meter = 'residents' | 'budget' | 'echo' | 'ducks'
export type Meters = Record<Meter, number>
export type Side = 'yes' | 'no'

export type Choice = {
  label: string                       // 'Chips at last'
  moves: Partial<Meters>              // { residents: 10, ducks: 9 }
  sets?: string                       // a fact, e.g. 'lake'
  followUp?: { motion: string; inMonths: number }
}

export type Motion = {
  id: string
  regular: RegularId
  text: string                        // 110 characters or fewer
  yes: Choice
  no: Choice
  needs?: string[]                    // facts that must be set
  months?: number[]                   // 0 is May
  weight: number                      // 1 is normal, 0.1 is rare
}

export type Term = {
  count: number                       // motions decided so far
  meters: Meters
  facts: string[]
  seen: string[]
  due: { motion: string; month: number }[]
  decisions: { motion: string; side: Side }[]
  current: string
  ending?: EndingId
}

export type Save = {
  version: 1
  bought: boolean
  termsPlayed: number
  bestMonths: number
  endings: EndingId[]
  regularsMet: RegularId[]
  byLaws: string[]                    // last three facts
  lastSeen: Record<string, number>    // motion id to term number
  settings: Settings
  term?: Term
}
```

### The heart of it

One decision goes in, a new term comes out. Nothing is changed in place.

```ts
const MOTIONS_A_MONTH = 4
const MONTHS = 12

export const strength = (count: number) =>
  0.8 + 0.05 * Math.floor(count / MOTIONS_A_MONTH)

export function moveMeters(meters: Meters, choice: Choice, count: number): Meters {
  const next = { ...meters }
  for (const meter of METERS) {
    const change = Math.round((choice.moves[meter] ?? 0) * strength(count))
    next[meter] = clamp(meters[meter] + change, 0, 100)
  }
  return next
}

export function decide(term: Term, motion: Motion, side: Side): Term {
  const choice = motion[side]
  const next: Term = {
    ...term,
    count: term.count + 1,
    meters: moveMeters(term.meters, choice, term.count),
    facts: addFact(term.facts, choice.sets),
    decisions: [...term.decisions, { motion: motion.id, side }],
    due: addFollowUp(term, choice),
  }
  return { ...next, ending: findEnding(next) }
}
```

### The card

Use pointer events and a CSS transform. No gesture library is needed for one card. The playable board shows the exact numbers: tilt is distance ÷ 14 degrees, dots appear past 37 pixels, and it decides past 94 pixels on a 312-pixel card.

### Saving

Save after every decision, not on exit, because phones close apps without warning. Keep `version` in the save and write a small upgrade function each time the shape changes. If a save can’t be read, keep a copy, start fresh, and say so.

### Portraits and pictures

The 15 birds on the canvas are already SVG, so they can be copied straight into components. The share picture draws the front page to a canvas at 1080 × 1920 and hands it to the phone’s share sheet.

## Access, sound, privacy and the store page

### Access

- Swiping is never the only way. The two buttons always work, and a setting removes dragging.
- Meters never rely on colour. The marker’s position carries the meaning, and the danger zone adds a ring.
- Screen readers hear: “Gerald, allotment committee. Motion to rename the pond a lake. Residents 71, Budget 52, The Echo 57, Ducks 92, nearly full.” Then the two buttons with their labels.
- Large print sets motions at 26 points. Text follows the phone’s own text size up to 200%.
- Less movement follows the phone’s setting on first launch.
- All text meets 4.5 to 1 contrast. Touch targets are 48 pixels or more.

### Sound

No music in meetings. A village hall room tone, a paper slide, one heavy stamp, and a short voice-like noise for each bird. The Echo gets a thud on a doormat. Everything respects the silent switch.

### Privacy

No account, no ads, no tracking across apps. Eight anonymous counts tell you whether the game works:

| Event | With | Answers |
| --- | --- | --- |
| `term_started` | term number | Do people stand again? |
| `month_reached` | month | Where do they stop? |
| `motion_decided` | motion id, side | Which motions are lopsided? |
| `term_ended` | ending, months | Is any ending too common? |
| `echo_shared` | headline id | Which jokes travel? |
| `ballot_seen` | term number | Do people get as far as the ballot paper? |
| `ballot_bought` | term number | Does the free part sell it? |
| `setting_changed` | setting | Who needs what? |

Ask before sending any of it, with a plain yes or no on the second launch.

### Store page

| Field | Text |
| --- | --- |
| Name | Any Other Business |
| Subtitle | Run England’s pettiest council |
| First line | Swipe right to approve. Swipe left to be shouted at in the car park. |
| Pictures | 1 the lake motion, 2 The Echo front page, 3 the ducks’ majority, 4 the regulars, 5 the endings |
| Age rating | Expect a low one: no violence, gambling or bad language. The stores’ own forms decide. |

A web search on 24 December 2026 found no phone game with this name. The nearest thing was [a tabletop role-play about parish councils](https://cmlowryauthor.itch.io/you-have-no-authority-here). Nobody has checked trademarks yet.

## Tests

A test is a small program that plays one moment of the game and complains if the answer is wrong. You write the moment once. The computer replays it every time the code changes.

### How one works

Every test has three parts: set something up, do one thing, check the result.

```ts
import { describe, expect, it } from 'vitest'
import { decide } from './decide'
import { termWith, motionWith } from './test-helpers'

describe('decide', () => {
  it('ends the term when the ducks reach 100', () => {
    // 1. Set up: a term where the ducks are already at 92
    const term = termWith({ ducks: 92 })
    const lake = motionWith({ yes: { moves: { ducks: 18 } } })

    // 2. Do one thing: approve the motion
    const after = decide(term, lake, 'yes')

    // 3. Check: full meter, right ending
    expect(after.meters.ducks).toBe(100)
    expect(after.ending).toBe('ducks-majority')
  })
})
```

- `describe` names the thing being tested, so failures are easy to find.
- `it` says what should happen, in plain words. Read together: “decide ends the term when the ducks reach 100”.
- `termWith` is a helper you write once. It makes a normal term and changes only what this test cares about.
- `expect(...).toBe(...)` is the check. If it isn’t true, the test goes red and prints both values.

Run `pnpm test --watch` (or your package manager’s version) and leave it open. It reruns whenever you save.

To prove a test works, break the code on purpose. Change `100` to `101` in the rule and watch it go red. A test that can’t fail isn’t checking anything.

### The tests to write

| Check | Why it matters |
| --- | --- |
| Approving uses the yes numbers and rejecting uses the no numbers | The easiest thing to swap by accident |
| May multiplies by 0.8 and April by 1.35 | Balance depends on it |
| Meters never go below 0 or above 100 | Stops “104%” showing up |
| Each meter at each end gives its own ending | Eight checks in a loop |
| The 48th motion ends the year | Off-by-one is likely here |
| A motion that needs the lake never appears without it | Broken jokes |
| A follow-up arrives in the month it was promised | Stories depend on it |
| The same regular never appears three times running | Variety |
| By-laws carry into the next term, three at most | The long-term hook |
| An old save still loads | Never lose someone’s endings |

### Checking the writing

`check-content.ts` reads every motion file and fails if text is over 110 characters, a label is over 22, a needed fact is never set by anything, a regular doesn’t exist, or a motion moves nothing. Run it alongside the tests.

### Checking the balance

`simulate.ts` plays 5,000 terms per kind of player and prints the table from the Balance section. It isn’t pass or fail. Read it whenever you add a batch of motions.

### Checking the real thing

One end-to-end test with Playwright is enough to begin with: start a term, decide until it ends, see the dismissal page, stand again, see the ballot paper.

## Build order

Prove it’s funny before proving it works. Each step has a finish line, and you don’t start the next one until you’ve crossed it.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. Read it aloud | 40 motions, printed on cards. No code. | Five people who aren’t related to you each laugh at ten or more, and ask for another go |
| 2. Rules | `decide`, `pick-next`, endings, the simulator, all tests | The simulator lands within five points of the Balance chart |
| 3. One meeting | Meters, card, buttons, minutes, on a real phone | Someone plays four motions without being told how |
| 4. One term | 120 motions, The Echo, eight meter endings, saving | You lose a term and immediately want to stand again |
| 5. Reasons to return | Regulars, endings page, by-laws, six stories | A tester plays five terms in a week unprompted |
| 6. The full deck | 350 motions, 25 stories, all 22 endings | The content check passes and no ending is over a third of losses |
| 7. The shop | Ballot paper, restore, share picture, settings, sound | A test purchase and a restore both work on iPhone and Android |
| 8. Closed test | Store pages, privacy form, crash reports | 14 days with testers and no crash left open |
| 9. Launch |  | Live on both stores |

Step 8 has a rule attached. A personal Google Play account opened after 13 November 2023 needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB) before it can release. Google then usually takes up to a week to review.

## Still to decide, and how to start

### Decisions

- [ ] Birds or people? The spec and designs assume everyone’s a bird. Swapping back only changes portraits.
- [ ] Who writes the other 326 motions? This is the biggest job in the project.
- [ ] Does the game need a trademark search before the name goes on a store page?
- [ ] Is the first term the right free amount, or should it stop at a fixed month?

### First prompt for Claude Code

Start in planning mode, with this document in the repo as `docs/any-other-business.md`.

```text
Read docs/any-other-business.md all the way through before writing anything.

We're doing step 2 of the build order only: the rules, with no screens.

Create apps/any-other-business in this monorepo, following the way the other
apps are set up. Then write, in src/rules:
- the types from "Data"
- decide.ts, pick-next.ts, endings.ts
- tests for every row in "The tests to write"
And in tools: simulate.ts and check-content.ts.
Put the 24 motions from "Content" in src/content/motions/first.json.

How I like code written:
- Small functions with plain names. One job each.
- No clever one-liners. Someone new should follow it on first read.
- Rules never import React.
- Explain each test to me in a sentence as you add it.

Show me the plan and the file list first. Stop when the simulator prints
its table so we can compare it with the Balance section together.
```
