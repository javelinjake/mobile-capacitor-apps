import type { Puzzle } from '@ld/little-fixing-core'
import { dateOn, dayOf, everDone, hasDone, puzzleFor, THERE, underThePuzzle, wordsFor, wrongAloud } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

/** Three days together, so there is one of each. */
const PUZZLES = ['2027-03-01', '2027-03-02', '2027-03-03'].map(date => puzzleFor(date)!)
const theDateOf = (kind: Puzzle['kind']) => PUZZLES.find(puzzle => puzzle.kind === kind)!.date
/** Another drawing three days on, so there is one of either kind. */
const DRAWINGS = ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06'].map(date => puzzleFor(date)!).filter(puzzle => puzzle.kind === 'drawing')
const BEFORE = dayOf('2027-01-01')!

beforeEach(() => {
  standInCanvas()
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The tin, with the lid off at noon on that date, by somebody who has done this many. */
function openTin(date: string, before = 0) {
  vi.setSystemTime(new Date(`${date}T12:00:00Z`))
  const page = openPage({ kind: 'daily' }, { save: winterSave([], { daily: { count: before, done: before > 0 ? [[BEFORE - before + 1, BEFORE]] : [] } }) })
  act(() => void vi.advanceTimersByTime(100))
  return page
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const theButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })

/** From one square to the same one, the way a keyboard does it. */
function pressTwice(square: Element) {
  fireEvent.click(square)
  fireEvent.click(square)
}

/** One piece after another put on for you, until it can be handed in. */
function beShown() {
  for (let times = 0; times < 12 && screen.queryByRole('button', { name: 'Show me one' }); times++)
    press('Show me one')
}

describe('the puzzle tin', () => {
  it.each(['plate', 'gears', 'drawing'] as const)('has the one for the date in it, and it can’t be handed in until it is right: %s', (kind) => {
    // 1. Set up: a date with that kind
    const date = theDateOf(kind)

    // 2. Do one thing: open the tin
    const { shown } = openTin(date)

    // 3. Check: it is that puzzle, nothing done, and there is a way out of it
    screen.getByRole('dialog', { name: wordsFor(puzzleFor(date)!).title })
    expect(theButton(kind === 'plate' ? 'All of them, first' : 'That’ll do').disabled).toBe(true)
    expect(hasDone(shown().save, date)).toBe(false)
    press('Not now')
    expect(shown().page).toBeNull()
  })

  it.each([
    { before: 11, under: [] },
    { before: 29, under: underThePuzzle({ finish: 'glow', hasTin: true }) },
  ])('says how many you have ever done, and what was under it: $before before today', ({ before, under }) => {
    // 1. Set up: a plate, with every piece where it goes
    const date = theDateOf('plate')
    const { shown } = openTin(date, before)
    beShown()

    // 2. Do one thing: hand it in
    press('That’ll do')

    // 3. Check: one more than there were, on the page and in the save, and only that number
    const said = screen.getByRole('status').textContent!
    expect(said).toContain(everDone(before + 1))
    expect(under.filter(words => !said.includes(words))).toEqual([])
    expect(shown().save.daily.count).toBe(before + 1)
  })

  it.each(['a number', 'half'] as const)('takes a drawing with %s missing by the squares alone, and tells you how far off a wrong one is', (missing) => {
    // 1. Set up: one with all of it drawn, a row at a time, and one square too many
    const date = DRAWINGS.find(puzzle => (puzzle.drawing.clue.kind === 'half') === (missing === 'half'))!
    const { shown } = openTin(date.date)
    const square = (across: number, down: number) => document.querySelector(`[data-square="${across},${down}"]`)!
    const { rows } = date.drawing
    rows.forEach((row, down) => [...row].forEach((one, across) => {
      if (one === THERE && square(across, down).getAttribute('aria-selected') === 'false')
        pressTwice(square(across, down))
    }))
    const down = rows.findIndex((row, index) => row.includes('.') && square(row.indexOf('.'), index).getAttribute('aria-label')!.endsWith('empty'))
    const extra = square(rows[down]!.indexOf('.'), down)
    pressTwice(extra)

    // 2. Do one thing: hand it in like that, and then without that square
    press('That’ll do')
    const [said, before] = [screen.getByRole('status').textContent, shown().save.daily.count]
    pressTwice(extra)
    press('That’ll do')

    // 3. Check: it says that one is wrong and goes nowhere, and the right one is done with nothing else to press first
    expect(said).toBe(wrongAloud({ wrong: 1 }))
    expect([before, shown().save.daily.count]).toEqual([0, 1])
  })

  it('shows you what the gears do before it takes them', () => {
    // 1. Set up: every gear put on for you, and none of it turned
    const { shown } = openTin(theDateOf('gears'))
    for (let times = 0; times < 5; times++)
      press('Show me one')

    // 2. Do one thing: say that it will do, twice
    press('That’ll do')
    const before = shown().save.daily.count
    press('That’ll do')

    // 3. Check: the first time it only goes round, and the second it is done
    expect([before, shown().save.daily.count]).toEqual([0, 1])
  })

  it('does not undo it all when you press “Show me one” once more than there are pieces', () => {
    // 1. Set up: every piece of a plate put on for you
    openTin(theDateOf('plate'))
    beShown()

    // 2. Do one thing: press the same place again
    press('Start again')

    // 3. Check: it is all still there to be handed in
    expect(theButton('That’ll do').disabled).toBe(false)
  })

  it('finishes the one you began when midnight comes in the middle of it', () => {
    // 1. Set up: the tin is open, and then it is tomorrow
    const date = theDateOf('plate')
    const tomorrow = dateOn(dayOf(date)! + 1)
    const { shown } = openTin(date)
    vi.setSystemTime(new Date(`${tomorrow}T00:05:00Z`))
    beShown()

    // 2. Do one thing: hand it in
    press('That’ll do')

    // 3. Check: it is the one you began that is done, and tomorrow’s is still to do
    expect([date, tomorrow].map(day => hasDone(shown().save, day))).toEqual([true, false])
  })

  it('is as you left it when you say not now and come back', () => {
    // 1. Set up: a piece of a plate is on
    const date = theDateOf('plate')
    openTin(date)
    press('Show me one')
    const thePlate = () => screen.getByRole('group', { name: /^The plate/ }).innerHTML
    const before = thePlate()
    press('Not now')
    cleanup()

    // 2. Do one thing: open the tin again
    openTin(date)

    // 3. Check: everything is where it was
    expect(thePlate()).toBe(before)
  })

  it('has nothing to play once it has been done, and says there will be another', () => {
    // 1. Set up: a date that was done before, on a phone turned back to it
    const date = dateOn(BEFORE)

    // 2. Do one thing: open the tin
    const { shown } = openTin(date, 3)

    // 3. Check: how many, and only a way out
    screen.getByText(everDone(3))
    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Put the lid on'])
    expect(shown().save.daily.count).toBe(3)
  })
})
