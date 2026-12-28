import type { Loop, Pace, Robot, Steer, SteerChange } from '@ld/one-lap-core'
import { driveWithRobot, ROBOTS } from '@ld/one-lap-core'
import { isMockBuild } from '@/lib/build'

// For tests and pictures of the game: steering that was written down before, instead of thumbs. Never in a live build.

interface Recorded {
  /** The lap to drive, or a robot to work one out. */
  changes?: SteerChange[]
  robot?: keyof typeof ROBOTS | Robot
  /** Times faster than life. */
  hurry?: number
}

let recorded: Recorded | null = null

if (isMockBuild) {
  Object.assign(globalThis, {
    __oneLapPlaytest: {
      drive: (how: Recorded | null) => {
        recorded = how
      },
    },
  })
}

/** Recorded steering for the lap about to start, if a test has asked for some. */
export function autopilotFor(loop: Loop, pace: Pace): { want: (step: number) => Steer, hurry: number } | null {
  if (!isMockBuild || !recorded)
    return null
  const { robot = 'quick', hurry = 1 } = recorded
  const changes = recorded.changes ?? driveWithRobot(loop, typeof robot === 'string' ? ROBOTS[robot] : robot, pace).changes
  let next = 0
  let steer: Steer = 0
  return {
    hurry,
    want(step) {
      if (changes[next]?.[0] === step)
        steer = changes[next++]![1]
      return steer
    },
  }
}
