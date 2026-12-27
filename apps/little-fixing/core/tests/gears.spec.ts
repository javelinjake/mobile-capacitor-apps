import type { Board, Cog } from '../src/bench/boards'
import type { GearsMove } from '../src/bench/gears'
import { describe, expect, it } from 'vitest'
import { solve } from '../src/bench/board-maker'
import { boards } from '../src/bench/boards'
import { gearsSkill, inTheTray, inTheWay, litPegs, onThePegs, roomBetween, turnIt } from '../src/bench/gears'
import { isFromAway } from '../src/rules/away'
import { everyPart } from '../src/rules/items'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { atTheBench, playing } from './bench-start'
import { fitted, saveWith } from './save-with'

const roller = boards['belt-roller']!
const every = Object.values(boards)
const puts = (cogs: Cog[]): GearsMove[] => cogs.map(({ across, down, size }) => ({ do: 'put', peg: { across, down }, size }))
const turned = (board: Board, cogs: Cog[]) => playing(gearsSkill.move, onThePegs(board), [...puts(cogs), { do: 'turn' }])
const settled = (board: Board, cogs: Cog[]) => gearsSkill.result(gearsSkill.move(turned(board, cogs), { do: 'settle' }))
const isSame = (one: Cog, other: Cog) => one.across === other.across && one.down === other.down && one.size === other.size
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

  it('may go backwards, which works and can be seen to', () => {
    // 1. Set up: one gear between the two where there should be two
    const [backwards] = solve(roller).backwards

    // 2. Do one thing: turn it, and leave it like that
    const [after, result] = [turned(roller, backwards!), settled(roller, backwards!)]

    // 3. Check: it goes, the wrong way round, and it still counts
    expect(after.turned!.goes).toBe('backwards')
    expect(result).toBe('backwards')
  })

  it('will not go on when they are too close, and says which is in the way', () => {
    // 1. Set up: an empty board, and a big gear for the peg that is three squares from the first
    const start = onThePegs(roller)
    const tooBig = cog(4, 3, 3)

    // 2. Do one thing: try it there
    const after = gearsSkill.move(start, puts([tooBig])[0]!)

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
    expect(gearsSkill.move(after, { do: 'settle' })).toBe(after)
  })

  it('stay still when nothing reaches them', () => {
    // 1. Set up: the first half of the answer and no more
    const half = turned(roller, roller.answer.slice(0, 1))

    // 2. Do one thing: say that will do
    const after = gearsSkill.move(half, { do: 'settle' })

    // 3. Check: two gears go round, the roller is not one of them, and you are not finished
    expect(half.turned).toMatchObject({ stuck: null, goes: 'still' })
    expect(half.turned!.going).toHaveLength(2)
    expect(after).toBe(half)
  })

  it('come out of the tray and go back in it', () => {
    // 1. Set up: a gear of size 2 on a peg
    const peg = { across: 2, down: 5 }
    const one = gearsSkill.move(onThePegs(roller), { do: 'put', peg, size: 2 })

    // 2. Do one thing: put a small one there in its place, and then take that off
    const swapped = gearsSkill.move(one, { do: 'put', peg, size: 1 })
    const empty = gearsSkill.move(swapped, { do: 'take', peg })

    // 3. Check: nothing is ever lost, and there is no second gear of size 2 to put on
    expect([one, swapped, empty].map(inTheTray)).toEqual([[1, 3, 3], [2, 3, 3], [1, 2, 3, 3]])
    expect(gearsSkill.move(one, { do: 'put', peg: { across: 5, down: 1 }, size: 2 })).toBe(one)
  })

  it('forget how it went as soon as a gear moves', () => {
    // 1. Set up: a board that has just been turned
    const after = turned(roller, roller.answer)

    // 2. Do one thing: take one off
    const less = gearsSkill.move(after, { do: 'take', peg: roller.answer[0]! })

    // 3. Check: it has to be turned again before you can be done
    expect(less.turned).toBeNull()
    expect(gearsSkill.move(less, { do: 'settle' })).toBe(less)
  })
})

describe('a board that nothing has happened to', () => {
  it('is the very same board: a gear with no peg, one that is already there, one you have not got, and turning it twice', () => {
    // 1. Set up: a small gear on its peg, turned, which leaves a peg of its own for a big one and no other small one
    const small = cog(2, 5, 1)
    const start = playing(gearsSkill.move, onThePegs(roller), [...puts([small]), { do: 'turn' }])
    const [offTheBoard, sameAgain, notInTheTray] = [cog(10, 1, 2), small, cog(7, 5, 1)]

    // 2. Do one thing: try each of the things that come to nothing
    const after = [...puts([offTheBoard, sameAgain, notInTheTray]), { do: 'take', peg: notInTheTray } as const, { do: 'turn' } as const].map(move => gearsSkill.move(start, move))

    // 3. Check: there is room for the first and the third, and all the same not one of the five is a new board
    expect([offTheBoard, notInTheTray].map(gear => inTheWay(start, gear))).toEqual([null, null])
    expect(after.every(state => state === start)).toBe(true)
  })
})

