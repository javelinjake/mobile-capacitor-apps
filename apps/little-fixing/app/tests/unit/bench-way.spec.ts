import type { Pose, View } from '@/features/bench/way/see'
import { everyPart, find, LAYS, lying, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { modelOf } from '@/features/bench/way/models'
import { bentAt, LONGEST_BEND, moved, nearestLay, settledAt, START, turnOf, weakest } from '@/features/bench/way/motion'
import { planWay } from '@/features/bench/way/paint-way'
import { LINE, look, newSeen, PROP_LIT, PROP_SHADE } from '@/features/bench/way/see'
import { hanging, PLASTIC, PROP, propped, smoothed, solidOf } from '@/features/bench/way/solid'

const TURNED = everyPart(village).filter(({ way }) => way)
const solidFor = (id: string) => solidOf(modelOf(id), find(village, id).way!)
const LYING: Pose = { turn: 0, lift: 0, bend: 0, broken: null, hasProps: false }

/** What there is to see of a part on a phone, and the highest and lowest of it. */
function seen(id: string, pose: Partial<Pose>) {
  const { solid, onProps, view } = planWay(195, 220, id, find(village, id).way!)
  const found = newSeen(view)
  look(pose.hasProps ? onProps : solid, { ...LYING, ...pose }, view, found)
  return { ...found, view }
}
const places = (marks: Uint8Array, { width }: View) => [...marks].flatMap((mark, index) => mark ? [{ x: index % width, y: Math.floor(index / width), mark }] : [])

describe('a part drawn on the bed', () => {
  it('hangs over nothing just when the rules say it needs props, for every repair and every way of laying it', () => {
    // 1. Set up: every part with a way up, laid all three ways, and which of those want props
    const wanted = TURNED.map(({ id, way }) => [id, LAYS.filter(lay => lying(way!, lay).needsProps)])

    // 2. Do one thing: look for anything in the drawing that has nothing under it
    const drawn = TURNED.map(({ id }) => [id, LAYS.filter(lay => hanging(solidFor(id), lay) > 0)])

    // 3. Check: the picture and the rules say the same
    expect(drawn).toEqual(wanted)
  })

  it('has a prop from the bed to it wherever it hangs, and none when it does not', () => {
    // 1. Set up: a stall peg, which sticks out over nothing when it is on its side
    const solid = solidFor('stall-pegs')

    // 2. Do one thing: put props under it, on its side and flat
    const [side, flat] = (['side', 'flat'] as const).map(lay => propped(solid, lay).cubes)

    // 3. Check: there are some on its side and none when it is flat, and nothing of the peg itself has gone
    expect(side!.filter(cube => cube === PROP).length).toBeGreaterThan(20)
    expect(flat!.includes(PROP)).toBe(false)
    expect(side!.filter(cube => cube === PLASTIC)).toHaveLength(solid.cubes.filter(cube => cube === PLASTIC).length)
  })

  it('goes up a slope in smaller steps than it was drawn in', () => {
    // 1. Set up: a slope
    const slope = ['#...', '##..', '###.', '####']

    // 2. Do one thing: halve the squares
    const fine = smoothed(slope)

    // 3. Check: twice as many each way, and never two squares wider all at once without one in between
    expect(fine).toEqual(['##......', '###.....', '###.....', '#####...', '#####...', '#######.', '########', '.#######'])
  })

  it('fits on the mat whichever way it goes, on a small phone held either way up', () => {
    // 1. Set up: the smallest pictures there are
    const mats = [[152, 88], [140, 150], [110, 160]] as const

    // 2. Do one thing: draw every part on each, all three ways up, and look at how much is against the edge
    const cut = mats.flatMap(([width, height]) => TURNED.flatMap(({ id, way }) => LAYS.flatMap((lay) => {
      const { solid, view } = planWay(width, height, id, way!)
      const found = newSeen(view)
      look(solid, { ...LYING, turn: turnOf(lay) }, view, found)
      const all = places(found.marks, view)
      return all.length < 60 || all.some(({ x, y }) => x === 0 || y === 0 || x === width - 1 || y === height - 1) ? [`${id} ${lay} ${width}`] : []
    })))

    // 3. Check: none of it, and there is always something to see
    expect(cut).toEqual([])
  })

  it('has level layers however it is turned, with the same distance between them', () => {
    // 1. Set up: a peg standing up, where every layer goes round it like a ring
    const { marks, view } = seen('stall-pegs', { turn: turnOf('standing') })

    // 2. Do one thing: go down the middle of it, and note each place there is a line
    const lines = places(marks, view).filter(({ x, mark }) => x === view.centre[0] - 6 && mark > LINE && mark < PROP_LIT).map(({ y }) => y)

    // 3. Check: one every four pixels, but for where the stem comes down onto the head, which is nearer to you
    const apart = lines.slice(1).map((y, index) => y - lines[index]!)
    expect(apart.length).toBeGreaterThan(12)
    expect(apart.filter(gap => gap !== 4).length).toBeLessThanOrEqual(2)
  })

  it('shows its props only when it is down on them', () => {
    // 1. Set up: a stall peg on its side
    const turn = turnOf('side')

    // 2. Do one thing: look at it with them and without
    const [on, off] = [true, false].map(hasProps => places(seen('stall-pegs', { turn, hasProps }).marks, seen('stall-pegs', {}).view).filter(({ mark }) => mark === PROP_LIT || mark === PROP_SHADE).length)

    // 3. Check: some, and none
    expect(on).toBeGreaterThan(20)
    expect(off).toBe(0)
  })

  it('has a gap right through it once it has come apart', () => {
    // 1. Set up: a claw finger standing up, which is the way that snaps
    const turn = turnOf('standing')
    const whole = seen('claw-finger', { turn })

    // 2. Do one thing: let it come apart
    const broken = seen('claw-finger', { turn, broken: { at: weakest(solidFor('claw-finger')), gone: 1 } })

    // 3. Check: the loose end is higher than the top of it was, or further over, and the bottom has not moved
    const [before, after] = [places(whole.marks, whole.view), places(broken.marks, broken.view)]
    expect(Math.max(...after.map(({ x }) => x))).toBeGreaterThan(Math.max(...before.map(({ x }) => x)))
    expect(Math.max(...after.map(({ y }) => y))).toBe(Math.max(...before.map(({ y }) => y)))
  })
})

describe('turning it and bending it', () => {
  it('comes to rest exactly where it was going, the short way round, and then stops', () => {
    // 1. Set up: one in your hand, wanted standing up, which is a third of a turn back or two thirds on
    let motion = START
    const wants = { lay: 'standing', isHeld: false } as const

    // 2. Do one thing: let two seconds go by
    const turns = Array.from({ length: 120 }, () => {
      motion = moved(motion, wants, 1000 / 60)
      return motion.turn
    })

    // 3. Check: it went back, it is there, it is down, and nothing changes any more
    expect(Math.max(...turns)).toBeLessThanOrEqual(0)
    expect(motion).toEqual({ turn: -120, lift: 0, bending: null })
    expect(moved(motion, wants, 16)).toBe(motion)
  })

  it('clicks into whichever way it is nearest to, however many times it has been round', () => {
    // 1. Set up: a few places to let go of it
    const turns = [0, 59, 61, 180, 240, 301, 361, -61, -950]

    // 2. Do one thing: see how it would lie
    const lays = turns.map(nearestLay)

    // 3. Check: the nearest third every time
    expect(lays).toEqual(['flat', 'flat', 'side', 'standing', 'standing', 'flat', 'flat', 'standing', 'side'])
  })

  it('springs back to where it was when it holds, and stays apart when it does not', () => {
    // 1. Set up: the moments of bending one
    const moments = Array.from({ length: 11 }, (_, index) => index / 10 * LONGEST_BEND)

    // 2. Do one thing: bend one that holds and one that does not
    const [holds, snaps] = [true, false].map(isStrong => moments.map(ms => bentAt(ms, isStrong, 28)))

    // 3. Check: one goes over a long way and ends straight. The other goes less far, and ends in two
    expect(Math.max(...holds!.map(({ bend }) => bend))).toBeGreaterThan(5)
    expect(holds!.at(-1)).toEqual({ bend: 0, gone: null })
    expect(holds!.every(({ gone }) => gone === null)).toBe(true)
    expect(snaps!.at(-1)!.gone).toBe(1)
  })

  it('is there at once with "Steady lights" on, with nothing in between', () => {
    // 1. Set up: one in your hand, that somebody has just bent
    const motion = { ...START, bending: 0 }

    // 2. Do one thing: put it down upright
    const after = settledAt({ lay: 'standing', isHeld: false }, motion)

    // 3. Check: turned, down, and at the end of the bending
    expect(after).toEqual({ turn: -120, lift: 0, bending: LONGEST_BEND })
  })
})
