import { driveWithRobot, replay, ROBOTS } from '@ld/one-lap-core'
import { describe, expect, it } from 'vitest'
import { startLap } from '@/features/drive/lap-under-way'
import { createThumbs } from '@/features/drive/thumbs'
import { steeringFrom, TRACK } from './laps'

const written = driveWithRobot(TRACK, ROBOTS.quick)

/** Drives the written-down lap on a screen whose frames come this far apart. */
function driveAt(frame: (n: number) => number) {
  const lap = startLap(TRACK, 'normal')
  const want = steeringFrom(written.changes)
  for (let n = 0; !lap.car.isDone && n < 40_000; n++)
    lap.advance(frame(n), want)
  return lap
}

describe('a lap on different screens', () => {
  const screens: Array<[string, (n: number) => number]> = [
    ['60 frames a second', () => 1000 / 60],
    ['90 frames a second', () => 1000 / 90],
    ['120 frames a second', () => 1000 / 120],
    ['frames that come when they feel like it', n => [4, 17, 33, 8, 50, 16.7, 2][n % 7]!],
  ]
  it.each(screens)('takes the same time at %s', (_, frame) => {
    const lap = driveAt(frame)
    expect(lap.car.t).toBe(written.steps)
    expect(lap.changes).toEqual(written.changes)
  })

  it('is the time the server works out from what it is sent', () => {
    expect(replay(TRACK, driveAt(() => 1000 / 60).changes, 'normal')).toBe(written.steps)
  })

  it('waits for a phone that stops for a while, and does not leap on', () => {
    const lap = startLap(TRACK, 'normal')
    lap.advance(5000, () => 0)
    expect(lap.car.t).toBe(12)
  })

  it('gives up after two minutes going round in a circle', () => {
    const lap = startLap(TRACK, 'normal')
    for (let n = 0; n < 130 * 60 && !lap.isLost; n++)
      lap.advance(1000 / 60, () => 1)
    expect(lap.isLost).toBe(true)
    expect(lap.car.isDone).toBe(false)
  })
})

describe('thumbs', () => {
  const MIDDLE = 195

  it('turn while a side is held, and straighten up when it is let go', () => {
    const thumbs = createThumbs()
    expect(thumbs.want()).toBe(0)
    thumbs.press(1, 40, MIDDLE)
    expect(thumbs.want()).toBe(-1)
    thumbs.lift(1)
    expect(thumbs.want()).toBe(0)
    thumbs.press(2, 300, MIDDLE)
    expect(thumbs.want()).toBe(1)
  })

  it('go straight on with both down, and carry on turning when one comes up', () => {
    const thumbs = createThumbs()
    thumbs.press(1, 40, MIDDLE)
    thumbs.press(2, 300, MIDDLE)
    expect(thumbs.want()).toBe(0)
    thumbs.lift(1)
    expect(thumbs.want()).toBe(1)
  })

  it('do not change sides by drifting over the middle', () => {
    const thumbs = createThumbs()
    thumbs.press(1, 180, MIDDLE)
    thumbs.move(1, 260)
    expect(thumbs.want()).toBe(-1)
  })

  it('slide: one thumb anywhere, and turning round never means going all the way back', () => {
    const thumbs = createThumbs()
    thumbs.setSteering('slide')
    thumbs.press(1, 300, MIDDLE)
    expect(thumbs.want()).toBe(0)
    thumbs.move(1, 200)
    expect(thumbs.want()).toBe(-1)
    thumbs.move(1, 230)
    expect(thumbs.want()).toBe(1)
    thumbs.lift(1)
    expect(thumbs.want()).toBe(0)
  })

  it('answer to the arrow keys, and to nothing once the app has been left', () => {
    const thumbs = createThumbs()
    thumbs.key('left', true)
    expect(thumbs.want()).toBe(-1)
    thumbs.key('right', true)
    expect(thumbs.want()).toBe(0)
    thumbs.letGo()
    expect(thumbs.want()).toBe(0)
  })
})
