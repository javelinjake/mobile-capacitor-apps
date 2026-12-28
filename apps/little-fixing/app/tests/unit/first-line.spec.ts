import { LAYER } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { beadOf } from '@/features/bench/layer/plan'

const thicknesses = Array.from({ length: LAYER.nozzleHighest * 10 + 1 }, (_, tenth) => tenth / 10)

describe('how the first line is drawn', () => {
  it('is flat all through the good part of it, and looks wrong as soon as it is wrong', () => {
    // 1. Set up: every thickness a line can come out
    const isGood = (thick: number) => Math.abs(thick - LAYER.rightGap) <= LAYER.bandEitherSide

    // 2. Do one thing: see how each is drawn
    const looks = thicknesses.map(thick => ({ thick, isFlat: beadOf(thick).look === 'flat' }))

    // 3. Check: flat is what is good, and nothing else is
    expect(looks.filter(({ thick, isFlat }) => isFlat !== isGood(thick))).toEqual([])
  })

  it('goes from squashed to flat to loops with no jump anywhere', () => {
    // 1. Set up: every thickness, a tenth of a step apart
    const beads = thicknesses.map(beadOf)

    // 2. Do one thing: measure the biggest change from one to the next
    const jumps = beads.slice(1).flatMap((bead, index) => {
      const before = beads[index]!
      return [bead.tall - before.tall, bead.wide - before.wide, bead.loops - before.loops].map(Math.abs)
    })

    // 3. Check: hardly any of the height of a good line
    expect(Math.max(...jumps)).toBeLessThan(0.06)
  })
})
