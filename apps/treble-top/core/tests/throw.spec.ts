import type { TimedPoint } from '../src/throw/types'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { distance } from '../src/board/board'
import { SIGHT, THROW } from '../src/numbers'
import { BAR_GOOD, barAt, flickFromBar } from '../src/throw/bar'
import { howItFelt, readFlick, strengthFrom, withStrength } from '../src/throw/flick'
import { land } from '../src/throw/land'
import { aimOf, letGo, moveHold, nudge, takeHold } from '../src/throw/sight'

const AIM = { x: 0, y: -103 }
/** No luck at all: the three rolls add up to the middle. */
const steady = () => 0.5

/** A finger going this fast and this way for as long as the game reads, one point every 10 ms. */
function swipe({ speed = THROW.goodSpeed, angle = 0, ms = 90 }: { speed?: number, angle?: number, ms?: number } = {}): TimedPoint[] {
  return Array.from({ length: ms / 10 + 1 }, (_, i) => ({
    x: 195 + Math.sin(angle) * speed * i * 10,
    y: 700 - Math.cos(angle) * speed * i * 10,
    t: 1000 + i * 10,
  }))
}

const landed = (points: TimedPoint[]) => land(AIM, readFlick(points)!, steady)

describe('a flick', () => {
  it('lands within 9 mm of the sight when it is good and straight, whatever the luck', () => {
    const { next } = createRng(1)
    for (let i = 0; i < 2000; i++) {
      const spot = land(AIM, readFlick(swipe())!, next)
      expect(Math.abs(spot.x - AIM.x)).toBeLessThan(9)
      expect(Math.abs(spot.y - AIM.y)).toBeLessThan(9)
    }
  })

  it('lands about 9 mm higher when it is a tenth quicker', () => {
    expect(landed(swipe({ speed: THROW.goodSpeed * 1.1 })).y - AIM.y).toBeCloseTo(-8.5, 0)
  })

  it('lands about 7 mm to the side when it is five degrees off', () => {
    expect(landed(swipe({ angle: 5 * Math.PI / 180 })).x).toBeCloseTo(7, 0)
  })

  it('misses by the same amount, one way or the other, at twice the speed and half of it', () => {
    const high = AIM.y - landed(swipe({ speed: THROW.goodSpeed * 2 })).y
    const low = landed(swipe({ speed: THROW.goodSpeed / 2 })).y - AIM.y
    expect(high).toBeCloseTo(low)
  })

  it('carries on the way it was curling: out to the right and back lands to the left', () => {
    const curled = swipe().map((point, i) => ({ ...point, x: point.x + Math.sin(i / 9 * Math.PI) * 10 }))
    expect(landed(curled).x).toBeLessThan(AIM.x - 3)
  })

  it('only reads the last 90 ms, so sliding about first makes no difference', () => {
    const slide = Array.from({ length: 30 }, (_, i) => ({ x: 100 + i * 3, y: 700, t: i * 30 }))
    expect(readFlick([...slide, ...swipe()])!.speed).toBeCloseTo(THROW.goodSpeed)
  })

  it.each([
    ['a tap', [{ x: 195, y: 700, t: 0 }]],
    ['a tap that wobbles', [{ x: 195, y: 700, t: 0 }, { x: 198, y: 690, t: 60 }]],
    ['a sideways swipe', swipe({ angle: Math.PI / 2 })],
    ['a swipe down', swipe({ angle: Math.PI })],
    ['no time at all', [{ x: 195, y: 700, t: 0 }, { x: 195, y: 500, t: 5 }]],
    ['nothing', []],
  ])('is not a throw, and costs nothing, when it is %s', (_, points) => {
    expect(readFlick(points)).toBeNull()
  })

  it('says how it felt', () => {
    const felt = (speed: number) => howItFelt(readFlick(swipe({ speed }))!)
    expect([felt(1), felt(THROW.goodSpeed), felt(2.4)]).toEqual(['soft', 'good', 'hard'])
  })
})

