import type { Board, Cog, Peg } from '@ld/little-fixing-core'
import type { GearsLook } from '@/features/bench/gears/paint-gears'
import type { Place } from '@/features/bench/gears/plan'
import { boards, inTheWay, mesh, onThePegs, solve, turnIt } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cut, newSheet, PAINTS } from '@/features/bench/gears/cut'
import { ENDS, hasReached, isOver, shakeAt, teethBy, travelAt } from '@/features/bench/gears/motion'
import { createGearsPainter } from '@/features/bench/gears/paint-gears'
import { fullSlots, middleOf, nearestPeg, planGears, spotOf, under } from '@/features/bench/gears/plan'
import { allOf, anglesOf, joinedUp, TEETH, touches } from '@/features/bench/gears/train'
import { CORAL } from '@/world/art/paint'
import { standInCanvas } from './canvas'

beforeEach(standInCanvas)
afterEach(() => vi.restoreAllMocks())

const ALL = Object.values(boards)
const BELT = boards['belt-roller']!
/** Mats in art pixels: an ordinary phone and a small one, upright and on its side, and a big screen. */
const MATS = [[187, 262], [156, 137], [211, 196], [167, 186], [300, 260]] as const
const MAT = [187, 262] as const

/** How far a gear is from having a tooth just where the next one has a gap: nothing is perfect, and a half is teeth on teeth. */
function clash(one: Cog, other: Cog, angles: ReadonlyMap<Cog, number>): number {
  const towards = Math.atan2(other.down - one.down, other.across - one.across)
  const teethPast = (gear: Cog, way: number) => (way - angles.get(gear)!) / (Math.PI * 2) * gear.size * TEETH
  // The two rims go opposite ways past the place where they touch, so what each has gone past adds up to a half.
  const both = teethPast(one, towards) + teethPast(other, towards + Math.PI) - 0.5
  return Math.abs(both - Math.round(both))
}

describe('a row of gears', () => {
  it('has a tooth in a gap wherever two of them touch, on every board and however far they have gone', () => {
    // 1. Set up: every board with its answer on, before it moves and some way through
    const turning = ALL.flatMap(board => [0, 0.7, 5.3].map(travel => ({ board, angles: anglesOf(board, board.answer, travel) })))

    // 2. Do one thing: look at every place where two touch
    const worst = turning.map(({ board, angles }) => Math.max(...touches(board, board.answer).map(({ gears: [one, other] }) => clash(one, other, angles))))

    // 3. Check: they always line up
    expect(Math.max(...worst)).toBeLessThan(0.0001)
  })

  it('goes round faster the smaller it is, and the other way from the one before', () => {
    // 1. Set up: the belt, where a motor of two drives a two and then a three, and that a one
    const all = allOf(BELT, BELT.answer)
    const [start, later] = [anglesOf(BELT, BELT.answer, 0), anglesOf(BELT, BELT.answer, 1)]

    // 2. Do one thing: see how far round each has gone, a square’s worth of teeth later
    const went = all.map(gear => [gear.size, Math.round((later.get(gear)! - start.get(gear)!) * 100) / 100])

    // 3. Check: a half, a half back, a third, and a whole one back
    expect(went).toEqual([[2, 0.5], [2, -0.5], [3, 0.33], [1, -1]])
  })

  it('is lit as far as the motor reaches, and no further', () => {
    // 1. Set up: the belt with only its first gear on, and then only its second
    const [first, second] = BELT.answer

    // 2. Do one thing: follow the motor
    const lit = [[first!], [second!], BELT.answer].map(on => joinedUp(BELT, on).size)

    // 3. Check: two of them, just the motor, and all four
    expect(lit).toEqual([2, 1, 4])
  })
})

