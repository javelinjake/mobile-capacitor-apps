import type { HiddenEgg, Hunt } from '../src/games/egg-hunt'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { bigDaySoFar, finishBigDay, newSave, village } from '../src'
import { boxOf, EGGS, howHard, howItWent, hunt, KINDS, PLACES, seekersFor, stillOut, WHERES } from '../src/games/egg-hunt'
import { hidingWords, seekerWords } from '../src/story/big-days'
import { eggsIn, hiddenWell } from './hide-well'

/** The Saturday, in the first year and the ones after. */
const DAY = 83
const YEAR = 84
const onDay = (seed: number, year = 1, seen: string[] = []): Save => ({ ...newSave(seed), day: DAY + (year - 1) * YEAR, minute: 660, seen })
const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1)
const BOXES = ['eggs-bright', 'eggs-clear', 'eggs-bouncy', null]

const foundIn = ({ turns }: Hunt) => turns.map(({ finds }) => finds.length)
/** The whole of a box, in the first twelve of these. */
const allIn = (places: readonly { id: string }[], brought: string | null = null): HiddenEgg[] => eggsIn(brought).map((kind, index) => ({ kind, place: places[index]!.id }))

describe('the box', () => {
  it('has twelve in it whatever you printed, and half of them are yours', () => {
    // 1. Set up: each of the three there are to print, and nothing at all
    // 2. Do one thing: open the box
    const boxes = BOXES.map(boxOf)

    // 3. Check: twelve each, six of them what you printed, and bright ones from whoever lent you theirs
    expect(BOXES.map(brought => eggsIn(brought).length)).toEqual([EGGS, EGGS, EGGS, EGGS])
    expect(boxes.map(box => [box.bright, box.clear, box.bouncy].filter(Boolean))).toEqual([[6], [6], [6], [6]])
    expect(boxes[3]!.bright).toBe(6)
  })
})

describe('thirty places', () => {
  it('has some of every sort in every sort of place, and something to say about each', () => {
    // 1. Set up: all of them
    // 2. Do one thing: count what there is of each hardness, up high, down low, inside things and by some food
    const counts = WHERES.map(where => [1, 2, 3].map(hard => PLACES.filter(place => place.where === where && place.hard === hard).length))

    // 3. Check: there is always an easy one, a middling one and a hard one, and words for all thirty
    expect(PLACES).toHaveLength(30)
    expect(counts.flat().every(count => count >= 1)).toBe(true)
    expect(Object.keys(hidingWords).sort()).toEqual(PLACES.map(({ id }) => id).sort())
  })

  it('is harder for a clear egg, easier for a shiny one, and turns on the place for wood and glow', () => {
    // 1. Set up: a middling place in the open, a wooden one and a dark one
    const middling = ['tub', 'bench', 'letterbox']

    // 2. Do one thing: try one of each egg in all three
    const hard = Object.fromEntries(KINDS.map(kind => [kind, middling.map(place => howHard({ kind, place }))]))

    // 3. Check: wood hides among wood, and a glowing one gives itself away in the dark
    expect(hard).toEqual({ bright: [2, 2, 2], clear: [3, 3, 3], bouncy: [2, 2, 2], silk: [1, 1, 1], wood: [2, 3, 2], glow: [2, 2, 1] })
  })

  it('has places for a clear egg that nobody will ever find', () => {
    // 1. Set up: under the cat, which is hard already
    // 2. Do one thing: put one there that you can see straight through
    const under = { kind: 'clear', place: 'cat' } as const

    // 3. Check: nobody finds it, whoever looks down low this year
    expect(howHard(under)).toBe(4)
    expect(SEEDS.every(seed => foundIn(hunt(onDay(seed), [under])).every(count => count === 0))).toBe(true)
  })
})

