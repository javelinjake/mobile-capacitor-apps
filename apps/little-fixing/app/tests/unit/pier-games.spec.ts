import type { Came } from '@/features/pier-games/claw/drop'
import type { Spot } from '@/features/pier-games/claw/plan'
import { CLAW, DUCKS } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { dropAt, TAKES } from '@/features/pier-games/claw/drop'
import { hangsAt, heldAt, onTheFloor, planCase, spotUnder } from '@/features/pier-games/claw/plan'
import { hangStill, swingTo } from '@/features/pier-games/claw/swing'
import { onTheWater, planPond } from '@/features/pier-games/duck/plan'
import { newGame } from '@/game/store'
import { CLAW_TALL } from '@/world/art/pier/case-close'
import { bathroom } from '@/world/places/bathroom'

/** The picture in art pixels, on the smallest phone with large words up to a tablet. */
const PICTURES = [[150, 88], [150, 139], [160, 120], [167, 188], [195, 252], [211, 195], [330, 240]] as const
const CORNERS = [0, CLAW.across - 1].flatMap(across => [0, CLAW.back - 1].map((back): Spot => ({ across, back })))
const FRAME = 1000 / 60

describe('the claw on its string', () => {
  it('goes past where the truck stopped, comes back, and hangs still over the right square', () => {
    // 1. Set up: hanging still by the chute
    const to = { across: 4, back: 0 }
    let swing = hangStill({ across: 0, back: 0 })
    const went: number[] = []

    // 2. Do one thing: send the truck four squares along, and watch for five seconds
    for (let frame = 0; frame < 300; frame++) {
      swing = swingTo(swing, to, FRAME, false)
      went.push(swing.claw.across)
    }

    // 3. Check: behind it to begin with, then past it, and in the end exactly there, with nothing left to do
    expect(went[3]).toBeLessThan(1)
    expect(Math.max(...went)).toBeGreaterThan(4.3)
    expect(swing).toEqual(hangStill(to))
    expect(swingTo(swing, to, FRAME, false)).toBe(swing)
  })

  it('swings just the same on a slow phone as on a quick one', () => {
    // 1. Set up: the same slide on a phone that draws sixty in a second, and on one that draws twenty
    const watch = (ms: number) => {
      let swing = hangStill({ across: 0, back: 0 })
      for (let gone = 0; gone < 600; gone += ms)
        swing = swingTo(swing, { across: 5, back: 2 }, ms, false)
      return swing.claw
    }

    // 2. Do one thing: look at both after six tenths of a second
    const [quick, slow] = [watch(10), watch(50)]

    // 3. Check: in the same place, to a tenth of a square
    expect(quick.across).toBeCloseTo(slow.across, 1)
    expect(quick.back).toBeCloseTo(slow.back, 1)
  })
})

describe('what you see of a drop', () => {
  const watch = (came: Came) => Array.from({ length: Math.ceil(TAKES[came] / 20) + 2 }, (_, frame) => dropAt(came, frame * 20))

  it.each<Came>(['floor', 'bear', 'slipped', 'won'])('goes all the way down, comes all the way up, and ends when it says: %s', (came) => {
    // 1. Set up: how long it says it takes
    const takes = TAKES[came]

    // 2. Do one thing: watch it
    const seen = watch(came)

    // 3. Check: on the floor on the way, wound up at the end, over then and no sooner, and never in a place it could not get to
    expect(Math.max(...seen.map(({ depth }) => depth))).toBe(1)
    expect(dropAt(came, takes)).toMatchObject({ depth: 0, isOver: true })
    expect(dropAt(came, takes - 20).isOver).toBe(false)
    expect(seen.slice(1).every(({ depth }, index) => Math.abs(depth - seen[index]!.depth) < 0.1)).toBe(true)
  })

  it.each(PICTURES)('shows you what the claw has got hold of, hanging out of the bottom of it, at %s by %s', (width, height) => {
    // 1. Set up: something at the front and something at the back
    const plan = planCase(width, height)
    const tipsOf = (back: number, depth: number) => hangsAt(plan, back, depth).top + CLAW_TALL - 2

    // 2. Do one thing: close on each, and wind it all the way up
    const held = [0, CLAW.back - 1].map(back => [1, 0].map(depth => heldAt(plan, { back }, tipsOf(back, depth))))

    // 3. Check: on the floor to begin with, and at the top a good half of it is under the fingers
    held.forEach(([down, up], index) => {
      const back = index * (CLAW.back - 1)
      expect(down).toBe(onTheFloor(plan, { across: 0, back }).y)
      expect(up! - tipsOf(back, 0)).toBeGreaterThanOrEqual(6)
    })
  })

  it('lets go of a prize in the air, and never of the bear', () => {
    // 1. Set up: a slip and the bear, from beginning to end
    const [slip, bear] = [watch('slipped'), watch('bear')]

    // 2. Do one thing: find the last moment it had hold of each
    const lastHold = (seen: typeof slip) => seen.findLast(({ isHolding }) => isHolding)!.depth

    // 3. Check: the one was well off the floor, and the other was put down on it
    expect(lastHold(slip)).toBeLessThan(0.6)
    expect(lastHold(bear)).toBeGreaterThan(0.95)
    expect(bear.every(({ fallen }) => fallen === 0)).toBe(true)
  })
})

describe('the pictures of both games', () => {
  it.each(PICTURES)('have everything inside them at %s by %s, and a thumb lands on what it is over', (width, height) => {
    // 1. Set up: the case and the pond at that size
    const [plan, pond] = [planCase(width, height), planPond(width, height)]

    // 2. Do one thing: put something in each corner of the case, and a duck at each side of the pond
    const things = CORNERS.map(spot => onTheFloor(plan, spot))
    const claws = [0, CLAW.back - 1].map(back => hangsAt(plan, back, 0))
    const ducks = [0, 0.25, 0.5, -0.25].map(far => onTheWater(pond, far))

    // 3. Check: things between the sides and off the bottom, the claw under the top and over the things, and the ducks on the water
    expect(things.every(({ x, y }) => x - 7 >= plan.left && x + 7 <= plan.right && y <= plan.floorFront)).toBe(true)
    expect(claws.every(({ beam, top }) => beam > plan.top && top > beam)).toBe(true)
    expect(claws[0]!.top + CLAW_TALL).toBeLessThan(things[0]!.y)
    expect(ducks.every(({ x, y }) => Math.abs(x - pond.x) < pond.wide - 10 && Math.abs(y - pond.y) < pond.deep)).toBe(true)
    expect(pond.y + pond.deep + pond.skirt).toBeLessThanOrEqual(height)
    expect(CORNERS.map((_, index) => spotUnder(plan, things[index]!.x, things[index]!.y - 5))).toEqual(CORNERS)
  })
})

describe('the edge of your bath', () => {
  it('has the ducks you have won along it, and is as it always was until you win one', () => {
    // 1. Set up: a bath with no ducks, with two, and with all nine
    const { save } = newGame(1)
    const winners = bathroom.sprites.find(({ name }) => name === 'winners')!
    const withDucks = (count: number) => ({ ...save, finds: Object.fromEntries(DUCKS.slice(0, count).map(({ id }) => [id, 1])) })

    // 2. Do one thing: look along it
    const [none, two, all] = [0, 2, 9].map(count => winners.now!({ save: withDucks(count), now: 0, isCalm: true } as never))

    // 3. Check: nothing drawn at all, then those two, then everybody, in the order they sit
    expect(none).toBeNull()
    expect(two).toBe('duck-margaret duck-admiral')
    expect(all!.split(' ')).toEqual(DUCKS.map(({ id }) => id))
  })
})
