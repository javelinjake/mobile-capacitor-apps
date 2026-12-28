import type { Shown } from '@ld/little-fixing-core'
import type { Place } from '@/features/bench/shape/plan'
import { ACROSS, drawings, shownOf } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createShapePainter } from '@/features/bench/shape/paint-shape'
import { afterKey, BORDER, isInStroke, planShape, squareAt } from '@/features/bench/shape/plan'
import { isThingDrawn } from '@/features/bench/shape/small-things'
import { wordsWide } from '@/world/art/kit/letters'
import { standInCanvas } from './canvas'

beforeEach(standInCanvas)
afterEach(() => vi.restoreAllMocks())

const ALL = Object.values(drawings).map(drawing => [drawing.id, shownOf(drawing)] as const)
/** Mats in art pixels: an ordinary phone and a small one, upright and on its side, and a big screen. */
const MATS = [[187, 270], [156, 137], [211, 196], [167, 186], [300, 260]] as const
const overlaps = (one: Place, other: Place) => one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height

describe('the squared paper on the mat', () => {
  it('fits on every phone beside what there is to go on, and neither is on top of the other', () => {
    // 1. Set up: every drawing in the game, on every size of mat
    const mats = ALL.flatMap(([id, shown]) => MATS.map(([width, height]) => ({ id, width, height, shown })))

    // 2. Do one thing: lay them all out
    const plans = mats.map(({ id, width, height, shown }) => ({ id, ...planShape(width, height, shown) }))

    // 3. Check: nothing hangs over the edge, and a clue has a place of its own whenever there is one
    for (const { id, width, height, x, y, square, clue } of plans) {
      const paper = { x: x - BORDER, y: y - BORDER, width: square * ACROSS + BORDER * 2, height: square * ACROSS + BORDER * 2 }
      for (const it of [paper, ...clue ? [clue] : []]) {
        expect(it.x, `${id} on ${width} by ${height}`).toBeGreaterThanOrEqual(0)
        expect(it.y, `${id} on ${width} by ${height}`).toBeGreaterThanOrEqual(0)
        expect(it.x + it.width, `${id} on ${width} by ${height}`).toBeLessThanOrEqual(width)
        expect(it.y + it.height, `${id} on ${width} by ${height}`).toBeLessThanOrEqual(height)
      }
      // Sixteen points is small for a thumb, and as big as it gets beside a sketch on the smallest phone. The page says how big a block is so far.
      expect(square, `${id} on ${width} by ${height}`).toBeGreaterThanOrEqual(8)
      expect(clue === null).toBe(shownOf(drawings[id]!).kind === 'half')
      if (clue)
        expect(overlaps(clue, paper), `${id} on ${width} by ${height}`).toBe(false)
    }
  })

  it('finds the square under a finger, and the nearest one when the finger is off the paper', () => {
    // 1. Set up: paper with squares of ten, a little way in from the corner
    const paper = { x: 20, y: 30, square: 10 }

    // 2. Do one thing: put a finger on it, and off two sides of it
    const under = [squareAt(paper, 25, 35), squareAt(paper, 119, 61), squareAt(paper, 0, 500)]

    // 3. Check: the first square, the end of the fourth row, and the bottom left corner
    expect(under).toEqual([{ across: 0, down: 0 }, { across: 9, down: 3 }, { across: 0, down: 9 }])
  })

  it('takes in everything between two corners, whichever one you start from', () => {
    // 1. Set up: a block two across and three down, drawn from the bottom right
    const block = { from: { across: 4, down: 6 }, to: { across: 3, down: 4 } }

    // 2. Do one thing: count the squares in it
    const inside = Array.from({ length: ACROSS * ACROSS }, (_, index) => ({ across: index % ACROSS, down: Math.floor(index / ACROSS) })).filter(square => isInStroke(block, square))

    // 3. Check: six of them, from the top left one to the bottom right
    expect(inside).toHaveLength(6)
    expect([inside[0], inside[5]]).toEqual([{ across: 3, down: 4 }, { across: 4, down: 6 }])
  })

  it('goes a square at a time with the arrows and stops at the edges', () => {
    // 1. Set up: the top left square
    const corner = { across: 0, down: 0 }

    // 2. Do one thing: press every key that could mean something, and one that does not
    const went = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'End', 'a'].map(key => afterKey(key, corner))

    // 3. Check: along, down, nowhere, nowhere, to the end of the row, and no answer
    expect(went).toEqual([{ across: 1, down: 0 }, { across: 0, down: 1 }, corner, corner, { across: 9, down: 0 }, null])
  })

  it('has a picture of everything that stands beside something in a photograph', () => {
    // 1. Set up: what each photograph has in it
    const beside = ALL.flatMap(([, shown]) => shown.kind === 'photograph' ? [shown.beside] : [])

    // 2. Do one thing: look for any with no picture
    const missing = beside.filter(name => !isThingDrawn(name))

    // 3. Check: a ticket, a hat, a sandwich and a brick, and all of them drawn
    expect(beside).toHaveLength(4)
    expect(missing).toEqual([])
  })

  it('paints every drawing on every size of mat, half done and with a finger on it', () => {
    // 1. Set up: something to paint on
    const brush = document.createElement('canvas').getContext('2d')!
    const stroke = { from: { across: 1, down: 1 }, to: { across: 3, down: 4 }, isThere: true, isByKey: false }

    // 2. Do one thing: paint all of them
    const paintAll = () => ALL.forEach(([id, shown]) => MATS.forEach(([width, height]) => {
      createShapePainter(planShape(width, height, shown), shown)(brush, { rows: drawings[id]!.rows, lit: [{ across: 0, down: 0 }], stroke, held: { lift: 5, aside: 1 } })
    }))

    // 3. Check: nothing goes wrong
    expect(paintAll).not.toThrow()
  })

  it('has room for every number written along a sketch', () => {
    // 1. Set up: the numbers on every sketch
    const isSketch = (shown: Shown): shown is Extract<Shown, { kind: 'smudged' }> => shown.kind === 'smudged'
    const numbers = ALL.flatMap(([, shown]) => isSketch(shown) ? shown.bands.flatMap(({ squares }) => squares === null ? [] : [squares]) : [])

    // 2. Do one thing: measure the widest beside the part it belongs to, on a big phone and a small one
    const details = MATS.map(([width, height]) => planShape(width, height, shownOf(drawings['model-train-coupling']!)).detail)
    const spare = details.map(({ part, dot }) => part - Math.max(...numbers.map(count => wordsWide(`${count}`) * dot)))

    // 3. Check: it goes between the two ticks, with a pixel to spare on each side
    expect(Math.min(...spare)).toBeGreaterThanOrEqual(3)
  })
})
