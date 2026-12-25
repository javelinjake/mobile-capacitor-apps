# Mother Dough: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-25-version-one.md) lists each difference. The links go to the owner's design canvas.

Feed a sourdough starter like a pet, then give half of it away. Every starter carries its family history, back to whoever began it.

| Part | Decision |
| --- | --- |
| Player | People who like a small daily check-in, and anyone who still talks about their lockdown loaf |
| One visit | Under a minute, once or twice a day |
| You control | Flour, water, and what to do when it doubles |
| You lose when | You can’t. A neglected starter sulks, and two feeds bring it back. |
| Score | The family: how many are alive, how old, how far they’ve got |
| Price | Free, no ads. £2.99 for a set of eleven jars and cloths. Never charge to bring one back. |
| Built with | TypeScript, React, SVG, and one small server |

**In version one:** one starter each, feeding, five bakes, giving half away, the family tree, an orphans’ shelf, 14 jars.

**Not in version one:** more than one starter, contests, real recipes, chat.

## Rules

- Feeding is two sliders. More flour is slower and steadier. More water is quicker and bubblier.
- It takes five to nine real hours to double. The kitchen’s warmth changes a little each day, made from the date.
- Once doubled it stays up for four hours, then sinks. Nothing’s lost if you miss it.
- While it’s doubled, you can bake or split. Either one uses half.
- A split goes out as a link. Whoever opens it names their own starter, and it joins the tree under yours.
- If nobody opens the link within a week, that half goes on the orphans’ shelf for a stranger.
- After 36 hours without food it goes grey and sulks. Two feeds, and it’s fine.
- Holiday fridge stops the clock for up to eight weeks.

| State | When | What you see |
| --- | --- | --- |
| Just fed | First hour | Small and sleepy |
| Rising | Until it doubles | Bubbles, and a smile |
| Doubled | Four hours | Over the red line, delighted |
| Hungry | After 24 hours | A frown |
| Neglected | After 36 hours | Grey, and not speaking to you |

## Screens

All ten are on [the Mother Dough page of the canvas](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-md).