describe('the three who look', () => {
  it('has each of them sure of somewhere different, and of somewhere else next year', () => {
    // 1. Set up: this year and next year, in forty villages
    const years = SEEDS.map(seed => [1, 2].map(year => seekersFor(onDay(seed, year)).map(({ where }) => where)))

    // 2. Do one thing: see who thinks the same as somebody else, or as they did last year
    const isDifferent = years.map(([now, next]) => new Set(now).size === 3 && now!.every((where, index) => where !== next![index]))

    // 3. Check: nobody does, and all of them can say where they would look
    expect(isDifferent.every(Boolean)).toBe(true)
    expect(Object.values(seekerWords).every(({ thinks }) => WHERES.every(where => thinks[where].length > 0))).toBe(true)
  })

  it('has Mrs Lall look until there is a way to Much Rattling, and Bea after that', () => {
    // 1. Set up: one village where the railcar runs and one where it does not
    const [before, after] = [onDay(3), onDay(3, 1, ['much-rattling-mended'])]

    // 2. Do one thing: ask who is looking
    const who = [before, after].map(save => seekersFor(save).map(seeker => seeker.who))

    // 3. Check: one of them changes, and looks in the same places
    expect(who).toEqual([['Wren', 'Mrs Lall', 'Kit'], ['Wren', 'Bea', 'Kit']])
    expect(seekersFor(before)[1]!.where).toBe(seekersFor(after)[1]!.where)
  })

  it('has everybody see an easy one, so whoever goes first has the lot', () => {
    // 1. Set up: every bright egg in plain sight, and only those
    const easy = PLACES.filter(({ hard }) => hard === 1).slice(0, 6).map(({ id }): HiddenEgg => ({ kind: 'bright', place: id }))

    // 2. Do one thing: let them look
    const found = SEEDS.map(seed => foundIn(hunt(onDay(seed), easy)))

    // 3. Check: Wren has five, there is one that nobody saw, and nobody else has any
    expect(found.every(counts => counts.join() === '5,0,0')).toBe(true)
  })

  it('has each of them find a hard one only where they think eggs are, and Kit not even then', () => {
    // 1. Set up: a well hidden egg where each of them would look, and the same eggs again for Kit alone
    const save = onDay(5)
    const [wren, second, kit] = seekersFor(save)
    const hardIn = (where: string) => PLACES.find(place => place.where === where && place.hard === 3)!.id
    const eggs = [wren!, second!, kit!].map(({ where }): HiddenEgg => ({ kind: 'bright', place: hardIn(where) }))

    // 2. Do one thing: let them look
    const { turns, left } = hunt(save, eggs)

    // 3. Check: one each for the first two, and Kit’s is still there
    expect(turns.map(({ finds }) => finds.map(({ place }) => place))).toEqual([[eggs[0]!.place], [eggs[1]!.place], []])
    expect(left.map(({ place }) => place)).toEqual([eggs[2]!.place])
  })

  it('has a bouncy egg go on to the next empty place while nobody is looking', () => {
    // 1. Set up: a bouncy one on the awning, with something on the cake plate next to it, in a year when Wren looks somewhere else
    const save = SEEDS.map(seed => onDay(seed)).find(one => seekersFor(one).every(({ where }) => where === 'low' || where === 'inside' || where === 'food') && seekersFor(one)[0]!.where !== 'food')!
    const eggs: HiddenEgg[] = [{ kind: 'bouncy', place: 'awning' }, { kind: 'clear', place: 'egg-box' }]

    // 2. Do one thing: let them look
    const { turns } = hunt(save, eggs)

    // 3. Check: Wren goes by it on the awning, and by the second turn it is with the cakes
    expect(turns[0]!.stops.map(({ place }) => place)).toContain('awning')
    expect(turns[1]!.stops.map(({ place }) => place)).toContain('cakes')
  })
})

describe('how it goes', () => {
  it('is best for anybody who listens to all three, whatever is in the box', () => {
    // 1. Set up: four years, in forty villages, with every box there is, hidden where each of them says they will look
    const hunts = SEEDS.flatMap(seed => [1, 2, 3, 4].flatMap(year => BOXES.map((brought) => {
      const save = onDay(seed, year, seed % 2 ? ['much-rattling-mended'] : [])
      return hunt(save, hiddenWell(save, brought))
    })))

    // 2. Do one thing: see how each of them went
    const went = hunts.map(one => howItWent(one).went)

    // 3. Check: all three found some, every time
    expect(went.every(one => one === 'everybody')).toBe(true)
  })

  it('is over in four minutes if they are all easy, and hardly gets going if they are all impossible', () => {
    // 1. Set up: the easiest places there are, and then the hardest, for clear eggs
    const easy = PLACES.toSorted((one, other) => one.hard - other.hard)
    const hard = PLACES.toSorted((one, other) => other.hard - one.hard).slice(0, 8).map(({ id }): HiddenEgg => ({ kind: 'clear', place: id }))

    // 2. Do one thing: let them look
    const went = SEEDS.map(seed => [howItWent(hunt(onDay(seed), allIn(easy))).went, howItWent(hunt(onDay(seed), hard)).went])

    // 3. Check: one of them has nearly all the easy ones, and nobody has any of the others
    expect(went.every(([one, other]) => one === 'one' && other === 'june')).toBe(true)
  })

  it('calls it hardly any when there are three between the lot of them, and not when there are four', () => {
    // 1. Set up: a few in plain sight, which whoever goes first will have, and seven where nobody will ever look
    const hopeless = PLACES.filter(({ hard }) => hard === 3).slice(0, 7).map(({ id }): HiddenEgg => ({ kind: 'clear', place: id }))
    const inSight = (count: number) => PLACES.filter(({ hard }) => hard === 1).slice(0, count).map(({ id }): HiddenEgg => ({ kind: 'bright', place: id }))

    // 2. Do one thing: let them look, with three of those and with four
    const [three, four] = [3, 4].map(count => howItWent(hunt(onDay(4), [...inSight(count), ...hopeless])))

    // 3. Check: three is a glove and a snail, and four is a jumper with eggs in it
    expect(three).toMatchObject({ went: 'june', place: 3 })
    expect(four).toMatchObject({ went: 'one', place: 4 })
  })

  it('always leaves one for next year, however easy they were', () => {
    // 1. Set up: every way of hiding them there has been so far, and one egg on a doorstep
    const save = onDay(9)
    const ways = [allIn(PLACES), allIn(PLACES.toSorted((one, other) => one.hard - other.hard)), hiddenWell(save, 'eggs-bouncy'), [{ kind: 'silk', place: 'doorstep' } as const]]

    // 2. Do one thing: let them look
    const hunts = ways.map(way => hunt(save, way))

    // 3. Check: there is always at least one, and what was found and what was not is everything that was hidden
    expect(hunts.every(({ left }) => left.length > 0)).toBe(true)
    expect(hunts.map(one => howItWent(one).place + one.left.length)).toEqual(ways.map(way => way.length))
  })

  it('shows you no more than three of what each found, and one or two they missed', () => {
    // 1. Set up: a hunt where Wren finds nearly everything
    const save = onDay(9)
    const easy = allIn(PLACES.toSorted((one, other) => one.hard - other.hard))

    // 2. Do one thing: look at what there is to watch
    const { turns } = hunt(save, easy)

    // 3. Check: five stops at the most, and at least one that somebody walks straight past
    expect(turns.every(({ stops }) => stops.length <= 5 && stops.filter(({ isFound }) => isFound).length <= 3)).toBe(true)
    expect(turns.every(({ stops }) => stops.some(({ isFound }) => !isFound))).toBe(true)
  })
})

