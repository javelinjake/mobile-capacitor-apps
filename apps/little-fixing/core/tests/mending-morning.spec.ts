import { describe, expect, it } from 'vitest'
import { BREAKS, mendingGame, mendingRemarks, mendingThings, setUps } from '../src'
import { suits } from '../src/check/clues'
import { bagsAt } from '../src/games/mending-morning'

const { asBookmark, fromBookmark, howItWent, isReadRight, mendingMorningFor, THINGS, YEARS_BEFORE_AGAIN } = mendingGame

/** What you can see in a break, in words nobody uses for another sort of break. */
const SIGNS = {
  worn: /smooth|shiny|shines/,
  snapped: /in two/,
  melted: /sagged|drooped/,
  missing: /good as new.*gap/,
}

describe('the twenty broken things', () => {
  it.each(THINGS.map(thing => [thing.id, thing] as const))('%s points at one kind of break, and at one plastic', (id, { broke, plastic }) => {
    // 1. Set up: what you see up close, and what whoever brought it says about where it lives
    const { sign, clue } = mendingThings[id]

    // 2. Do one thing: see what each could mean
    const couldBe = BREAKS.map(kind => kind.id).filter(kind => SIGNS[kind].test(sign))

    // 3. Check: one answer to each, and it is the right one
    expect(couldBe).toEqual([broke])
    expect(suits(clue)).toEqual([plastic])
  })

  it('are twenty, five of each kind of break, and never the answer in the words', () => {
    // 1. Set up: all of them, and everything there is to hear before you answer
    const heard = THINGS.map(({ id }) => `${mendingThings[id].brings} ${mendingThings[id].sign} ${mendingThings[id].clue}`)

    // 2. Do one thing: count them
    const counts = BREAKS.map(({ id }) => THINGS.filter(({ broke }) => broke === id).length)

    // 3. Check: as many of each, and nobody gives a plastic or a break away by its name
    expect(new Set(THINGS.map(({ id }) => id)).size).toBe(20)
    expect(counts).toEqual([5, 5, 5, 5])
    expect(heard.filter(words => /\b(?:PLA|PETG|TPU|ASA|Nylon|worn|snapped|melted)\b/i.test(words))).toEqual([])
  })
})

describe('the eight bags', () => {
  it.each(Array.from({ length: YEARS_BEFORE_AGAIN }, (_, turn) => [turn] as const))('have some of every kind of break in them, and four plastics, whichever eight they are (%i)', (turn) => {
    // 1. Set up: everybody that far down their own list
    const bags = bagsAt(turn)

    // 2. Do one thing: see what is in them
    const [breaks, plastics] = [new Set(bags.map(({ broke }) => broke)), new Set(bags.map(({ plastic }) => plastic))]

    // 3. Check: eight people, and enough of a mixture that you have to look
    expect(new Set(bags.map(({ who }) => who)).size).toBe(8)
    expect(breaks.size).toBe(4)
    expect(plastics.size).toBeGreaterThanOrEqual(4)
  })

  it('are something else for everybody the next year, and the same however often you look this year', () => {
    // 1. Set up: twelve saves, on the day, and a year later
    const saves = Array.from({ length: 12 }, (_, seed) => ({ seed: seed + 1, day: 6 }))

    // 2. Do one thing: see who brings what, twice this year and once next
    const years = saves.map(save => [mendingMorningFor(save), mendingMorningFor(save), mendingMorningFor({ ...save, day: 90 })] as const)

    // 3. Check: the same this year, and nothing at all from this year in the next
    for (const [now, again, next] of years) {
      expect(again).toEqual(now)
      expect(next.filter(({ id }) => now.some(thing => thing.id === id))).toEqual([])
    }
  })

  it('are in no order anybody could learn', () => {
    // 1. Set up: thirty villages, and who is first in each
    const saves = Array.from({ length: 30 }, (_, seed) => ({ seed: seed + 1, day: 6 }))

    // 2. Do one thing: see who puts their bag down first
    const first = new Set(saves.map(save => mendingMorningFor(save)[0]!.who))

    // 3. Check: most of them have been, somewhere
    expect(first.size).toBeGreaterThanOrEqual(6)
  })

  it('are brought by exactly the people who come', () => {
    // 1. Set up: everybody on the pavement that morning
    const comes = setUps['mending-morning']!.comes.map(({ who }) => who)

    // 2. Do one thing: see who has a bag
    const withBags = mendingMorningFor({ seed: 3, day: 6 }).map(({ who }) => who)

    // 3. Check: the same eight
    expect([...withBags].sort()).toEqual([...comes].sort())
  })
})

describe('a morning cut short', () => {
  it('can be kept as a word and read back, with always a bag left to open', () => {
    // 1. Set up: three seen to, a word with letters in it that mean nothing, and one with more in it than there are bags
    const settled = ['right', 'right', 'taped'] as const

    // 2. Do one thing: read each of them
    const [read, muddled, full, none] = [asBookmark(settled), 'r?xt', 'rrrrrrrrrrr', undefined].map(fromBookmark)

    // 3. Check: the same three, only what it says, and never all eight
    expect(read).toEqual(settled)
    expect(muddled).toEqual(['right', 'taped'])
    expect(full).toHaveLength(7)
    expect(none).toEqual([])
  })
})

describe('what is said round the table as you go', () => {
  it('is something for each of the first seven, right or taped, and none of it twice in two years', () => {
    // 1. Set up: this year’s remarks and the next’s
    const [now, next] = mendingRemarks

    // 2. Do one thing: put them all in one pile
    const pile = [now.right, now.taped, next.right, next.taped]

    // 3. Check: seven of each, and twenty-eight different things to say
    expect(pile.map(remarks => remarks.length)).toEqual([7, 7, 7, 7])
    expect(new Set(pile.flat().map(({ words }) => words)).size).toBe(28)
  })
})

describe('how the morning went', () => {
  it('is right only when you had both the break and the plastic', () => {
    // 1. Set up: a hook that snapped, and wants PETG
    const hook = THINGS.find(({ id }) => id === 'coat-hook')!

    // 2. Do one thing: read it three ways
    const reads = [isReadRight(hook, { broke: 'snapped', plastic: 'PETG' }), isReadRight(hook, { broke: 'snapped', plastic: 'PLA' }), isReadRight(hook, { broke: 'worn', plastic: 'PETG' })]

    // 3. Check: one out of the three
    expect(reads).toEqual([true, false, false])
  })

  it('gives you a spool for every two you read right', () => {
    // 1. Set up: from none right to all eight
    const rights = Array.from({ length: 9 }, (_, right) => right)

    // 2. Do one thing: see what each is worth
    const spools = rights.map(right => setUps['mending-morning']!.ends[howItWent(right)]!.filter(gift => 'spool' in gift).length)

    // 3. Check: half of them, rounded down
    expect(spools).toEqual(rights.map(right => Math.floor(right / 2)))
  })
})
