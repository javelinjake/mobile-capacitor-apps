import type { Direction } from '@ld/little-fixing-core'
import { apart, BREAKS } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextOver } from '@/features/apart/arrows'
import { poseOf, takesFor } from '@/features/apart/flights'
import { filledIn } from '@/features/apart/mask'
import { createMotion, WINKS } from '@/features/apart/motion'
import { createMatPainter } from '@/features/apart/paint-mat'
import { filledBy, fitMat, SHEET, sizesOf } from '@/features/apart/plan'
import { BITS } from '@/world/art/apart'
import { paintCloseUp, paintKept } from '@/world/art/apart/close'
import { paintFailed } from '@/world/art/apart/failed'
import { picture } from '@/world/art/paint'
import { standInCanvas } from './canvas'

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

const things = apart.THINGS.map(thing => [thing.id, thing] as const)
const KINDS: apart.Kind[] = ['screw', 'panel', 'clip', 'spring', 'wire', 'gear', 'bit', 'water', 'bee']
/** The mat on a small phone, an ordinary one, and both on their side. */
const MATS = [[304, 340], [374, 560], [330, 359], [420, 374]] as const
type Slot = ReturnType<typeof fitMat>['plan']['slots'][string]
const isOver = (one: Slot, other: Slot) => one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height

/** Every pull there is to make, one at a time, always the top one that is free. */
function everyPull(thing: apart.Thing): apart.Pulls[] {
  const all: apart.Pulls[] = [[]]
  for (let pulls = all[0]!; !apart.isInBits(thing, pulls); pulls = all.at(-1)!)
    all.push(apart.pull(thing, pulls, apart.inSight(thing, pulls).find(({ id }) => apart.isFree(thing, pulls, id))!.id))
  return all
}

describe.each(things)('the picture of %s', (id, thing) => {
  const bits = BITS[id]!

  it('has a drawing of every bit of it, the size it is, and of the bit that failed', () => {
    // 1. Set up: every bit, and how big it is
    const sizes = thing.pieces.map(({ at: [, , width, height] }) => [width, height])

    // 2. Do one thing: draw them all
    const drawn = thing.pieces.map(({ id: piece, at: [, , width, height] }) => bits.pieces[piece]!(width, height))

    // 3. Check: none is missing, none is a stranger, and the shell and the bit in the middle are there too
    expect(drawn.map(({ width, height }) => [width, height])).toEqual(sizes)
    expect(Object.keys(bits.pieces).sort()).toEqual(thing.pieces.map(piece => piece.id).sort())
    expect([bits.base(100, 80).width, paintFailed(thing, bits).width > thing.failed.at[2]]).toEqual([100, true])
  })

  it.each(MATS)('has a place for every bit of it on a mat %i by %i, with nothing on top of anything else', (wide, high) => {
    // 1. Set up: how big each bit is once it is lying down, and how much room the thing itself takes up
    const sizes = sizesOf(thing, bits)
    const filled = filledBy(thing, bits.base(SHEET.width, SHEET.height))

    // 2. Do one thing: lay it all out
    const { plan, pixel } = fitMat(sizes, filled, wide, high, 2)

    // 3. Check: everything is on the mat, by itself, and the thing goes at least half the way across the mat or down it
    const whole = { x: plan.thing.x + filled.x * plan.large, y: plan.thing.y + filled.y * plan.large, width: filled.width * plan.large, height: filled.height * plan.large }
    const all = [whole, ...Object.values(plan.slots)]
    expect(Object.keys(plan.slots).sort()).toEqual(sizes.map(size => size.id).sort())
    expect(all.filter(({ x, y, width, height }) => x < 0 || y < 0 || x + width > plan.width || y + height > plan.height)).toEqual([])
    expect(all.flatMap((one, index) => all.slice(index + 1).filter(other => isOver(one, other)))).toEqual([])
    expect(Number.isInteger(pixel * 2)).toBe(true)
    expect(Math.max(whole.width * pixel / wide, whole.height * pixel / high)).toBeGreaterThan(0.5)
  })

  it('can be drawn at every step of taking it apart, moving or still', () => {
    // 1. Set up: it on an ordinary phone, and everything it could be doing
    const painter = createMatPainter(thing, bits, fitMat(sizesOf(thing, bits), SHEET, 374, 560, 2).plan)
    const still = { now: 0, flights: [], creaking: null, winking: null, dragged: null }
    const brush = picture(10, 10, () => {}).getContext('2d')!

    // 2. Do one thing: draw it after each pull, at the start, in the middle, and lit up
    const draw = () => everyPull(thing).forEach((pulls) => {
      const last = pulls.at(-1)
      const kind = thing.pieces.find(piece => piece.id === last)?.kind
      painter.paint(brush, pulls, still, { isCalm: true, isFound: false })
      if (last && kind)
        painter.paint(brush, pulls, { ...still, now: 200, flights: [{ id: last, kind, isOff: apart.isOff(thing, pulls, last), startedAt: 0, from: { x: 0, y: 0 } }], winking: { ids: apart.stillOn(thing, pulls).map(piece => piece.id), since: 0 } }, { isCalm: false, isFound: true })
    })

    // 3. Check: nothing goes wrong on the way, nor with the two pictures that come after
    expect(draw).not.toThrow()
    expect([paintCloseUp(thing, bits, { width: 187, height: 150 }), paintKept(thing, 36, { width: 187, height: 150 })].map(({ width }) => width)).toEqual([187, 187])
  })
})

