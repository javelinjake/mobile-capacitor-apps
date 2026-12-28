import { describe, expect, it } from 'vitest'
import { setUps, village, wakingGame, whoIsIn } from '../src'
import { createDice } from '../src/rules/dice'
import { everywhere, fitted, saveWith } from './save-with'

const { apart, everyBeat, groupsOf, heardAs, howItWent, knocksAt, noisesFor, treesFor, unlike, YEARS_BEFORE_AGAIN } = wakingGame
const seeds = Array.from({ length: 60 }, (_, index) => index + 1)
const YEAR = 84
const JANUARY = 62
const allFitted = fitted(...village.parts.map(({ id }) => id))
const evenings = seeds.flatMap(seed => treesFor({ seed, day: JANUARY }))

/** What somebody taps who has the beat right and their own idea of time: `waits` is how much longer a wait is, and `wobble` how far out each gap can be. */
function tapped(beat: wakingGame.Beat, { pace, waits, wobble, seed }: { pace: number, waits: number, wobble: number, seed: number }): number[] {
  const dice = createDice({ seed, day: 1 }, 'wobble')
  return beat.reduce<number[]>((times, gap) => [...times, times.at(-1)! + pace * (gap === 2 ? waits : 1) * (1 + (dice.next() * 2 - 1) * wobble)], [0])
}

describe('the three trees', () => {
  it('have four, six and eight knocks, and the old one is always the last', () => {
    // 1. Set up: an evening
    const save = { seed: 5, day: JANUARY }

    // 2. Do one thing: see which trees there are
    const trees = treesFor(save)

    // 3. Check: three of them, each with more to remember than the one before
    expect(trees.map(({ beat }) => beat.length + 1)).toEqual([4, 6, 8])
    expect(trees.at(-1)!.id).toBe('bramley')
  })

  it('are the same however often you look, and next year two other people have brought theirs', () => {
    // 1. Set up: sixty saves
    const saves = seeds.map(seed => ({ seed, day: JANUARY }))

    // 2. Do one thing: look twice this year, and then go through every year until the first two come round again
    const looks = saves.map(save => [treesFor(save), treesFor(save)] as const)
    const years = saves.map(save => Array.from({ length: YEARS_BEFORE_AGAIN }, (_, year) => treesFor({ ...save, day: JANUARY + year * YEAR }).slice(0, 2).map(({ id }) => id)))

    // 3. Check: nothing changed while you were not looking, and nobody’s tree comes twice until everybody’s has been
    for (const [first, second] of looks)
      expect(second).toEqual(first)
    for (const brought of years)
      expect(new Set(brought.flat()).size).toBe(YEARS_BEFORE_AGAIN * 2)
  })

  it('belong to people who are there that evening', () => {
    // 1. Set up: everybody who comes
    const comes = setUps['waking-the-trees']!.comes.map(({ who }) => who)

    // 2. Do one thing: see whose the trees are
    const owners = new Set(wakingGame.TREES.map(({ who }) => who))

    // 3. Check: nobody has sent a tree and not come
    expect([...owners].filter(who => !comes.includes(who))).toEqual([])
  })
})

describe('a beat', () => {
  it('is one of three to choose from, and the other two are plainly not it', () => {
    // 1. Set up: every tree of sixty Januaries
    const trees = evenings

    // 2. Do one thing: see how far apart the three are for each
    const nearest = trees.map(({ choices }) => Math.min(apart(choices[0]!, choices[1]!), apart(choices[1]!, choices[2]!), apart(choices[0]!, choices[2]!)))

    // 3. Check: the right one is there once, and no two of them are ever the same but for one gap
    expect(trees.filter(({ beat, choices }) => choices.filter(choice => choice === beat).length !== 1)).toEqual([])
    expect(Math.min(...nearest)).toBeGreaterThanOrEqual(2)
  })

  it('can be said as so many, a wait, and so many more', () => {
    // 1. Set up: knock-knock, knock, knock-knock-knock
    const beat = [1, 2, 2, 1, 1] as const

    // 2. Do one thing: count what is between the waits
    const groups = groupsOf(beat)

    // 3. Check: two, one, three, and there is never more than three to count
    expect(groups).toEqual([2, 1, 3])
    expect(Math.max(...evenings.flatMap(tree => groupsOf(tree.beat)))).toBeLessThanOrEqual(3)
  })
})

