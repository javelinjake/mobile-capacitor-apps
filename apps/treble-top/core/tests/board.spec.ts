import { describe, expect, it } from 'vitest'
import { hitAt, NUMBERS, RED_NUMBERS, spotOn } from '../src/board/board'
import { BOARD } from '../src/numbers'
import { newMatch } from '../src/run/match'
import { scoreDart } from '../src/run/score-dart'
import { runWith } from './helpers'

/** Every scoring area on a real board: where to throw, and what it is worth. */
const AREAS = [
  { area: 'the bullseye', spot: { x: 0, y: 0 }, points: 50 },
  { area: 'the outer bull', spot: { x: 0, y: 12 }, points: 25 },
  ...NUMBERS.flatMap(number => [
    { area: `the ${number} inside the trebles`, spot: spotOn(number, 60), points: number },
    { area: `treble ${number}`, spot: spotOn(number, 103), points: number * 3 },
    { area: `the ${number} outside the trebles`, spot: spotOn(number, 130), points: number },
    { area: `double ${number}`, spot: spotOn(number, 166), points: number * 2 },
  ]),
]

describe('the board', () => {
  it('has 82 scoring areas', () => {
    expect(AREAS).toHaveLength(82)
  })

  it.each(AREAS)('$area scores $points', ({ spot, points }) => {
    const run = runWith()
    expect(scoreDart(run, newMatch(run), spot).hit.points).toBe(points)
  })

  it('has 20 at the top and the rest clockwise, as on a real one', () => {
    expect(hitAt({ x: 0, y: -130 }).number).toBe(20)
    expect(hitAt({ x: 130, y: 0 }).number).toBe(6)
    expect(hitAt({ x: 0, y: 130 }).number).toBe(3)
    expect(hitAt({ x: -130, y: 0 }).number).toBe(11)
  })

  it.each([
    ['0.1 mm inside the treble ring is a single', BOARD.trebleFrom - 0.1, 'single'],
    ['the inside edge of the treble ring is a treble', BOARD.trebleFrom, 'treble'],
    ['the outside edge of the treble ring is a treble', BOARD.trebleTo, 'treble'],
    ['0.1 mm outside the treble ring is a single', BOARD.trebleTo + 0.1, 'single'],
    ['0.1 mm inside the double ring is a single', BOARD.doubleFrom - 0.1, 'single'],
    ['the outside edge of the double ring is a double', BOARD.edge, 'double'],
    ['0.1 mm outside the double ring is off the board', BOARD.edge + 0.1, 'miss'],
    ['0.1 mm outside the bullseye is the outer bull', BOARD.bull + 0.1, 'outer'],
    ['0.1 mm outside the outer bull is a single', BOARD.outer + 0.1, 'single'],
  ])('%s', (_, out, kind) => {
    expect(hitAt({ x: 0, y: -out }).kind).toBe(kind)
  })

  it('has red trebles and doubles on every other number, from the 20', () => {
    expect([...RED_NUMBERS]).toEqual([20, 18, 13, 10, 2, 3, 7, 8, 14, 12])
  })

  it('reads the number that has turned to where the dart is', () => {
    const turned = { ...BOARD, wider: {}, turned: 1 }
    expect(hitAt({ x: 0, y: -130 }, turned).number).toBe(5)
    expect(hitAt(spotOn(20, 130, turned), turned).number).toBe(20)
    expect(hitAt({ x: 0, y: -130 }, { ...turned, turned: 40 }).number).toBe(20)
  })
})