describe('what is under your finger', () => {
  it('is what is on top there, or the nearest thing to a near miss, and the mat is only the mat', () => {
    // 1. Set up: the toaster, whole, where a canvas can be asked nothing, so that every bit is its box
    const toaster = apart.thingCalled('toaster')!
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const { plan } = fitMat(sizesOf(toaster, BITS.toaster!), SHEET, 374, 560, 2)
    const painter = createMatPainter(toaster, BITS.toaster!, plan)
    const [top] = apart.inSight(toaster, [])
    const [x, y, width, height] = top!.at
    const place = (across: number, down: number) => [plan.thing.x + across * plan.large, plan.thing.y + down * plan.large] as const

    // 2. Do one thing: touch the middle of the top bit, just off the corner of the toaster, and a long way off it
    const touched = [place(x + width / 2, y + height / 2), place(-40, -40), place(0, 0)].map(([across, down], index) => painter.touched([], across, down, index === 1 ? 10 : 30))

    // 3. Check: the top bit, nothing at all, and whatever is nearest that corner
    expect([touched[0], touched[1]]).toEqual([top!.id, null])
    expect(apart.inSight(toaster, []).map(({ id }) => id)).toContain(touched[2])
  })
})

/** A gear with a hole through the middle, painted with letters. */
const GEAR = ['..###..', '.#####.', '##...##', '##...##', '##...##', '.#####.', '..###..']
const inGear = (x: number, y: number) => GEAR[Math.floor(y)]?.[Math.floor(x)] === '#'

describe('how kind the picture is to a thumb', () => {
  /** Every canvas is solid all over, so that every bit is its box and what is under it is under it. */
  function solidCanvas() {
    const data = (width: number, height: number) => new Uint8ClampedArray(width * height * 4).fill(255)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({ getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: data(width, height) }) }, {
      get: (kept, name) => name in kept ? kept[name as keyof typeof kept] : () => {},
      set: () => true,
    }) as never)
  }

  it('counts the hole through the middle of a gear as the gear, and not a gap at the side of it, nor a hole you could put your thumb through', () => {
    // 1. Set up: a small gear, and a belt with a hole thirty pixels across
    const inBelt = (x: number, y: number) => x >= 0 && y >= 0 && x < 34 && y < 34 && (x < 2 || y < 2 || x >= 32 || y >= 32)

    // 2. Do one thing: fill in both, the way a finger sees them
    const [gear, belt] = [filledIn(inGear, 7, 7), filledIn(inBelt, 34, 34)]

    // 3. Check: the middle of the gear is gear, its corner is not, nor anywhere off the picture, and the belt is only a belt
    expect([inGear(3, 3), gear(3.5, 3.5), gear(0, 0), gear(-1, 3), gear(7, 3)]).toEqual([false, true, false, false, false])
    expect([belt(17, 17), belt(1, 17)]).toEqual([false, true])
  })

  it('takes the screw when you have just missed it, and landed on the cover it is holding down', () => {
    // 1. Set up: a toaster on a small phone, with its sticker off, and the little screw that was under it
    const toaster = apart.thingCalled('toaster')!
    solidCanvas()
    const { plan } = fitMat(sizesOf(toaster, BITS.toaster!), SHEET, 304, 340, 2)
    const painter = createMatPainter(toaster, BITS.toaster!, plan)
    const [x, y, , height] = toaster.pieces.find(({ id }) => id === 'screw-right')!.at
    const at = (across: number) => [plan.thing.x + across * plan.large, plan.thing.y + (y + height / 2) * plan.large] as const

    // 2. Do one thing: touch just beside it, and then well away from it, in the middle of the cover
    const [beside, away] = [x - 2, x - 18].map(across => painter.touched(['sticker'], ...at(across), 22))

    // 3. Check: the screw, and then the cover, which will only creak
    expect([beside, away]).toEqual(['screw-right', 'cover'])
  })
})

