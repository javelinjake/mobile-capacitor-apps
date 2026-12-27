import type { Block, Plate, Save } from '@ld/little-fixing-core'
import type { Brush } from '@/world/art/paint'
import type { PlatePlan } from '@/world/art/plate/plan'
import { blockOf, landing, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { waitsFor } from '@/components/plate/waits-for'
import { newGame } from '@/game/store'
import { BRASS } from '@/world/art/mat/paints'
import { YELLOW } from '@/world/art/paint'
import { paintPlate } from '@/world/art/plate/paint-plate'
import { onBed, planPlate, squareAt, thingAt } from '@/world/art/plate/plan'
import { platefulFrom, platefulKey, rowsOfPlateful } from '@/world/art/plate/tiny'
import { PRINT_STAGES, railOver } from '@/world/art/printer'

const blocks = (...items: string[]) => items.map((item, id) => ({ id, block: blockOf(village, item)! }))
/** As much as a box for a small printer ever has in it, with the longest and the tallest there are. */
const SEVEN = blocks('gate-handle', 'dragon-eggs', 'fender-plugs', 'crane-switch', 'cable-clips', 'net-floats', 'radio-knob')

/** The mat on the smallest phone, on an ordinary one, and the two of them sideways, in art pixels. */
const MATS: [string, number, number][] = [['a small phone', 132, 127], ['an ordinary phone', 187, 280], ['a small phone sideways', 164, 185], ['an ordinary phone sideways', 210, 195]]

/** A brush that only remembers which colours were used, in order. */
function watched() {
  const painted: string[] = []
  const brush = { fillStyle: '', clearRect: () => {}, drawImage: () => {}, fillRect: () => painted.push(brush.fillStyle) }
  return { painted, brush: brush as unknown as Brush }
}

describe('the picture of a plate', () => {
  it.each(MATS)('has seven things and a plate in it on %s, and nothing over anything else', (_, width, height) => {
    // 1. Set up: a box of seven, and a button to add something
    // 2. Do one thing: fit it all in
    const plan = planPlate(width, height, 5, SEVEN, true)

    // 3. Check: the plate, the tray under it and every place in that are inside, and no two places share anything
    const areas = [...plan.places.values(), plan.more!]
    const right = (area: PlatePlan['bed']) => area.x + area.width
    const foot = (area: PlatePlan['bed']) => area.y + area.height
    expect(plan.bed.x).toBeGreaterThanOrEqual(0)
    expect(right(plan.bed)).toBeLessThanOrEqual(width)
    expect(foot(plan.bed)).toBeLessThan(plan.tray!.y)
    for (const area of areas) {
      expect([area.x >= 0, right(area) <= width, area.y > plan.tray!.y, foot(area) <= height]).toEqual([true, true, true, true])
      expect(areas.filter(other => other !== area && other.x < right(area) && area.x < right(other) && other.y < foot(area) && area.y < foot(other))).toEqual([])
    }
  })

  it('has squares a finger can find with a box of thirteen on the smallest phone, and something to take hold of for each of them', () => {
    // 1. Set up: thirteen things, and the mat as it is on that phone
    const thirteen = [...SEVEN, ...SEVEN.slice(0, 6)].map(({ block }, id) => ({ id, block: [3, 2, 1].map((most, side) => Math.min(most, block[side]!)) as unknown as Block }))

    // 2. Do one thing: fit it all in
    const plan = planPlate(138, 144, 6, thirteen)

    // 3. Check: no square is under 22 points by 18, two to a pixel, each has a place, and it is all inside
    expect([plan.scale.across * 2 >= 22, plan.scale.along * 2 >= 18]).toEqual([true, true])
    expect(plan.places.size).toBe(13)
    expect(plan.tray!.y + plan.tray!.height).toBeLessThanOrEqual(144)
  })

  it.each(MATS)('has room at the top for the tallest thing there is, on %s, when that could still be added', (_, width, height) => {
    // 1. Set up: everything anybody could want printed, stood on its end
    const tallest = Math.max(...[...village.parts, ...village.everyday].map(({ block }) => Math.max(...block ?? [1])))

    // 2. Do one thing: fit in a plate of either size with nothing beside it but the button to add something
    const plans = [5, 8].map(size => planPlate(width, height, size, [], true))

    // 3. Check: the rail across the top of it is in the picture, because the time is on the end of that
    for (const { bed, scale } of plans)
      expect(bed.y - tallest * scale.up).toBeGreaterThanOrEqual(8)
  })

  it.each(MATS)('has the top of something for the stall in it on %s, though nothing is left to add', (_, width, height) => {
    // 1. Set up: two flat things out of a box, and something for the stall standing four high beside them
    const mine = blocks('cable-clips', 'radio-knob')
    const forTheStall = { block: [1, 1, 4] as Block, now: [1, 1, 4] as Block, at: { x: 4, y: 0 } }

    // 2. Do one thing: fit it all in, knowing what is on the plate already
    const { bed, scale } = planPlate(width, height, 5, mine, false, [forTheStall])

    // 3. Check: there is room over it for the rail and the time
    expect(bed.y - 4 * scale.up).toBeGreaterThanOrEqual(8)
  })

  it('knows which one you mean: the nearer of two when one hides the other', () => {
    // 1. Set up: a flat thing at the back, with one standing up in front of it that covers half of it
    const [clips] = blocks('cable-clips')
    const plan = planPlate(187, 280, 5, [clips!, { ...clips!, id: 1 }])
    const things = [{ ...clips!, now: [3, 1, 1] as Block, at: { x: 0, y: 1 } }, { ...clips!, id: 1, now: [1, 1, 3] as Block, at: { x: 1, y: 2 } }]
    const on = (x: number, y: number) => ({ ...onBed(plan, { x, y }) })

    // 2. Do one thing: put a finger where they are both, and then on what can still be seen of the one behind
    const found = [on(1.5, 1.5), on(0.5, 1.5)].map(at => thingAt(plan, things, at))

    // 3. Check: the one in front, and then the one behind
    expect(found).toEqual([1, 0])
  })

  it('comes down where it is held, to the square', () => {
    // 1. Set up: a two by two held with its corner over the middle square
    const plan = planPlate(187, 280, 5, blocks('radio-knob'))
    const held = squareAt(plan, onBed(plan, { x: 2, y: 2 }))

    // 2. Do one thing: ask where that would come down
    const at = landing(plan.size, [], [2, 2, 1], held)

    // 3. Check: there
    expect(at).toEqual({ x: 2, y: 2 })
  })

  it('shows where the one in your hand would land, even behind something tall', () => {
    // 1. Set up: something standing at the front, and a flat thing held over the squares behind it, or over some that anybody can see
    const things = [{ id: 0, block: [3, 2, 2] as Block, now: [3, 2, 2] as Block, at: { x: 0, y: 1 } }, { id: 1, block: [3, 1, 1] as Block, now: [3, 1, 1] as Block, at: null }]
    const plan = planPlate(187, 280, 5, things)

    // 2. Do one thing: paint both, and see what is yellow once the tall one has been painted
    const marks = [{ x: 0, y: 0 }, { x: 0, y: 4 }].map((over) => {
      const { painted, brush } = watched()
      paintPlate(brush, plan, { things, madeIn: 'PLA', held: { id: 1, x: 0, y: 0, over, isNoRoom: false }, chosen: null, lifts: new Map(), rail: 2, nozzle: 1, isNeat: false })
      return painted.slice(painted.lastIndexOf(BRASS.lit) + 1).includes(YELLOW)
    })

    // 3. Check: a line round the place that is hidden, over the top of what hides it, and none where there is no need
    expect(marks).toEqual([true, false])
  })
})

describe('a plateful across the room', () => {
  const things = [{ x: 0, block: [2, 2, 2] as Block }, { x: 3, block: [1, 4, 1] as Block }]

  it('stands as high as what is on it, and leaves the rest of the bed bare', () => {
    // 1. Set up: a cube at the left, a flat thing towards the right, and a plate five across
    // 2. Do one thing: see what it goes by
    const key = platefulKey(5, 'PETG', things)

    // 3. Check: two high twice, nothing, one high, nothing
    expect(platefulFrom(key)).toEqual({ madeIn: 'PETG', columns: [2, 2, 0, 1, 0] })
    expect(platefulFrom('radio-knob')).toBeNull()
  })

  it('grows as it prints, with the rail always at the top of it', () => {
    // 1. Set up: the same plateful
    const key = platefulKey(5, 'PETG', things)

    // 2. Do one thing: look at none of it, half of it and all of it
    const rows = [0, 0.5, 1].map(done => rowsOfPlateful(platefulFrom(key)!, done))

    // 3. Check: it goes up, and one thing by itself is drawn as it always was
    expect(rows).toEqual([0, 3, 6])
    expect(railOver(key, PRINT_STAGES)).toBe(6)
    expect(railOver('radio-knob', 9)).toBe(9)
  })
})

describe('a plate in the queue', () => {
  const plate = (kind: Plate['kind']): Plate => ({ id: 'plate-1', kind, plastic: 'PLA', things: [{ item: 'cable-clips', for: 'stall', x: 0, y: 0, block: [3, 1, 1] }] })
  /** For Pat, who is particular about the first layer. */
  const flap: Plate = { ...plate('small'), things: [{ item: 'letterbox-flap', x: 0, y: 0, block: [3, 2, 1] }] }
  const busy: Save['printers'] = [{ id: 'printer-1', kind: 'small', job: { part: 'cable-clips', plastic: 'PLA', for: 'stall', left: 60, takes: 180 } }]
  const idle: Save['printers'] = [{ id: 'printer-1', kind: 'small', job: null }]
  const NONE = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }

  it.each<[string, Partial<Save>, Plate, string]>([
    ['no plastic', { printers: idle, spools: NONE }, plate('small'), 'Not enough PLA yet'],
    ['no printer that is big enough', { printers: idle }, plate('large'), 'Needs a large printer'],
    ['every printer busy', { printers: busy }, plate('small'), 'Waiting for a printer'],
    ['a printer with nothing on', { printers: idle }, plate('small'), 'There’s a printer free for it'],
    ['a first layer', { printers: idle, day: 2, asked: ['letterbox-flap'] }, flap, 'Something to settle at the bench first'],
    ['a first layer, with every printer busy', { printers: busy, day: 2, asked: ['letterbox-flap'] }, flap, 'Waiting for a printer'],
    ['a printer, with the first layer down', { printers: idle, day: 2, asked: ['letterbox-flap'], settled: { 'letterbox-flap': { layer: 'neat' } } }, flap, 'There’s a printer free for it'],
  ])('says what it is waiting for: %s', (_, patch, waiting, words) => {
    // 1. Set up: one plate in the queue
    const save = { ...newGame(1).save, spools: { ...NONE, PLA: 5 }, plates: [waiting], ...patch }

    // 2. Do one thing: ask
    const says = waitsFor(save, waiting)

    // 3. Check: the one thing that would get it going
    expect(says).toBe(words)
  })
})
