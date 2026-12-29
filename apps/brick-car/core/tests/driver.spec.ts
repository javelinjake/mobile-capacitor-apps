import { describe, expect, it } from 'vitest'
import { driveRival, holdLane, LOUNGE_COURSE, nearestOnCourse, traceCourse } from '../src'

const trace = traceCourse(LOUNGE_COURSE)
const spec = { pace: 5, corner: 6, line: 0 }
function on(index: number, over: { yaw?: number, side?: number, speed?: number } = {}) {
  const point = trace[index]!
  const side = over.side ?? 0
  return { x: point.x + point.dz * side, z: point.z - point.dx * side, yaw: Math.atan2(point.dx, point.dz) + (over.yaw ?? 0), speed: over.speed ?? 2 }
}

describe('a rival', () => {
  it('steers back towards the track from either side, and back when pointing the wrong way', () => {
    // Positive steering is left. A car left of the line has to go right.
    expect(driveRival(spec, on(0, { side: 1.5 }), trace, 0).steer).toBeLessThan(0)
    expect(driveRival(spec, on(0, { side: -1.5 }), trace, 0).steer).toBeGreaterThan(0)
    expect(driveRival(spec, on(0, { yaw: 0.5 }), trace, 0).steer).toBeLessThan(0)
  })

  it('speeds up when slow, and brakes when far too fast', () => {
    expect(driveRival(spec, on(0, { speed: 1 }), trace, 0)).toMatchObject({ throttle: 1, brake: 0 })
    const fast = driveRival(spec, on(0, { speed: 9 }), trace, 0)
    expect(fast.throttle).toBe(0)
    expect(fast.brake).toBeGreaterThan(0.5)
  })

  it('only ever asks for what the controls can give', () => {
    for (let index = 0; index < trace.length; index += 3) {
      for (const yaw of [-3, -1, 0, 1, 3]) {
        const { steer, throttle, brake } = driveRival(spec, on(index, { yaw, speed: 6 }), trace, index)
        expect(Math.abs(steer)).toBeLessThanOrEqual(1)
        expect(throttle).toBeGreaterThanOrEqual(0)
        expect(Math.max(throttle, brake)).toBeLessThanOrEqual(1)
      }
    }
  })

  it('keeps its place on the track from tick to tick', () => {
    expect(nearestOnCourse(trace, trace[10]!.x, trace[10]!.z, null)).toBe(10)
    expect(nearestOnCourse(trace, trace[14]!.x, trace[14]!.z, 10)).toBe(14)
    expect(nearestOnCourse(trace, trace[1]!.x, trace[1]!.z, trace.length - 2)).toBe(1)
  })

  it('holds its lane down a hill', () => {
    expect(holdLane(2, { x: 1, z: 0, yaw: 0, speed: 3 }).steer).toBeGreaterThan(0)
    expect(holdLane(2, { x: 2, z: 0, yaw: 0.4, speed: 3 }).steer).toBeLessThan(0)
  })
})