describe('a gear that goes backwards', () => {
  it('is still going backwards when you open the game again', () => {
    // 1. Set up: a belt roller fitted like that, another on the shelf, and one settled and not printed yet
    const save = saveWith({
      fitted: { 'belt-roller': { ...fitted('belt-roller')['belt-roller']!, mistake: 'backwards' } },
      shelf: [{ part: 'belt-roller', plastic: 'Nylon', skills: ['gears'], mistake: 'backwards' }],
      settled: { 'belt-roller': { gears: 'backwards' } },
    })

    // 2. Do one thing: put it away and read it back
    const back = decodeSave(village, JSON.parse(JSON.stringify(save)))

    // 3. Check: exactly as it was
    expect(back).toEqual({ ok: true, value: save })
  })
})

describe('“Show me one”', () => {
  it('takes off whatever is in the way of the right one, so there are never two gears on top of each other', () => {
    // 1. Set up: every board, with every one gear that goes on it anywhere
    const starts = every.flatMap(board => board.pegs.flatMap(peg => board.tray.map(size => gearsSkill.move(onThePegs(board), { do: 'put', peg, size }))))
      .filter(({ on }) => on.length > 0)

    // 2. Do one thing: ask to be shown one, the once
    const shown = starts.map(state => gearsSkill.move(state, { do: 'show' }))

    // 3. Check: one of the right ones is on, and everything that is on has room for its teeth
    for (const { board, on } of shown) {
      const all = [board.turns, ...on, board.must]
      expect(on.some(gear => board.answer.some(one => isSame(one, gear))), board.id).toBe(true)
      expect(all.flatMap((one, index) => all.slice(index + 1).filter(other => roomBetween(one, other) < 0)), board.id).toEqual([])
    }
  })

  it('gets you to one that works on every board, from nothing or from a muddle, and is never neat', () => {
    // 1. Set up: every board, empty, and with a row on it that goes backwards
    const starts = every.flatMap(board => [onThePegs(board), playing(gearsSkill.move, onThePegs(board), puts(solve(board).backwards[0]!))])

    // 2. Do one thing: ask to be shown one as many times as there are gears in the answer, and turn it
    const shown = starts.map(start => playing(gearsSkill.move, start, [...start.board.answer.map((): GearsMove => ({ do: 'show' })), { do: 'turn' }, { do: 'settle' }]))

    // 3. Check: the right answer and nothing else, turning the right way, and fine
    expect(shown.map(({ on, board }) => turnIt(board, on).goes)).toEqual(shown.map(() => 'right'))
    expect(shown.map(({ on }) => on.length)).toEqual(shown.map(({ board }) => board.answer.length))
    expect(shown.map(gearsSkill.result)).toEqual(shown.map(() => 'fine'))
  })

  it('does nothing when they are all on already, so it costs you nothing', () => {
    // 1. Set up: somebody who has done it on their own
    const done = turned(roller, roller.answer)

    // 2. Do one thing: ask to be shown one
    const after = gearsSkill.move(done, { do: 'show' })

    // 3. Check: the very same board, and still neat
    expect(after).toBe(done)
    expect(gearsSkill.result(gearsSkill.move(after, { do: 'settle' }))).toBe('neat')
  })
})

describe('what is lit on a board of pegs', () => {
  it('is the next gear the first time, and only the pegs once you have a feel for it', () => {
    // 1. Set up: the belt roller, empty, half done and done
    const boardsSoFar = [0, 1, 2].map(count => ({ board: roller, on: roller.answer.slice(0, count) }))

    // 2. Do one thing: look at what is lit, from never having met this to knowing it well
    const [asNew, learning, hint] = (['new', 'learning', 'hint'] as const).map(knack => boardsSoFar.map(state => litPegs(state, knack)))

    // 3. Check: one at a time with its size, then nothing, and then both pegs with no sizes
    expect(asNew).toEqual([[cog(2, 5, 2)], [cog(7, 5, 3)], []])
    expect(learning).toEqual([[], [], []])
    expect(hint![0]).toEqual([{ across: 2, down: 5 }, { across: 7, down: 5 }])
  })

  it('leads to a neat job for everything that uses gears, Mrs Lall’s second drum, your own airer, Nether Creak, Great Wobbling the lens room and four from away as well', () => {
    // 1. Set up: all sixteen parts with a board of pegs, less the lens gear, which has one for its seventh piece
    const repairs = everyPart(village).filter(part => part.gears && !part.pieces).map(({ id }) => id)

    // 2. Do one thing: put on what is lit until nothing is, turn it, and settle for that
    const after = repairs.map((id) => {
      const start = gearsSkill.begin(atTheBench(id))
      const full = start.board.answer.reduce(state => gearsSkill.move(state, puts(litPegs(state, 'new') as Cog[])[0]!), start)
      return playing(gearsSkill.move, full, [{ do: 'turn' }, { do: 'settle' }])
    })

    // 3. Check: all of them are neat, the four from away too
    expect(repairs.filter(id => !isFromAway(id))).toEqual(['belt-roller', 'dome-wheel', 'clothes-airer', 'drum-gears', 'sluice-handle', 'butter-churn', 'ferry-winder', 'loom', 'mill-wheel', 'ski-lift-gate', 'cable-car', 'shutter-handle'])
    expect(repairs.filter(isFromAway)).toHaveLength(4)
    expect(after.map(gearsSkill.result)).toEqual(repairs.map(() => 'neat'))
  })
})