describe('turning it', () => {
  it('speeds up, never goes back, and stops by itself', () => {
    // 1. Set up: gears that go
    const turning = turnIt(BELT, BELT.answer)

    // 2. Do one thing: see how far they are every twentieth of a second, and long after
    const far = Array.from({ length: 200 }, (_, index) => travelAt(index * 50, turning))

    // 3. Check: further each time until they stop, and then they stay there
    expect(far.every((now, index) => index === 0 || now >= far[index - 1]!)).toBe(true)
    expect(travelAt(ENDS + 9000, turning)).toBe(travelAt(ENDS, turning))
    expect([isOver(ENDS - 1, turning), isOver(ENDS, turning)]).toEqual([false, true])
    expect([hasReached(0, 0), hasReached(0, 2), hasReached(900, 2)]).toEqual([true, false, true])
  })

  it('is heard as fast as it goes: slower to begin with and at the end, and not at all when it is stuck', () => {
    // 1. Set up: gears that go, and three in a ring
    const [turning, jam] = [turnIt(BELT, BELT.answer), { going: [], stuck: BELT.answer[0]!, goes: 'still' as const }]

    // 2. Do one thing: count the teeth in the first half second, half a second in the middle, and the last
    const heard = [[0, 500], [1500, 2000], [ENDS - 500, ENDS]].map(([from, to]) => teethBy(to!, turning) - teethBy(from!, turning))

    // 3. Check: most in the middle
    expect(heard[1]).toBeGreaterThan(heard[0]!)
    expect(heard[1]).toBeGreaterThan(heard[2]!)
    expect(teethBy(ENDS, jam)).toBe(0)
  })

  it('goes a tooth and jams when one is stuck, and shakes for about a second', () => {
    // 1. Set up: three in a ring
    const jam = { going: [], stuck: BELT.answer[0]!, goes: 'still' as const }

    // 2. Do one thing: see how far they get, and when it shakes
    const far = [0, 200, 1000, 9000].map(ms => travelAt(ms, jam))
    const shakes = Array.from({ length: 200 }, (_, index) => shakeAt(index * 25, jam))

    // 3. Check: less than half a square, a pixel each way, and then still. It is over long before gears that go would be
    expect([isOver(300, jam), isOver(1500, jam)]).toEqual([false, true])
    expect(far[3]).toBe(far[2])
    expect(far[2]).toBeLessThan(0.5)
    expect(new Set(shakes)).toEqual(new Set([0, 1, -1]))
    expect(shakes.slice(60).every(shake => shake === 0)).toBe(true)
  })
})

