import { describe, expect, it } from 'vitest'
import { longTableGame } from '../src'

const { addRing, asBookmark, besideIt, fromBookmark, heightOf, isAtRest, isLevel, letGo, longTableFor, MOST_UNDER_ONE, NO_RINGS, pour, RINGS, ringsLeft, rollOn, TABLES_IN_A_ROW, takeRing, TICKS_A_SECOND, topsOf, whereItStops } = longTableGame

/** The row in a hundred villages, this year and next. */
const rows = Array.from({ length: 100 }, (_, seed) => [13, 97].map(day => longTableFor({ seed: seed + 1, day }))).flat()
/** Everything under it that it needs. */
const levelled = (needs: readonly number[]) => needs.reduce((rings, need, at) => Array.from({ length: need }).reduce<readonly number[]>(under => addRing(under, at), rings), NO_RINGS)

describe('the row of eight tables', () => {
  it('can always be levelled with the rings there are, and with no more than will go under one', () => {
    // 1. Set up: two hundred rows
    const needs = rows.map(row => row.needs)

    // 2. Do one thing: put under each what it needs, one ring at a time
    const done = rows.map(row => ({ rings: levelled(row.needs), row }))

    // 3. Check: every one of them comes out level, out of the same twelve
    expect(done.filter(({ row, rings }) => !isLevel(topsOf(row, rings)))).toEqual([])
    expect(done.filter(({ rings }) => ringsLeft(rings) < 0)).toEqual([])
    expect(Math.max(...needs.flat())).toBeLessThanOrEqual(MOST_UNDER_ONE)
  })

  it('has no two tables the same height, never starts level, and is another row the next year', () => {
    // 1. Set up: one row for each village, and the one a year later
    const [first, second] = [rows[0]!, rows[1]!]

    // 2. Do one thing: measure them all
    const heights = rows.map(row => new Set(row.tables.map((_, at) => heightOf(row, at).toFixed(3))).size)

    // 3. Check: eight heights each time, always something to do, and never last year’s
    expect(new Set(heights)).toEqual(new Set([TABLES_IN_A_ROW]))
    expect(rows.filter(row => isLevel(topsOf(row, NO_RINGS)))).toEqual([])
    expect(second).not.toEqual(first)
  })

  it('only takes a ring when there is one, and only gives one back that is there', () => {
    // 1. Set up: four under each of the first three tables, which is all of them
    const full = levelled([4, 4, 4, 0, 0, 0, 0, 0])

    // 2. Do one thing: try one more under a full table and under an empty one, and take one from an empty one
    const tries = [addRing(full, 0), addRing(full, 5), takeRing(full, 5)]

    // 3. Check: nothing at all happens to any of them, and taking a real one gives it back
    expect(ringsLeft(NO_RINGS)).toBe(RINGS)
    expect(ringsLeft(full)).toBe(0)
    for (const after of tries)
      expect(after).toBe(full)
    expect(ringsLeft(takeRing(full, 0))).toBe(1)
  })

  it('can be kept as a word and read back, and is no rings at all if the word could not be them', () => {
    // 1. Set up: a row half done, and words nobody could have left it as
    const half = levelled([1, 2, 0, 0, 3, 4, 0, 0])
    const wrong = [undefined, '', '12', '12003400x', 'abcdefgh', '50000000', '44440000', '1200-400']

    // 2. Do one thing: keep it and read it back, and read each of the others
    const [read, ...misread] = [asBookmark(half), ...wrong].map(fromBookmark)

    // 3. Check: the same rings, and otherwise a fresh start
    expect(read).toEqual(half)
    for (const rings of misread)
      expect(rings).toBe(NO_RINGS)
  })

  it('says what is beside a table for somebody who cannot see it', () => {
    // 1. Set up: up, down and level
    const tops = [0, -2, -2, 1]

    // 2. Do one thing: ask at each end and in the middle
    const said = [0, 1, 2, 3].map(at => besideIt(tops, at))

    // 3. Check: from where you are standing
    expect(said).toEqual([{ left: null, right: 'lower' }, { left: 'higher', right: 'level' }, { left: 'level', right: 'higher' }, { left: 'lower', right: null }])
  })
})

describe('the marble', () => {
  it('stays where it is put on a level table, and runs to somewhere lower on any other', () => {
    // 1. Set up: every row as it comes, and the same rows levelled
    const asTheyAre = rows.map(row => topsOf(row, NO_RINGS))
    const level = rows.map(row => topsOf(row, levelled(row.needs)))

    // 2. Do one thing: let it go on every table of each
    const runs = asTheyAre.flatMap(tops => tops.map((top, at) => ({ top, tops, at, to: whereItStops(tops, at).at })))
    const stays = level.flatMap(tops => tops.map((_, at) => whereItStops(tops, at).at === at))

    // 3. Check: it never climbs, it never sits still beside something lower, and on the level it never moves
    expect(runs.filter(({ top, tops, to }) => tops[Math.round(to)]! > top)).toEqual([])
    expect(runs.filter(({ top, tops, at, to }) => to === at && [tops[at - 1], tops[at + 1]].some(beside => beside !== undefined && beside < top))).toEqual([])
    expect(stays.every(Boolean)).toBe(true)
  })

  it('stops in the same place however often the screen is drawn, and within six seconds', () => {
    // 1. Set up: a row, and two phones, one of them three times as quick as the other
    const tops = topsOf(rows[4]!, NO_RINGS)
    const watched = (ticks: number, from: number) => {
      let [marble, frames] = [letGo(from), 0]
      while (!isAtRest(tops, marble) && frames < 6 * TICKS_A_SECOND) {
        marble = rollOn(tops, marble, ticks)
        frames += ticks
      }
      return marble
    }

    // 2. Do one thing: watch it from every table on both
    const stops = tops.map((_, from) => [watched(1, from), watched(3, from), whereItStops(tops, from)])

    // 3. Check: it is over in time, and all three ways agree
    for (const [quick, slow, atOnce] of stops) {
      expect(isAtRest(tops, quick!)).toBe(true)
      expect(quick).toEqual(atOnce)
      expect(slow).toEqual(atOnce)
    }
  })
})

describe('the gravy', () => {
  it.each([
    ['goes all the way along a level row', [0, 0, 0, 0], { at: 3, isOver: false }],
    ['stops before the first climb', [0, -1, -1, 0], { at: 2, isOver: false }],
    ['goes over the end when it is downhill all the way', [0, 0, -1, -1], { at: 3, isOver: true }],
    ['stops at Mags when the very next table is higher', [-1, 0, 0, 0], { at: 0, isOver: false }],
  ])('%s', (_, tops, expected) => {
    // 1. Set up: a short row
    // 2. Do one thing: let go of the jug
    const poured = pour(tops)

    // 3. Check: that is where it ends up
    expect(poured).toEqual(expected)
  })
})
