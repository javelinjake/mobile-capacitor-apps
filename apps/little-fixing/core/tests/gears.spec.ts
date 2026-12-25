import type { Board, Cog } from '../src/bench/boards'
import type { GearsMove } from '../src/bench/gears'
import { describe, expect, it } from 'vitest'
import { solve } from '../src/bench/board-maker'
import { boards } from '../src/bench/boards'
import { gears, inTheTray, inTheWay, onThePegs, pegsToUse, turnIt } from '../src/bench/gears'
import { village } from '../src/rules/village'
import { atTheBench, playing } from './bench-start'

const roller = boards['belt-roller']!
const every = Object.values(boards)
const puts = (cogs: Cog[]): GearsMove[] => cogs.map(({ across, down, size }) => ({ kind: 'put', peg: { across, down }, size }))
const turned = (board: Board, cogs: Cog[]) => playing(gears.move, onThePegs(board), [...puts(cogs), { kind: 'turn' }])
const settled = (board: Board, cogs: Cog[]) => gears.result(gears.move(turned(board, cogs), { kind: 'done' }))
const cog = (across: number, down: number, size: number): Cog => ({ across, down, size })

/** A gear of 2, one of 1 and one of 3 that all touch each other. */
const ring: Board = { id: 'ring', handle: 'the handle', thing: 'the bell', turns: cog(1, 1, 2), must: cog(9, 5, 1), way: 'same', pegs: [{ across: 4, down: 1 }, { across: 4, down: 5 }], tray: [1, 3], answer: [] }

describe('things that move', () => {
  it('turn the one beside them the other way, so the right row of gears is neat', () => {
    // 1. Set up: the belt roller with its answer on the pegs
    const { going, stuck, goes } = turned(roller, roller.answer).turned!

    // 2. Do one thing: settle for it
    const result = settled(roller, roller.answer)

    // 3. Check: each goes the other way from the last, nothing sticks, and it is neat
    expect(going.map(({ way }) => way)).toEqual(['clockwise', 'anticlockwise', 'clockwise', 'anticlockwise'])
    expect(going.map(({ after }) => after)).toEqual([0, 1, 2, 3])
    expect([stuck, goes, result]).toEqual([null, 'right', 'neat'])
  })

  it('may go backwards, and that is fine', () => {
    // 1. Set up: one gear between the two where there should be two
    const [backwards] = solve(roller).backwards

    // 2. Do one thing: turn it, and leave it like that
    const [after, result] = [turned(roller, backwards!), settled(roller, backwards!)]

    // 3. Check: it goes, the wrong way round, and it still counts
    expect(after.turned!.goes).toBe('backwards')
    expect(result).toBe('fine')
  })

  it('will not go on when they are too close, and says which is in the way', () => {
    // 1. Set up: an empty board, and a big gear for the peg that is three squares from the first
    const start = onThePegs(roller)
    const tooBig = cog(4, 3, 3)

    // 2. Do one thing: try it there
    const after = gears.move(start, puts([tooBig])[0]!)

    // 3. Check: the very same board, and it is the first gear that is in the way
    expect(after).toBe(start)
    expect(inTheWay(start, tooBig)).toEqual(roller.turns)
  })

  it('jam three in a ring, and it points at one of the three', () => {
    // 1. Set up: a small one and a big one that both touch the first, and each other
    const both = [cog(4, 1, 1), cog(4, 5, 3)]

    // 2. Do one thing: turn it
    const after = turned(ring, both)

    // 3. Check: nothing is settled by it, and the one that sticks is one of the three
    expect(after.turned!.goes).toBe('still')
    expect([ring.turns, ...both]).toContainEqual(after.turned!.stuck)
    expect(gears.move(after, { kind: 'done' })).toBe(after)
  })

  it('stay still when nothing reaches them', () => {
    // 1. Set up: the first half of the answer and no more
    const half = turned(roller, roller.answer.slice(0, 1))

    // 2. Do one thing: say that will do
    const after = gears.move(half, { kind: 'done' })

    // 3. Check: two gears go round, the roller is not one of them, and you are not finished
    expect(half.turned).toMatchObject({ stuck: null, goes: 'still' })
    expect(half.turned!.going).toHaveLength(2)
    expect(after).toBe(half)
  })

  it('come out of the tray and go back in it', () => {
    // 1. Set up: a gear of size 2 on a peg
    const peg = { across: 2, down: 5 }
    const one = gears.move(onThePegs(roller), { kind: 'put', peg, size: 2 })

    // 2. Do one thing: put a small one there in its place, and then take that off
    const swapped = gears.move(one, { kind: 'put', peg, size: 1 })
    const empty = gears.move(swapped, { kind: 'take', peg })

    // 3. Check: nothing is ever lost, and there is no second gear of size 2 to put on
    expect([one, swapped, empty].map(inTheTray)).toEqual([[1, 3, 3], [2, 3, 3], [1, 2, 3, 3]])
    expect(gears.move(one, { kind: 'put', peg: { across: 5, down: 1 }, size: 2 })).toBe(one)
  })

  it('forget how it went as soon as a gear moves', () => {
    // 1. Set up: a board that has just been turned
    const after = turned(roller, roller.answer)

    // 2. Do one thing: take one off
    const less = gears.move(after, { kind: 'take', peg: roller.answer[0]! })

    // 3. Check: it has to be turned again before you can be done
    expect(less.turned).toBeNull()
    expect(gears.move(less, { kind: 'done' })).toBe(less)
  })
})

describe('“Show me one”', () => {
  it('gets you to one that works on every board, from nothing or from a muddle, and is never neat', () => {
    // 1. Set up: every board, empty, and with a row on it that goes backwards
    const starts = every.flatMap(board => [onThePegs(board), playing(gears.move, onThePegs(board), puts(solve(board).backwards[0]!))])

    // 2. Do one thing: ask to be shown one as many times as there are gears in the answer, and turn it
    const shown = starts.map(start => playing(gears.move, start, [...pegsToUse(start.board).map((): GearsMove => ({ kind: 'show' })), { kind: 'turn' }, { kind: 'done' }]))

    // 3. Check: the right answer and nothing else, turning the right way, and fine
    expect(shown.map(({ on, board }) => turnIt(board, on).goes)).toEqual(shown.map(() => 'right'))
    expect(shown.map(({ on }) => on.length)).toEqual(shown.map(({ board }) => board.answer.length))
    expect(shown.map(gears.result)).toEqual(shown.map(() => 'fine'))
  })

  it('does nothing when they are all on already, so it costs you nothing', () => {
    // 1. Set up: somebody who has done it on their own
    const done = turned(roller, roller.answer)

    // 2. Do one thing: ask to be shown one
    const after = gears.move(done, { kind: 'show' })

    // 3. Check: the very same board, and still neat
    expect(after).toBe(done)
    expect(gears.result(gears.move(after, { kind: 'done' }))).toBe('neat')
  })
})

describe('the usual way with gears', () => {
  it('is neat in one press, for both repairs that use them', () => {
    // 1. Set up: the two repairs with a board of pegs
    const repairs = village.parts.filter(part => part.gears).map(({ id }) => id)

    // 2. Do one thing: press “The usual way”, even after being shown one
    const after = repairs.map(id => playing(gears.move, gears.begin(atTheBench(id)), [{ kind: 'show' }, { kind: 'usual' }]))

    // 3. Check: both are neat, and turning
    expect(repairs).toEqual(['belt-roller', 'dome-wheel'])
    expect(after.map(gears.result)).toEqual(['neat', 'neat'])
    expect(after.map(state => state.turned!.goes)).toEqual(['right', 'right'])
  })
})
