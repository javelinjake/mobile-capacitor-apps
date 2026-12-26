import { TUBS } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { BIT, layoutFor, mouthOf, tubFor } from '@/features/sorting/layout'
import { BELT } from '@/world/art/beach/tubs'

/** The picture on the four phones it is looked at on, upright and sideways, in art pixels. */
const PHONES = [[160, 146], [187, 285], [149, 188], [181, 195]] as const
const layouts = PHONES.map(([width, height]) => layoutFor(width, height))

describe('where everything is at the belt', () => {
  it('has three whole tubs in a row and the belt above them, on every phone', () => {
    // 1. Set up: the smallest phone and an ordinary one, upright and sideways
    // 2. Do one thing: look for a tub off the edge, one on top of the next, or one in the way of the belt
    const wrong = layouts.filter(({ width, height, lefts, tub, belt }) => lefts[0]! < 0
      || lefts.at(-1)! + tub.wide > width
      || lefts.some((left, index) => index > 0 && left < lefts[index - 1]! + tub.wide)
      || belt + BELT > tub.top
      || tub.top + tub.tall > height)

    // 3. Check: none
    expect(wrong).toEqual([])
  })
})

describe('letting go of a bit', () => {
  it('puts it in the tub it is over, on every phone', () => {
    // 1. Set up: the middle of each tub's mouth, on each phone
    const mouths = layouts.map(layout => layout.lefts.map(left => ({ x: left + layout.tub.wide / 2, y: layout.tub.top + 6 })))

    // 2. Do one thing: let go over each, holding still
    const into = mouths.map((all, phone) => all.map(at => tubFor(layouts[phone]!, at)))

    // 3. Check: that tub, every time
    expect(into).toEqual(PHONES.map(() => [...TUBS]))
  })

  it('puts it back on the belt when it was only being looked at', () => {
    // 1. Set up: where it lies, on each phone
    const lying = layouts.map(({ bit }) => ({ x: bit.x + BIT / 2, y: bit.y + BIT / 2 }))

    // 2. Do one thing: let go near there, holding still, and then going up the page, straight and a bit to one side
    const still = lying.map((at, phone) => tubFor(layouts[phone]!, { x: at.x + 6, y: at.y + 4 }))
    const up = [0.1, 0.9].flatMap(across => lying.map((at, phone) => tubFor(layouts[phone]!, at, { x: across, y: -2 }, 2)))

    // 3. Check: no tub
    expect([...still, ...up]).toEqual(Array.from({ length: PHONES.length * 3 }, () => null))
  })

  it('drops it into the middle of the tub, from just over the top of it', () => {
    // 1. Set up: the middle of each tub, on each phone
    const middles = layouts.map(({ lefts, tub }) => lefts.map(left => left + tub.wide / 2))

    // 2. Do one thing: ask where a bit is as it goes in
    const mouths = layouts.map(layout => TUBS.map(tub => mouthOf(layout, tub)))

    // 3. Check: over the middle of it, and only just higher than the rim
    expect(mouths.map(all => all.map(({ x }) => x + BIT / 2))).toEqual(middles)
    expect(mouths.flatMap((all, phone) => all.map(({ y }) => layouts[phone]!.tub.top - y)).every(above => above > 0 && above < BIT / 2)).toBe(true)
  })

  it('sends it where you flick it: left, down or right', () => {
    // 1. Set up: a quick flick of the thumb each way, let go of before it has gone anywhere much
    const flicks = [{ x: -0.9, y: 0.2 }, { x: 0.05, y: 1.2 }, { x: 0.9, y: 0.2 }]

    // 2. Do one thing: let go of it on each phone
    const into = layouts.map(layout => flicks.map(speed => tubFor(layout, { x: layout.bit.x + BIT / 2, y: layout.bit.y + BIT / 2 }, speed, 2)))

    // 3. Check: the tub on that side, and the middle one for down
    expect(into).toEqual(PHONES.map(() => [...TUBS]))
  })
})
