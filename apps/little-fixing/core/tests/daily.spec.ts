import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { besideThePlate, bestAnswers, bestWays, dateOn, dayOf, hasDone, isAPuzzle, leftInTheTin, puzzleDone, puzzleFor, puzzlesDone, SPARE, withOneRight } from '../src/daily'
import { handedIn } from '../src/play/daily'
import { decodeSave, newSave } from '../src/rules/save'
import { closeStall } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { IN_THE_LID, inTheLid, puzzleWords, wordsFor } from '../src/story/daily'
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

/** Two months of them. */
const TWO_MONTHS = inARow(60).map(date => puzzleFor(date)!)

describe('two months of them', () => {
  it('has no two the same, and never a board of gears that two would do for', () => {
    // 1. Set up: sixty puzzles without their dates, and the boards among them
    const bare = TWO_MONTHS.map(({ date: _, ...puzzle }) => JSON.stringify(puzzle, (key, value) => key === 'id' ? undefined : value))
    const boards = TWO_MONTHS.flatMap(puzzle => puzzle.kind === 'gears' ? [puzzle.board] : [])

    // 2. Do one thing: count the gears that each board takes
    const gears = boards.map(({ answer }) => answer.length)

    // 3. Check: sixty different puzzles, twenty boards, and three or four gears to each
    expect(new Set(bare).size).toBe(60)
    expect(gears).toHaveLength(20)
    expect([...new Set(gears)].sort()).toEqual([3, 4])
  })

  it('has a number missing one time and half of it missing the next, and says which on the lid', () => {
    // 1. Set up: the drawings among them
    const drawings = TWO_MONTHS.filter(puzzle => puzzle.kind === 'drawing')

    // 2. Do one thing: read the lids
    const lids = drawings.map(puzzle => wordsFor(puzzle).title)

    // 3. Check: turn and turn about, and each lid is right about what is under it
    expect(new Set(lids).size).toBe(2)
    expect(lids.filter((lid, index) => index > 0 && lid === lids[index - 1])).toEqual([])
    expect(drawings.map(puzzle => puzzle.kind === 'drawing' && puzzle.drawing.clue.kind === 'half')).toEqual(lids.map(lid => lid === puzzleWords.half.title))
  })
})

describe('the lid of the tin', () => {
  it('has something else written in it every day for a month', () => {
    // 1. Set up: as many dates in a row as there are things written, over the end of a year
    const dates = inARow(IN_THE_LID.length)

    // 2. Do one thing: read the lid on each
    const read = dates.map(inTheLid)

    // 3. Check: a month’s worth, and no two alike
    expect(new Set(read).size).toBe(IN_THE_LID.length)
    expect(read.length).toBeGreaterThanOrEqual(31)
  })
})

function aPlate() {
  const plate = TWO_MONTHS.find(puzzle => puzzle.kind === 'plate')
  if (plate?.kind !== 'plate')
    throw new Error('Two months without a plate')
  return plate
}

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

  it('keeps years of them in a few numbers, whichever order they are done in', () => {
    // 1. Set up: thirty dates in a row, the odd ones first
    const dates = inARow(30)
    const muddled = [...dates.filter((_, index) => index % 2 === 1), ...dates.filter((_, index) => index % 2 === 0)]

    // 2. Do one thing: do them all
    const after = doneOn(afterTheLight(50, 1), ...muddled)

    // 3. Check: only the first and the last are written down
    expect(after.daily).toEqual({ count: 30, done: [[FIRST, FIRST + 29]] })
  })

  it('takes nothing but the best answer', () => {
    // 1. Set up: a plate with everything still beside it, and the same one packed
    const { date, packing } = aPlate()
    const save = afterTheLight(50, 1)
    const beside = besideThePlate(packing)
    const packed = packing.blocks.reduce(state => withOneRight(state, packing), beside)

    // 2. Do one thing: hand in both
    const [early, right] = [beside, packed].map(work => handedIn(village, save, date, work).save)

    // 3. Check: the first changes nothing, and the second counts
    expect(early).toBe(save)
    expect(puzzlesDone(right!)).toBe(1)
  })

  it('makes room for the one that it shows you, by putting whatever is there back beside the plate', () => {
    // 1. Set up: the second piece on the plate, right on top of where the first one goes
    const { packing } = aPlate()
    const [first] = packing.answer
    const state = besideThePlate(packing)
    const inTheWay = { ...state, pieces: state.pieces.map((piece, index) => index === 1 ? { ...piece, at: { x: first!.x, y: first!.y } } : piece) }

    // 2. Do one thing: ask to be shown one
    const after = withOneRight(inTheWay, packing)

    // 3. Check: the first is where it goes, and the second is beside the plate
    expect(after.pieces.map(({ at }) => at).slice(0, 2)).toEqual([{ x: first!.x, y: first!.y }, null])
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