describe('the board on the mat', () => {
  const insideOf = (inner: Place, outer: Place) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height
  const overlaps = (one: Place, other: Place) => one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height

  it('fits on every phone with its tray beside it, whatever goes on whichever peg', () => {
    // 1. Set up: every board on every size of mat
    const mats = ALL.flatMap(board => MATS.map(([width, height]) => ({ board, width, height })))

    // 2. Do one thing: lay them all out
    const plans = mats.map(mat => ({ ...mat, plan: planGears(mat.width, mat.height, mat.board) }))

    // 3. Check: it is all on the mat, nothing is on top of the tray, and every gear stays on the plate
    for (const { board, width, height, plan } of plans) {
      const name = `${board.id} on ${width} by ${height}`
      const mat = { x: 0, y: 0, width, height }
      expect([insideOf(plan.plate, mat), insideOf(plan.tray, mat), overlaps(plan.plate, plan.tray)], name).toEqual([true, true, false])
      const cogs = [board.turns, board.must, ...board.pegs.flatMap(peg => board.tray.map(size => ({ ...peg, size }))).filter(gear => !inTheWay({ board, on: [] }, gear))]
      for (const cog of cogs) {
        const { x, y } = spotOf(plan, cog)
        const reach = cog.size * plan.unit
        expect(insideOf({ x: x - reach, y: y - reach, width: reach * 2, height: reach * 2 }, plan.plate), name).toBe(true)
      }
      expect(plan.signs.every(sign => insideOf(sign, plan.plate)), name).toBe(true)
      expect(plan.slots.every(slot => insideOf(slot, plan.tray)), name).toBe(true)
    }
  })

  it('never has a sign over a peg that something could go on', () => {
    // 1. Set up: every board on every size of mat, and the pegs that have room for a gear at all
    const plans = ALL.flatMap(board => MATS.map(([width, height]) => ({ board, plan: planGears(width, height, board) })))
    const isAnyUse = (board: Board, peg: Peg) => board.tray.some(size => !inTheWay({ board, on: [] }, { ...peg, size }))

    // 2. Do one thing: look for a sign with one of those behind it
    const hidden = plans.flatMap(({ board, plan }) => board.pegs.filter(peg => isAnyUse(board, peg)).filter((peg) => {
      const { x, y } = spotOf(plan, peg)
      return plan.signs.some(sign => overlaps(sign, { x: x - 3, y: y - 3, width: 7, height: 7 }))
    }).map(({ across, down }) => `${board.id} ${across},${down} at ${plan.width}`))

    // 3. Check: none, and neither sign is over the other
    expect(hidden).toEqual([])
    expect(plans.filter(({ plan: { signs: [first, last] } }) => overlaps(first, last)).map(({ board }) => board.id)).toEqual([])
  })

  it('has pegs a thumb can tell apart, and places in the tray as big as a thumb', () => {
    // 1. Set up: the smallest phone
    const plans = ALL.map(board => ({ board, plan: planGears(156, 137, board) }))

    // 2. Do one thing: measure the nearest two pegs, and the smallest place, in points
    const nearest = plans.flatMap(({ board, plan }) => board.pegs.flatMap((one, index) => board.pegs.slice(index + 1).map(other => Math.hypot(one.across - other.across, one.down - other.down) * plan.unit * 2)))
    const smallest = plans.flatMap(({ plan }) => plan.slots.map(({ width, height }) => Math.min(width, height) * 2))

    // 3. Check
    expect(Math.min(...nearest)).toBeGreaterThanOrEqual(16)
    expect(Math.min(...smallest)).toBeGreaterThanOrEqual(44)
  })

  it('knows what a finger is on: a gear, a peg, a place in the tray, or nothing', () => {
    // 1. Set up: the belt with its big gear on
    const plan = planGears(...MAT, BELT)
    const big = BELT.answer[1]!
    const edge = { x: spotOf(plan, big).x + (big.size - 0.2) * plan.unit, y: spotOf(plan, big).y }

    // 2. Do one thing: put a finger on each
    const found = [edge, spotOf(plan, BELT.pegs[1]!), middleOf(plan.slots[2]!), { x: 1, y: 1 }].map(at => under(plan, BELT, [big], at))

    // 3. Check
    expect(found).toEqual([{ kind: 'peg', peg: { across: 7, down: 5 } }, { kind: 'peg', peg: BELT.pegs[1] }, { kind: 'slot', index: 2 }, null])
    expect(nearestPeg(plan, BELT, { x: 1, y: 1 })).toBeNull()
  })

  it('leaves the right place empty in the tray when there are two of a size', () => {
    // 1. Set up: a tray with a one, a two and two threes
    const { tray } = BELT

    // 2. Do one thing: take out one three, then both
    const full = [[1, 2, 3], [1, 2]].map(left => fullSlots(tray, left))

    // 3. Check: the last one goes first
    expect(full).toEqual([[true, true, true, false], [true, true, false, false]])
  })

  it('cuts a gear with as many teeth as its size asks for, and none of it off the edge', () => {
    // 1. Set up: a gear of size two, and one half off the picture
    const sheet = newSheet(60, 60)
    const [size, unit] = [2, 10]

    // 2. Do one thing: cut it, and go round just inside the tips of its teeth
    cut(sheet, { x: 30, y: 30, size, unit, angle: 0, paint: PAINTS.mine })
    const around = Array.from({ length: 1440 }, (_, step) => {
      const angle = step / 1440 * Math.PI * 2
      const pixel = sheet.pixels[Math.round(30 + Math.sin(angle) * size * unit) * 60 + Math.round(30 + Math.cos(angle) * size * unit)]!
      return (PAINTS.mine as readonly number[]).includes(pixel)
    })
    const teeth = around.filter((isTooth, index) => isTooth && !around.at(index - 1)).length

    // 3. Check: sixteen of them
    expect(teeth).toBe(16)
    expect(() => cut(sheet, { x: -4, y: 58, size, unit, angle: 1, paint: PAINTS.mine })).not.toThrow()
  })

  it('has the arrow on the last one another colour when it goes backwards, as well as the other way round', () => {
    // 1. Set up: a brush that remembers its colours, and the belt with a row that goes backwards
    const colours = new Set<string>()
    const brush = new Proxy({}, {
      get: () => () => {},
      set: (_, name, value) => {
        if (name === 'fillStyle')
          colours.add(value as string)
        return true
      },
    }) as CanvasRenderingContext2D
    const paint = createGearsPainter(planGears(...MAT, BELT), BELT)
    const used = (on: Cog[]) => {
      colours.clear()
      paint(brush, { on, full: BELT.tray.map(() => true), held: null, over: null, litPegs: [], litSlot: null, bumped: null, turned: turnIt(BELT, on), ms: ENDS, isCalm: false })
      return colours.has(CORAL)
    }

    // 2. Do one thing: turn it the right way, and then backwards
    const seen = [used(BELT.answer), used(solve(BELT).backwards[0]!)]

    // 3. Check: only the second
    expect(seen).toEqual([false, true])
  })

  it('paints every board on every size of mat, whichever way it goes', () => {
    // 1. Set up: something to paint on, and each board turned right, stuck, and with nothing on
    const brush = document.createElement('canvas').getContext('2d')!
    const looks = (board: typeof BELT): Partial<GearsLook>[] => [
      { on: board.answer, turned: turnIt(board, board.answer), ms: 700 },
      { on: board.answer, turned: { going: [], stuck: board.answer[0]!, goes: 'still' }, ms: 400 },
      { held: { slot: 0, size: board.tray[0]!, at: { x: 40, y: 40 } }, over: { peg: board.pegs[0]!, inTheWay: board.turns }, litPegs: [{ ...board.pegs[0]!, size: 1 }], litSlot: 0, bumped: board.must },
    ]

    // 2. Do one thing: paint all of them
    const paintAll = () => ALL.forEach(board => MATS.forEach(([width, height]) => {
      const paint = createGearsPainter(planGears(width, height, board), board)
      looks(board).forEach(look => paint(brush, { on: [], full: board.tray.map(() => true), held: null, over: null, litPegs: [], litSlot: null, bumped: null, turned: null, ms: 0, isCalm: false, ...look }))
    }))

    // 3. Check: nothing goes wrong
    expect(paintAll).not.toThrow()
    expect(ALL.every(board => onThePegs(board).on.length === 0 && board.answer.every((gear, index) => mesh(gear, board.answer[index - 1] ?? board.turns)))).toBe(true)
  })
})
