import { describe, expect, it } from 'vitest'
import { hasOneAnswer, makeBoard, solve } from '../src/bench/board-maker'
import { boards } from '../src/bench/boards'
import { turnIt } from '../src/bench/gears'

const every = Object.values(boards)
/** Fifty thousandths of a second each. */
const QUICK_ENOUGH = 400 * 50

describe('the boards of pegs', () => {
  it('each have one right answer, no shorter one, and one that goes backwards', () => {
    // 1. Set up: the twelve in the plan, the shutter handle, and four that come in letters from away
    const names = every.map(({ id }) => id)

    // 2. Do one thing: solve them all again
    const solved = every.map(solve)

    // 3. Check: the only answer is the one that is written down, and there is a way to get it backwards
    expect(names).toHaveLength(17)
    expect(solved.map(({ right }) => right)).toEqual(every.map(({ answer }) => [answer]))
    expect(solved.every(({ backwards }) => backwards.length > 0)).toBe(true)
  })

  it('are solved the way they turn', () => {
    // 1. Set up: every row of gears the solver finds, and which way it says each goes
    const found = every.flatMap((board) => {
      const { right, backwards } = solve(board)
      return [...right.map(row => ({ board, row, goes: 'right' })), ...backwards.map(row => ({ board, row, goes: 'backwards' }))]
    })

    // 2. Do one thing: put each on the pegs and turn it
    const turned = found.map(({ board, row }) => turnIt(board, row).goes)

    // 3. Check: the page and the solver never disagree
    expect(turned).toEqual(found.map(({ goes }) => goes))
  })
})

describe('a new board', () => {
  it('always has one right answer, for four hundred seeds, and never takes long', { timeout: QUICK_ENOUGH }, () => {
    // 1. Set up: four hundred days
    const seeds = Array.from({ length: 400 }, (_, index) => index + 1)

    // 2. Do one thing: make a board for each
    const made = seeds.map(makeBoard)

    // 3. Check: one answer each, none borrowed from the village, no two alike, and rows of two, three and four gears among them
    expect(made.filter(board => !hasOneAnswer(board))).toEqual([])
    expect(made.map(({ id }) => id)).toEqual(seeds.map(seed => `made-${seed}`))
    expect(new Set(made.map(({ id: _, ...board }) => JSON.stringify(board))).size).toBe(400)
    expect([...new Set(made.map(({ answer }) => answer.length))].sort()).toEqual([2, 3, 4])
  })

  it('fits on the page: five or six pegs, and four or five gears in the tray', () => {
    // 1. Set up: a hundred of them
    const made = Array.from({ length: 100 }, (_, index) => makeBoard(1000 + index))

    // 2. Do one thing: count what is on each
    const counts = made.map(({ pegs, tray }) => ({ pegs: pegs.length, tray: tray.length }))

    // 3. Check: never fewer than makes a puzzle, and never more than there is room for
    expect(counts.filter(({ pegs, tray }) => pegs < 5 || pegs > 6 || tray < 4 || tray > 5)).toEqual([])
  })

  it('is the same for the same seed', () => {
    // 1. Set up: two phones and one date
    const seed = 20270104

    // 2. Do one thing: make it on both, and on one of them the day after
    const [here, there, tomorrow] = [makeBoard(seed), makeBoard(seed), makeBoard(seed + 1)]

    // 3. Check: the same today, and something else tomorrow
    expect(there).toEqual(here)
    expect(tomorrow.answer).not.toEqual(here.answer)
  })
})