describe('flick strength', () => {
  it('is learnt from the middle one of the warm-up throws, so one wild one does not count', () => {
    const flicks = [1.1, 5, 1.0].map(speed => readFlick(swipe({ speed }))!)
    const strength = strengthFrom(flicks)
    expect(strength).toBeCloseTo(0.7)
    expect(howItFelt(withStrength(flicks[0]!, strength))).toBe('good')
  })

  it('stays the usual with nothing to go on, and within reason with something silly', () => {
    expect(strengthFrom([])).toBe(1)
    expect(strengthFrom([readFlick(swipe({ speed: 40 }))!])).toBe(1.6)
  })
})

describe('the sight', () => {
  const finger = (x: number, y: number, t: number) => ({ x, y, t })

  it('follows a slow finger, a little less far', () => {
    const hold = moveHold(takeHold(AIM, finger(195, 600, 0)), finger(205, 600, 100))
    expect(aimOf(hold).x).toBeCloseTo(10 / SIGHT.pixelsPerMm * SIGHT.gain)
    expect(aimOf(hold).y).toBe(AIM.y)
  })

  it('takes no notice of a quick one', () => {
    const hold = moveHold(takeHold(AIM, finger(195, 600, 0)), finger(195, 540, 20))
    expect(aimOf(hold)).toEqual(AIM)
  })

  it('stops at the edge of the board', () => {
    let hold = takeHold(AIM, finger(195, 600, 0))
    for (let i = 1; i <= 200; i++)
      hold = moveHold(hold, finger(195 + i * 4, 600, i * 20))
    expect(distance(aimOf(hold))).toBeCloseTo(SIGHT.furthest)
  })

  it('throws from where it was before the flick dragged it', () => {
    let hold = takeHold(AIM, finger(195, 700, 0))
    hold = moveHold(hold, finger(215, 700, 200))
    const restedAt = aimOf(hold)
    // The start of the flick: slow enough to move the sight.
    hold = moveHold(hold, finger(215, 690, 240))
    expect(aimOf(hold)).not.toEqual(restedAt)
    for (let i = 1; i <= 9; i++)
      hold = moveHold(hold, finger(215, 690 - i * 15.5, 240 + i * 10))
    expect(letGo(hold, 335)!.aim).toEqual(restedAt)
  })

  it('does nothing when the finger lifts without a flick', () => {
    expect(letGo(takeHold(AIM, finger(195, 700, 0)), 50)).toBeNull()
  })

  it('does nothing when the finger flicked, stopped, and then lifted', () => {
    let hold = takeHold(AIM, finger(195, 700, 0))
    for (let i = 1; i <= 9; i++)
      hold = moveHold(hold, finger(195, 700 - i * 15.5, i * 10))
    expect(letGo(hold, 90 + THROW.readMs - 1)).not.toBeNull()
    expect(letGo(hold, 90 + THROW.readMs)).toBeNull()
  })

  it('moves with the arrow keys, as far as the numbers', () => {
    expect(nudge(AIM, 1, 0)).toEqual({ x: 6, y: -103 })
    expect(nudge({ x: 0, y: -149 }, 0, -1)).toEqual({ x: 0, y: -150 })
  })
})

describe('tap to throw', () => {
  it('goes from one end of the bar to the other and back', () => {
    expect([0, 375, 750, 1125, 1500].map(barAt)).toEqual([1, 0, -1, 0, 1])
  })

  it('throws with good weight anywhere in the green, and not outside it', () => {
    const felt = (position: number) => howItFelt(flickFromBar(position, steady))
    expect([-0.99, 0, 0.99].map(share => felt(share * BAR_GOOD))).toEqual(['good', 'good', 'good'])
    expect([-1.01, 1.01].map(share => felt(share * BAR_GOOD))).toEqual(['soft', 'hard'])
  })
})
