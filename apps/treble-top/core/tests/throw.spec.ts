import type { Hold } from '../src/throw/sight'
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
  const follow = (hold: Hold, points: readonly TimedPoint[]) => points.reduce(moveHold, hold)
  const rested = () => takeHold(AIM, finger(195, 600, 0))
  /** A point every 10 ms, going this far at a steady speed. */
  const slide = ({ x, y, t }: TimedPoint, across: number, down: number, ms: number) => Array.from({ length: ms / 10 }, (_, i) => {
    const share = (i + 1) * 10 / ms
    return finger(x + across * share, y + down * share, t + ms * share)
  })
  /** How a thumb really flicks: from still, quicker and quicker, until it lifts. */
  const flickFrom = ({ x, y, t }: TimedPoint, ms: number, length = 140) => Array.from({ length: ms / 10 }, (_, i) =>
    finger(x, y - length * ((i + 1) * 10 / ms) ** 2, t + (i + 1) * 10))
  const inMm = (pixels: number) => pixels / SIGHT.pixelsPerMm * SIGHT.gain

  it.each([[80, 'a snap'], [150, 'an ordinary one'], [250, 'a lazy one']])('stays exactly where it is all through a flick of %i ms, %s', (ms) => {
    let hold = rested()
    for (const point of flickFrom(finger(195, 600, 0), ms)) {
      hold = moveHold(hold, point)
      expect(aimOf(hold)).toMatchObject(AIM)
    }
    expect(letGo(hold, ms + 5)!.aim).toEqual(AIM)
  })

  it('follows a slow finger, a little less far, less the few pixels it takes to unlock', () => {
    const across = aimOf(follow(rested(), slide(finger(195, 600, 0), 60, 0, 400)))
    expect(across.x).toBeCloseTo(inMm(60 - SIGHT.slideFrom), 0)
    expect(across.y).toBeCloseTo(AIM.y)
  })

  it('waits a moment to follow one going up, in case it is a flick, and then makes it up without a jump', () => {
    let hold = rested()
    let biggest = 0
    for (const point of slide(finger(195, 600, 0), 0, -60, 400)) {
      const before = aimOf(hold)
      hold = moveHold(hold, point)
      biggest = Math.max(biggest, distance({ x: 0, y: aimOf(hold).y - before.y }))
    }
    expect(AIM.y - aimOf(hold).y).toBeCloseTo(inMm(60 - SIGHT.slideFrom), 0)
    expect(biggest).toBeLessThan(5)
  })

  it('takes no notice of a finger that wobbles on the spot', () => {
    const wobble = Array.from({ length: 60 }, (_, i) => finger(195 + Math.sin(i) * 4, 600 + Math.cos(i) * 4, i * 10))
    expect(aimOf(follow(rested(), wobble))).toMatchObject(AIM)
  })

  it('stops at the edge of the board', () => {
    expect(distance(aimOf(follow(rested(), slide(finger(195, 600, 0), 800, 0, 4000))))).toBeCloseTo(SIGHT.furthest)
  })

  it('locks again where a slide comes to rest, so a flick after it changes nothing', () => {
    const slid = follow(rested(), slide(finger(195, 600, 0), 40, 0, 300))
    const flicked = follow(slid, flickFrom(finger(235, 600, 300 + SIGHT.restMs), 200))
    expect(letGo(flicked, 705)!.aim.x).toBeCloseTo(aimOf(slid).x)
    expect(letGo(flicked, 705)!.aim.y).toBeCloseTo(AIM.y)
  })

  it('goes back to where it was when a flick comes straight out of a slide', () => {
    const slid = follow(rested(), slide(finger(195, 600, 0), 40, 0, 300))
    const flicked = follow(slid, flickFrom(finger(235, 600, 300), 200))
    const { aim } = letGo(flicked, 505)!
    expect(aim.y).toBeCloseTo(AIM.y)
    expect(aim.x).toBeGreaterThan(aimOf(slid).x - 10)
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
