# 15 mobile games: build specs

Dec 24, 2026 · @Jacob Lewis

Every game has a build spec, eight phone screens, a parts sheet, a logo, and a first prompt for Claude Code. Start with Left Three Tightens.

## All 15 games

Each game has its own tab here and its own page on [the design canvas](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC). The first six have a clear run. The other nine need the edge named in their spec.

| Spec | Designs | Size | Price | The first test decides it if |
| --- | --- | --- | --- | --- |
| 31 Going Down | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-gd) | Small | Ads, £3.99 | People can say why they lost |
| 35 Deceptively Spacious | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-ds) | Small to build, a lot to write | £2.99 archive | Someone forwards a round |
| 52 Left Three Tightens | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-lt) | Medium | £3.99 | A non-fan finishes and wants another go |
| 54 Niner | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-ni) | Medium, with a server | £1.99 laces | They ask for best of three |
| 65 The Queue | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-qu) | Small | £2.99 | People get past the first ten minutes |
| 69 Mother Dough | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-md) | Medium, with a server | £2.99 jars | Three in ten pass a piece on |
| 29 Contraflow | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-cf) | Small | Ads, £2.99 | People restart straight after a jam |
| 30 Dry Stone | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-dr) | Medium | £3.99 | People fiddle with a finished wall |
| 44 Full Pint | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-fp) | Small | Ads, £1.99 | One glass keeps someone busy for a minute |
| 46 Cheese Chase | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-cc) | Medium | Ads, £2.99 | Someone shows another person their crash |
| 50 Dust Up | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-du) | Medium | £4.99 | You still want a go after 20 runs |
| 51 Two Point Two | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-tp) | Small | Ads, £1.99 | Times drop a lot in ten minutes |
| 61 Good Bones | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-gb) | Medium | £3.99 | Three people play a second week on paper |
| 62 Full House | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-fh) | Medium | £4.99 | You lose an evening to the text version |
| 75 Nine Stops | [Screens](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#page-ns) | Medium to build, very big to write | £14.99 a year | Eight in ten say it ended on time |

## What to build first

Start with Left Three Tightens. It has a clear run, and there’s already [a rough stage you can play](https://claude.ai/artifact/K4C5uy5FPDCwofUSJEKrPC#play-lt-00-play). Hand your phone to someone who’s never watched a rally. If they finish and ask for another go, build it.

- **Quickest to finish:** Two Point Two, then Going Down. Both are small, and neither needs much writing.
- **Test without code:** Going Down and Good Bones work on paper, and Deceptively Spacious works in a group chat.
- **Tied to a date:** Niner has to be out by the first week of September.
- **Leave until last:** Nine Stops, because of the writing, and Cheese Chase, because it needs a new name and a rival is one phone version away.

### What the numbers showed

Nine games were simulated before their specs were written. That changed the rules of five and set the difficulty of three more. These are pretend players, so they show where the balance breaks. They can’t show whether a game’s fun.

| Game | What turned up | What changed |
| --- | --- | --- |
| Full House | With all 90 balls, choosing well barely beat choosing at random | It’s now about shrinking a bag of 45 |
| Niner | Vinegar won about 65% of its matches | Rebalanced, so every match-up is 46% to 55% |
| The Queue | Rumours and overnight growth could end it in about an hour of play | Rumours are now a trade-off, nights are slower, and there are 30 upgrades |
| Nine Stops | Quick readers ran out of story on the longest trip | 20 optional scenes, and three lengths of ending |
| Dust Up | Longer pushes let random aiming win | Pushes are short, and the line shows one bounce |
| Good Bones | Guessing never wins, and knowing every fear always does | Clues set the difficulty |
| Left Three Tightens | New players fall off a cliff just under one note every 3.5 seconds | The free stages stay above it |
| Going Down | A careless player finds the best route 10% of the time with six passengers | Six is the daily |
| Contraflow | Both controls have a best setting in the middle | Nothing. It works as it is. |

Mother Dough had a rough model too, and it found the biggest worry of all 15: most people’s own branch of the family never grows. Its spec has three answers to that.

**Not settled:** Full Pint, where careful and careless players scored nearly the same. **Not simulated:** Deceptively Spacious, Dry Stone, Cheese Chase and Two Point Two.

## Shared build guide

All 15 games are built the same way, so this covers it once. Each game’s tab only says what’s different. Export this tab as docs/shared.md and the game’s tab as docs/\<game>.md, and put both in the repo.

### Where each game lives

Every game is a new app in the existing Capacitor React monorepo, and they share six small packages. Capacitor’s docs list [version 9 as current](https://capacitorjs.com/docs/updating/9-0). It needs Node 24, Xcode 27 and iOS 16 or later, so check which version the monorepo is on first.

```
apps/<game>/
  src/rules/       plain functions, no React, no clock, no Math.random()
  src/numbers.ts   every number you might want to tune
  src/content/     levels, words and people, as data
  src/screens/     one file per screen in the designs
  src/parts/       the pieces on the game’s parts sheet
packages/
  game-save        saving, and moving old saves forward
  game-shop        buy, restore, price text from the store
  game-daily       today’s number, one go a day, past days
  game-share       the share picture and the link that carries a score
  game-settings    the settings screen, sound, vibration, less movement
  game-counts      anonymous counts, off until allowed
```

### Keep the rules apart from the pictures

The rules take the game as it stands plus what the player did, and hand back the game a moment later. Screens only draw the result. That’s what makes the tests and simulations possible.

- Moving games step 60 times a second, whatever the screen does. Add up the real time that’s passed and run as many steps as fit, five at most. Without this, the game runs faster on better phones.
- Anything random comes from a starting number, so the same number always gives the same game.

```ts
// packages/game-daily/src/random.ts
export function makeRandom(start: number) {
  let a = start >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// 24 December 2026 becomes 20261224, on every phone
export const todaysNumber = (d: Date) =>
  d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
```

### The daily

- It’s made on the phone from the date, so it needs no server and works on a plane.
- The first go counts. It’s saved when it starts, so closing the app doesn’t buy another.
- The daily remembers which version of the content made it. An update at lunchtime can’t change today’s puzzle halfway through.

### Your mates’ scores, with no server

The share link carries the name, date and score inside it. Opening one adds that person to your list, on your phone only. It’s easy to fake, and among friends that’s fine. Only Niner and Mother Dough need a server, because two people have to change the same thing.

### Money

- Price text always comes from the store, never typed in.
- Buy and Restore both work from the purchase screen, and Restore is in settings too.
- A purchase is remembered on the phone, so it still works with no signal.
- In games with ads: none in the first session, none during play, and no more than one every three minutes. Check the ad network’s consent rules for the UK and EU before switching them on.

### Access, in every game

- Text is 15 px or bigger and follows the phone’s own text size.
- Anything you press is at least 44 px each way.
- Nothing is said by colour alone or sound alone.
- Anything held, tilted or swiped can also be done by tapping.
- Less movement starts switched on if the phone asks for it.
- The game pauses itself when a call comes in.

### Privacy

No accounts and no tracking across apps. Each game has a handful of anonymous counts, and none are sent until the player says yes. Every count has to answer a question written next to it.

### How a test works

A test is a small program that sets up one moment, does one thing and complains if the answer’s wrong.

```ts
describe('today’s number', () => {
  it('is the same all day', () => {
    // 1. Set up two times on the same day
    const breakfast = new Date(2026, 11, 24, 7, 30)
    const bedtime = new Date(2026, 11, 24, 23, 59)
    // 2. Do one thing: turn both into a number
    // 3. Check: they match
    expect(todaysNumber(breakfast)).toBe(todaysNumber(bedtime))
  })
})
```

describe names the situation, and it says what should happen in plain words. Leave the tests running while you work. To prove one is doing its job, break the rule on purpose and watch it go red.

Every game gets these four as well as its own:

| Check | Why it matters |
| --- | --- |
| The same starting number gives the same game twice | The daily has to be fair |
| 60 and 120 frames a second end in the same place | Fast phones must not play differently |
| A save from the last version still opens | Updates must not wipe anyone |
| Buying, deleting the app and restoring opens everything again | Otherwise you owe refunds |

### The last three steps are always the same

| Step | Build | Finished when |
| --- | --- | --- |
| The shop | Purchase, restore, store pages, privacy forms | A test purchase and a restore both work on iPhone and Android |
| Closed test | Crash reports, older phones | 14 days with testers and no crash left open |
| Launch | Both stores | It’s live |

The closed test has a rule attached. A personal Google Play account opened after 13 November 2023 needs [at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB) before it can release.

### Names

None of the 15 names has had a trademark check. Search the UK register and both stores before paying for an icon, a domain or an ad.