describe('tapping it back', () => {
  it('is heard for what it was at any speed, by somebody whose time is their own', () => {
    // 1. Set up: slow and quick, waits that are hardly waits and waits that go on, and every gap a bit out
    const hands = [{ pace: 0.18, waits: 2, wobble: 0.15 }, { pace: 0.3, waits: 1.6, wobble: 0.1 }, { pace: 0.7, waits: 2, wobble: 0.2 }, { pace: 0.3, waits: 2.6, wobble: 0.15 }]

    // 2. Do one thing: tap every beat of sixty Januaries in each of those ways
    const heard = hands.flatMap(hand => evenings.map(({ beat, choices }, index) => {
      const as = heardAs(tapped(beat, { ...hand, seed: index }), choices)
      return as === beat ? 'right' : as === null ? 'unsure' : 'wrong'
    }))

    // 3. Check: nearly always right, and hardly ever taken for another one
    const share = (what: string) => heard.filter(one => one === what).length / heard.length
    expect(share('right')).toBeGreaterThan(0.95)
    expect(share('wrong')).toBeLessThan(0.01)
  })

  it('is not a way of getting it by banging away with no waits in it at all', () => {
    // 1. Set up: every beat there could ever be
    const beats = [...everyBeat(4, [1, 2]), ...everyBeat(6, [2, 3]), ...everyBeat(8, [2, 4])]

    // 2. Do one thing: knock that many times, all the same distance apart
    const heard = beats.map(beat => heardAs(Array.from({ length: beat.length + 1 }, (_, knock) => knock * 0.25), [beat]))

    // 3. Check: nobody can tell which it was meant to be
    expect(heard.filter(beat => beat !== null)).toEqual([])
  })

  it('is exactly it when it is done the way Fitz did, and slower is the same beat', () => {
    // 1. Set up: a beat, tapped twice
    const { beat } = evenings[2]!

    // 2. Do one thing: measure both against it
    const [once, slower] = [knocksAt(beat), knocksAt(beat, true)]

    // 3. Check: as good as nothing between them, and the second took longer
    expect(unlike(once, beat)).toBeLessThan(0.1)
    expect(unlike(slower, beat)).toBeCloseTo(unlike(once, beat))
    expect(slower.at(-1)!).toBeGreaterThan(once.at(-1)!)
  })
})

describe('the evening', () => {
  it('goes one of four ways, by how many you woke', () => {
    // 1. Set up: none of them up to all of them
    const counts = [0, 1, 2, 3]

    // 2. Do one thing: see how each went
    const went = counts.map(howItWent)

    // 3. Check: a way for each, and they are the ways in its set-up
    expect(went).toEqual(['none', 'one', 'most', 'all'])
    expect([...went].reverse()).toEqual(Object.keys(setUps['waking-the-trees']!.ends))
  })

  it('has different things happen when everybody makes a noise, from one year to the next', () => {
    // 1. Set up: one save, two Januaries
    const save = { seed: 9, day: JANUARY }

    // 2. Do one thing: see which four of nine there are in each
    const [now, next] = [noisesFor(save, 9), noisesFor({ ...save, day: JANUARY + YEAR }, 9)]

    // 3. Check: four different ones each time, and not the same four
    expect([new Set(now).size, new Set(next).size]).toEqual([4, 4])
    expect([...next].sort()).not.toEqual([...now].sort())
  })

  it('has Bea in it, with her drum, once you have helped her village and not before', () => {
    // 1. Set up: the evening, with the way down the line open, before and after everything in Much Rattling is mended
    const before = saveWith({ day: JANUARY, minute: 17 * 60 + 30, open: everywhere, hasTicket: true, fitted: allFitted })
    const after = { ...before, seen: ['much-rattling-mended'] }

    // 2. Do one thing: see who is at the allotments
    const [first, second] = [before, after].map(save => whoIsIn(village, save, 'allotments').map(({ who }) => who))

    // 3. Check: everybody else either way, and Bea only the second time
    expect(first).toContain('Fitz')
    expect(first).not.toContain('Bea')
    expect(second).toContain('Bea')
  })
})
