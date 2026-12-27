import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { bestAnswers, bestWays, dateOn, dayOf, hasDone, isAPuzzle, leftInTheTin, puzzleDone, puzzleFor, puzzlesDone, SPARE } from '../src/daily'
import { decodeSave, newSave } from '../src/rules/save'
import { closeStall } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { afterTheLight } from './other-light-player'

const FIRST = dayOf('2026-12-25')!
const doneOn = (save: Save, ...dates: string[]) => dates.reduce((after, date) => puzzleDone(village, after, date), save)
/** This many dates, one after another. */
const inARow = (many: number) => Array.from({ length: many }, (_, index) => dateOn(FIRST + index))

describe('a date', () => {
  it.each([
    ['2026-12-31', '2027-01-01', 'a new year'],
    ['2028-02-28', '2028-02-29', 'a leap year'],
    ['2028-02-29', '2028-03-01', 'the end of a leap day'],
    ['2027-02-28', '2027-03-01', 'an ordinary February'],
    ['2100-02-28', '2100-03-01', 'a hundredth year, which has no leap day'],
  ])('goes from %s to %s, over %s', (before, after) => {
    // 1. Set up: which day the first of them is
    const day = dayOf(before)!

    // 2. Do one thing: go on to the next
    const next = dateOn(day + 1)

    // 3. Check: it is the other, and it counts back the same way
    expect(next).toBe(after)
    expect(dayOf(after)).toBe(day + 1)
  })

  it.each(['', 'yesterday', '2027-02-29', '2027-13-01', '2027-1-1', '2027-00-10'])('is not “%s”, so there is no puzzle for it', (words) => {
    // 1. Set up: a village where the tin has come
    const save = afterTheLight(50, 1)

    // 2. Do one thing: ask for that puzzle, and say it is done
    const [puzzle, after] = [puzzleFor(words), puzzleDone(village, save, words)]

    // 3. Check: there is none, and nothing has changed
    expect(puzzle).toBeNull()
    expect(after).toBe(save)
  })
})

describe('the puzzle of the day', () => {
  it('is the same for two phones on the same date, and different the day after', () => {
    // 1. Set up: a year of dates
    const dates = inARow(365)

    // 2. Do one thing: make each of them twice
    const [one, other] = [dates.map(puzzleFor), dates.map(puzzleFor)]

    // 3. Check: both phones have the same, and nobody gets the same one two days running
    expect(one).toEqual(other)
    const { date: _, ...first } = one[0]!
    expect(first).not.toEqual({ ...one[1], date: undefined })
    expect(one.filter((puzzle, day) => day > 0 && puzzle!.kind === one[day - 1]!.kind)).toEqual([])
    expect(new Set(one.slice(0, 3).map(puzzle => puzzle!.kind)).size).toBe(3)
  })

  // Forty dates to a test, so that none of them is slow and one that goes wrong says roughly when.
  it.each(Array.from({ length: 10 }, (_, index) => index * 40))('has exactly one best answer on each of the 40 dates from day %i', (from) => {
    // 1. Set up: forty of the four hundred dates
    const dates = Array.from({ length: 40 }, (_, index) => dateOn(FIRST + from + index))

    // 2. Do one thing: count the best answers of each
    const wrong = dates.filter(date => bestAnswers(puzzleFor(date)!) !== 1)

    // 3. Check: there is one, every time
    expect(wrong).toEqual([])
  })
})

describe('the plate kept for a seed that never comes', () => {
  it('is a puzzle like the rest', () => {
    // 1. Set up: the spare one
    const { size, blocks } = SPARE

    // 2. Do one thing: find every best way to pack it
    const ways = bestWays(size, blocks)

    // 3. Check: there is one, and filling it without thinking does not find it
    expect(ways).toHaveLength(1)
    expect(isAPuzzle(SPARE)).toBe(true)
  })
})

describe('doing it', () => {
  it('counts every one you have ever done, and says nothing about the ones you missed', () => {
    // 1. Set up: a village where the tin has come
    const save = afterTheLight(50, 1)

    // 2. Do one thing: do three, weeks apart
    const after = doneOn(save, '2026-12-25', '2027-01-20', '2027-03-02')

    // 3. Check: that is three, each of them is done, and one in between is still there to do
    expect(puzzlesDone(after)).toBe(3)
    expect(['2026-12-25', '2027-01-20', '2027-03-02', '2027-01-19'].map(date => hasDone(after, date))).toEqual([true, true, true, false])
  })

  it('cannot earn the same day twice on a phone whose date is turned back, and loses nothing by it', () => {
    // 1. Set up: ten days done, the tenth of which left a finish, and one of them missed
    const [missed, ...dates] = inARow(11)
    const save = doneOn(afterTheLight(50, 1), ...dates)

    // 2. Do one thing: turn the phone back and do every one of them again
    const again = doneOn(save, ...dates)

    // 3. Check: the very same village, and the one that was missed can still be done
    expect(again).toBe(save)
    expect(puzzlesDone(doneOn(again, missed!))).toBe(11)
  })

  it('leaves a finish every tenth time, and a tin for the stall as well every thirtieth', () => {
    // 1. Set up: a village where the tin has come
    const save = afterTheLight(50, 1)

    // 2. Do one thing: do thirty
    const after = doneOn(save, ...inARow(30))

    // 3. Check: one of each finish, one tin, and nothing on any other day
    const spool = village.rules.finishes.printsInASpool
    expect(after.finishes).toEqual({ ...save.finishes, silk: spool, wood: spool, glow: spool })
    expect(after.stock).toEqual({ 'odd-tin': 1 })
    expect(Array.from({ length: 31 }, (_, count) => count).filter(count => Object.keys(leftInTheTin(count)).length > 0)).toEqual([10, 20, 30])
  })

  it('sells the tin on the stall like anything else', () => {
    // 1. Set up: a Saturday evening after the light, with one tin in the box and nobody stopping to talk
    const save = afterTheLight(50, 6 + (7 - (50 % 7)), { stock: { 'odd-tin': 1 }, minute: 1100 })

    // 2. Do one thing: close the stall with it sold
    const after = closeStall(village, save, { talkers: [], quietly: ['odd-tin'] }, [])

    // 3. Check: the box is empty and it is paid for
    expect(after.stock).toEqual({})
    expect(after.cash).toBeGreaterThan(save.cash)
  })

  it('has nothing to do with anything until the morning after the light', () => {
    // 1. Set up: a first morning, and the night the light comes back
    const [first, night] = [newSave(1), afterTheLight(50, 0)]

    // 2. Do one thing: do the puzzle on each
    const after = [first, night].map(save => doneOn(save, '2026-12-25'))

    // 3. Check: nothing has happened on either
    expect(after[0]).toBe(first)
    expect(after[1]).toBe(night)
  })

  it('opens a village stored before anybody could do one', () => {
    // 1. Set up: a save with the date that used to be there
    const stored = { ...afterTheLight(50, 1), daily: { date: '', count: 0 } }

    // 2. Do one thing: read it
    const read = decodeSave(village, JSON.stringify(stored))

    // 3. Check: it opens, with none done
    expect(read.ok && read.value.daily).toEqual({ count: 0, done: [] })
  })
})