describe('the one that is left', () => {
  it('is the hardest of them, when there are a few that nobody found', () => {
    // 1. Set up: two that nobody will ever see, at the far end of the street, and one easy one before them
    const save = onDay(4)
    const eggs: HiddenEgg[] = [{ kind: 'bright', place: 'lamp' }, { kind: 'clear', place: 'telescope' }, { kind: 'clear', place: 'fitz-hat' }, { kind: 'bright', place: seekersFor(save)[0]!.where === 'food' ? 'tulips' : 'egg-box' }]

    // 2. Do one thing: let them look
    const { left } = hunt(save, eggs)

    // 3. Check: the first of what is left is as hard as it gets, and the others are no harder
    expect(left.length).toBeGreaterThan(1)
    expect(howHard(left[0]!)).toBe(4)
    expect(left.map(howHard)).toEqual(left.map(howHard).toSorted((one, other) => other - one))
  })

  it('has its place to itself: a bouncy one goes on past it', () => {
    // 1. Set up: last year’s in with the cakes, and a bouncy one on the awning before it, in a year when Wren goes by both
    const save = SEEDS.map(seed => onDay(seed)).find(one => !['high', 'food'].includes(seekersFor(one)[0]!.where))!
    const old: HiddenEgg = { kind: 'clear', place: 'cakes' }

    // 2. Do one thing: let them look
    const { turns } = hunt(save, [{ kind: 'bouncy', place: 'awning' }], old)

    // 3. Check: by the second turn it is on the sign, and not on top of last year’s
    expect(turns[1]!.out.map(({ place }) => place)).toEqual(['cup-sign'])
  })

  it('is still out there next year, and the last to look falls over it', () => {
    // 1. Set up: a hunt that is over, and the same Saturday a year on
    const save = onDay(4)
    const done = finishBigDay(village, bigDaySoFar(save, 'egg-hunt', howItWent(hunt(save, allIn(PLACES)))), 'egg-hunt', howItWent(hunt(save, allIn(PLACES))))
    const next = { ...done, day: DAY + YEAR, minute: 660 }

    // 2. Do one thing: look for the one that was left
    const old = stillOut(next)

    // 3. Check: it is the hardest of the ones nobody found, and it is in this year’s hunt without counting as one of the twelve
    expect(old).toEqual(hunt(save, allIn(PLACES)).left[0])
    expect(hunt(next, [{ kind: 'bright', place: 'cat' }], old).old).toEqual(old)
    expect(howItWent(hunt(next, [{ kind: 'bright', place: 'cat' }], old)).place).toBeLessThanOrEqual(1)
  })

  it('is nowhere for somebody who has never hidden one, or is still hiding them', () => {
    // 1. Set up: a new village, and one half way through the hiding
    const save = onDay(4)
    const half = bigDaySoFar(save, 'egg-hunt', howItWent(hunt(save, [{ kind: 'bright', place: 'cat' }])))

    // 2. Do one thing: look for it
    // 3. Check: nothing to see in either
    expect([stillOut(save), stillOut(half)]).toEqual([null, null])
  })
})