describe('the way a thing comes off', () => {
  it.each(KINDS)('starts where it was and is over in a second and a half: a %s', (kind) => {
    // 1. Set up: one that has just come off
    const flight = { id: 'it', kind, isOff: true, startedAt: 1000 }

    // 2. Do one thing: look at it as it starts, and once it is over
    const [start, end] = [poseOf(flight, 1000), poseOf(flight, 1000 + takesFor(flight))]

    // 3. Check: it has not moved yet, and then it is down
    expect([start!.along, Math.round(start!.lift), end]).toEqual([0, 0, null])
    expect(takesFor(flight)).toBeLessThanOrEqual(1500)
  })

  it('is not seen at all with steady lights: it is simply beside, and what to take off first is lit and keeps still', () => {
    // 1. Set up: a mat with nothing moving on it, for somebody who would rather it did not
    let now = 0
    const motion = createMotion(() => true, () => now)

    // 2. Do one thing: take something off, drag something, and pull at something held
    motion.fly(['screw'], { kind: 'screw', isOff: true })
    motion.drag({ id: 'cover', x: 9, y: 9 })
    const off = motion.look()
    motion.hold('cover', ['screw'])
    const held = motion.look()
    now = WINKS

    // 3. Check: nothing in the air, nothing rocking, one thing lit, and that goes out by itself
    expect([off.flights, off.dragged, held.creaking]).toEqual([[], null, null])
    expect(held.winking!.ids).toEqual(['screw'])
    expect(motion.look()).toMatchObject({ winking: null, isBusy: false })
  })
})

describe('the arrow keys', () => {
  it.each(things)('can get to everything you can see on %s, whatever is off it', (_, thing) => {
    // 1. Set up: what is in sight after each pull
    const steps = everyPull(thing).slice(0, -1).map(pulls => apart.inSight(thing, pulls).map(piece => ({ id: piece.id, at: apart.whereItIs(piece, pulls) })))

    // 2. Do one thing: go everywhere the four arrows lead from the first of them
    const missed = steps.flatMap((seen) => {
      const been = new Set([seen[0]!.id])
      for (const from of been)
        (['up', 'down', 'left', 'right'] as Direction[]).forEach(way => been.add(nextOver(seen, from, way)!))
      return seen.filter(({ id }) => !been.has(id)).map(({ id }) => id)
    })

    // 3. Check: there is nowhere they cannot get to
    expect(missed).toEqual([])
  })
})

describe('the twelve of them', () => {
  it('fail in every way there is, and no way is more than twice as common as another', () => {
    // 1. Set up: the four ways a thing can break
    const ways = BREAKS.map(({ id }) => id)

    // 2. Do one thing: count how many of the twelve went each way
    const counts = ways.map(way => apart.THINGS.filter(({ failed }) => failed.how === way).length)

    // 3. Check: all of them, evenly enough that there is no guessing
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(2)
    expect(Math.max(...counts)).toBeLessThanOrEqual(Math.min(...counts) * 2)
  })
})
