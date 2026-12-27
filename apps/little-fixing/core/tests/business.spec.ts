import type { Kind } from '../src/simulate'
import { describe, expect, it } from 'vitest'
import { houseParts } from '../src/rules/house'
import { village } from '../src/rules/village'
import { BEFORE_BOXES, BUYS_AND_FILLS, BUYS_EVERY_PRINTER, FILL_IT_FOR_ME, IGNORES_BOXES, KINDS, LAYS_AS_IT_COMES, moneyTable, NEAR_ENOUGH, roughWalks, simulate, STANDS_IDLE, workingTable } from '../src/simulate'

const walk = roughWalks(village)
const everything = KINDS[0] as Kind
const total = (earned: readonly number[]) => earned.reduce((sum, money) => sum + money, 0)

describe('a business of boxes and plates', () => {
  it('gets everybody to the end in time, however they go about boxes, and even if they never print one', () => {
    // 1. Set up: four people who do every repair, and lay boxes out as they come, press “Fill it for me”, buy every printer, or leave boxes alone
    const kinds = [LAYS_AS_IT_COMES, FILL_IT_FOR_ME, BUYS_EVERY_PRINTER, IGNORES_BOXES]

    // 2. Do one thing: play two villages of each
    const summaries = kinds.map(kind => simulate(village, walk, kind, 2))

    // 3. Check: the light comes back in all of them with all 60 in and the rest of your house done, every place is within three days of its month, and nobody has two mornings with nothing on
    expect(summaries.map(({ finished, parts }) => [finished, parts])).toEqual(kinds.map(() => [2, 60 + houseParts(village).length]))
    expect(summaries.filter(({ offMonth }) => offMonth.days > NEAR_ENOUGH).map(({ kind }) => kind.name)).toEqual([])
    expect(summaries.filter(({ emptyMornings }) => emptyMornings > 2).map(({ kind }) => kind.name)).toEqual([])
  })

  it('has something to do for every printer a place has room for', () => {
    // 1. Set up: somebody who stops at bay two, somebody who takes bay three as well and fills every space the day they can pay for it, and the same leaving it to “Fill it for me”
    const kinds = [everything, BUYS_EVERY_PRINTER, BUYS_AND_FILLS]

    // 2. Do one thing: play three villages of each
    const [toBayTwo, toBayThree, filling] = kinds.map(kind => simulate(village, walk, kind, 3).working)

    // 3. Check: every place they work in is full, and every printer has something on at least one day in eight. The bays are bought together, so nobody stops in the first
    const all = [toBayTwo!, toBayThree!, filling!].flatMap(working => Object.entries(working))
    expect([toBayTwo!, toBayThree!, filling!].map(working => Object.keys(working).at(-1))).toEqual(['works-2', 'works-3', 'works-3'])
    expect(all.map(([, shares]) => shares.length)).toEqual(all.map(([id]) => village.places.find(place => place.id === id)!.printers))
    const last = toBayThree!['works-3']!.pop()!
    expect(all.filter(([, shares]) => shares.some(share => share < STANDS_IDLE))).toEqual([])
    // The very last is there for somebody with more plates than that. Whoever packs them tight seldom gets to it, and whoever does not has it on one day in four.
    expect(last).toBeGreaterThan(0.1)
    expect(filling!['works-3']!.at(-1)).toBeGreaterThanOrEqual(1 / 4)
  })

  it('brings money in about as fast as it did when printers made one thing at a time, for as long as there is a place left to buy', () => {
    // 1. Set up: somebody who does everything, and what they used to earn by the end of August
    const before = total(BEFORE_BOXES.slice(0, 4))

    // 2. Do one thing: play four villages
    const { earned } = simulate(village, walk, everything, 4)

    // 3. Check: within a fifth of it
    expect(Math.abs(total(earned.slice(0, 4)) / before - 1)).toBeLessThan(0.2)
  })

  it('pays somebody who has it filled for them as well as anybody', () => {
    // 1. Set up: somebody who lays every plate out by hand, and somebody who presses the button
    const kinds = [everything, FILL_IT_FOR_ME]

    // 2. Do one thing: play three villages of each
    const [byHand, filled] = kinds.map(kind => total(simulate(village, walk, kind, 3).earned))

    // 3. Check: within a tenth of each other, because it is how many boxes come that says how much there is to earn
    expect(Math.abs(filled! / byHand! - 1)).toBeLessThan(0.1)
  })
})

describe('the tables about business', () => {
  it('have a row for each kind of player, with every printer and every month', () => {
    // 1. Set up: one game
    const summary = simulate(village, walk, everything, 1)

    // 2. Do one thing: print both
    const [printers, money] = [workingTable(village, [summary]), moneyTable([summary])].map(table => table.split('\n'))

    // 3. Check: how many printers each place holds over how busy they were, and pounds under the months, with what it used to be
    expect(printers![0]).toMatch(/garage, 3.*shop, 4/i)
    expect(printers![1]).toMatch(/^Does everything +\d+%/)
    expect(money![0]).toMatch(/May +June +July/)
    expect(money!.at(-1)).toContain(`£${total(BEFORE_BOXES)}`)
  })
})