| Screen | What it’s for | What to build |
| --- | --- | --- |
| [Home](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-01-home) | How it is, right now | The level in the jar is the real one |
| [A piece of someone else’s](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-02-adopt) | Naming the one you were given | Also how orphans arrive |
| [Feeding](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-03-feed) | Two sliders and a guess at the time |  |
| [Doubled](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-04-double) | The daily decision | Two equal buttons |
| [Give half away](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-05-split) | The reason the game exists | The picture is what your friend sees |
| [The family](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-06-family) | The whole tree | Opens on yours, with one generation either side |
| [Dress the jar](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-07-buy) | The one purchase |  |
| [Settings](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-08-settings) | Comfort, and who sees your town | Town is off to begin with |
| [Parts and rules](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-09-parts) | Colours, type, five states | Build this first |
| [Logo](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#artboard-md-10-logo) | Icon and wordmark |  |

## Content

| Bake | Needs | Joke |
| --- | --- | --- |
| Pancakes | Any doubled starter | The first one’s always wrong |
| Loaf | Doubled within the last two hours | You’ll photograph it |
| Pizza | Extra water | You’ll burn your mouth |
| Focaccia | Extra water, two days running | Mostly olive oil |
| Crumpets | A starter over 30 days old | Worth the wait |

Also: 60 short lines it says, 14 jars and cloths (three free), and 12 founding starters. Those 12 are yours to make before launch, each with a name, a town and a first owner. Moira in Leeds is one. Label them as made by the game, so nobody thinks Moira’s real.

## Numbers

A rough model followed 400 families for eight weeks. Every starter had a 4% chance a day of being abandoned.

| Splits given a week | Links opened | Middle family after eight weeks | Reach 40 |
| --- | --- | --- | --- |
| 0.5 | 30% | 1 | 0% |
| 1 | 30% | 1 | 0% |
| 1 | 50% | 2 | 6% |
| 1.5 | 30% | 3 | 2% |
| 1.5 | 50% | 25 | 45% |

**Most people’s own branch will never grow.** That’s the biggest risk in the whole design, and three things in this spec answer it:

- The family counts everyone back to the founder, not just the ones below you. A newcomer joins a family of 41 on day one.
- Nobody ever starts alone. With no friend’s link, you adopt an orphan that already has a history.
- Splits nobody opens become orphans, so giving one away always does something.

The abandoning rate is a guess. Measure it in the first test.

## How to build it

The jar needs no server at all. It works out its state from when it was last fed. Only names and parents are shared.

```ts
type Starter = {
  id: string; name: string; parent: string | null; born: number
  fedAt: number; flour: number; water: number   // the last feed
  town?: string; fridgeSince?: number
}

// what it’s doing at any moment, with nothing running in the background
function stateAt(s: Starter, now: number, warmth: number): { level: number; mood: Mood }
```

- The server has two tables: starters, and gifts waiting to be opened. A gift can be opened once.
- Read a family with one question to the database that walks up to the founder and back down. Stop at 500 and show the count.
- Links work without the app. The page shows the jar, its history and a store button.
- Two reminders at most: doubled, and hungry. Neither between 9 pm and 8 am.
- Use the server’s clock when a split’s made, so changing the phone’s clock can’t make hundreds.

## Access and sound

- Every state has a word as well as a face.
- Slow him down doubles all the times, for people who can’t check in often.
- Screen readers get “Gerald, nearly doubled, about 40 minutes”.
- Sound is blips and glugs, and one yawn after a feed.

## Privacy and store page

Names people type are seen by strangers further down the family. So:

- Names are 16 letters at most, checked against a blocked list, with a Report button on every jar in the tree.
- Towns are off until someone turns them on, picked from a list, never from the phone’s location.
- Deleting your starter keeps the jar in the tree as “someone”, so nobody else’s history breaks.

| Count | With | Answers |
| --- | --- | --- |
| fed | day number, state | When do people drift off? |
| split\_made | sent or shelved | Do people give any away? |
| split\_opened | friend’s or orphan | The number that decides everything |
| revived | days neglected | Is sulking kind enough? |
| jars\_bought | day number |  |

| Field | Text |
| --- | --- |
| Name | Mother Dough |
| Subtitle | Grow it. Name it. Give it away. |
| First line | Gerald is fifth generation. He started with someone called Moira, in Leeds. |
| Pictures | Home, doubled, the family, give half away |
| Search words | sourdough, pet, cosy, bake, virtual pet, friends |

[Your Very Own Rising Pet](https://jenicopolis.itch.io/your-very-own-rising-pet) is a small browser game about raising a sourdough. Shared pets such as [Pengu](https://apps.apple.com/us/app/id6462927800) are popular. A family tree didn’t turn up anywhere.

## Tests

```ts
describe('a starter left for two days', () => {
  it('sulks, then comes back after two feeds', () => {
    let gerald = fed(starter(), at('Monday 08:00'))
    expect(stateAt(gerald, at('Wednesday 08:00'), 1).mood).toBe('neglected')
    gerald = fed(fed(gerald, at('Wednesday 08:00')), at('Wednesday 20:00'))
    expect(stateAt(gerald, at('Wednesday 22:00'), 1).mood).toBe('rising')
  })
})
```

| Check | Why it matters |
| --- | --- |
| No path anywhere sets a starter to dead | It’s a promise |
| A gift opened twice makes one starter | Links get forwarded |
| The fridge stops every timer | Holidays |
| Deleting a starter keeps its children attached | Families survive |
| Clocks going back don’t trigger a sulk | Twice a year, someone would notice |
| A blocked name can’t be saved, even by an old version | Check it on the server |

## Build order

| Step | Build | Finished when |
| --- | --- | --- |
| 1. A web page and ten people | Feed, double, give away. Plain drawings. | Three or more pass a piece on within a week. If not, stop here. |
| 2. The jar | States, faces, bubbles, feeding | People check it without a reminder |
| 3. The family | Server, links, tree, orphans | A family of 20 loads in under a second |
| 4. Baking and jars | Five bakes, 14 jars |  |
| 5. Keeping it kind | Name checks, reports, deleting | Someone else has tried to break it |

Then the three shared steps: shop, closed test, launch.

## Still to decide, and how to start

- Can someone start a brand new family, or only adopt? Only adopt is assumed.
- Who reads the reports? It’ll be you, so make it a five-minute job.

Start in planning mode, with this file at docs/mother-dough.md.

```
Read docs/shared.md and docs/mother-dough.md. Plan step 1 only: a web page
where someone can feed a starter, see it double in real time, and give half
away by link. Two database tables, no accounts.
Write stateAt() first, with tests, so nothing needs to run in the background.
Show me the plan and the two tables before writing any code.
```
