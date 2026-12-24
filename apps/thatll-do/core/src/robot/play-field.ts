import type { FieldPlan } from '../fields/types'
import type { Field, Flock } from '../flock/types'
import type { RobotHabits } from './robot-dog'
import { openUp } from '../fields'
import { countHome } from '../flock/flock'
import { STEP } from '../flock/numbers'
import { stepFlock } from '../flock/step'
import { createRobot } from './robot-dog'

export interface RobotGo { home: number, count: number, seconds: number }

/** One go at a field by a robot dog, until they are all home or `most` seconds have gone. */
export function playField(plan: Omit<FieldPlan, 'id' | 'adds' | 'tip'>, count: number, seed: number | string, habits: RobotHabits, most: number): RobotGo {
  return playFlock(openUp(plan, count, seed), habits, most)
}

/** The same for a field that is already open. */
export function playFlock({ field, flock }: { field: Field, flock: Flock }, habits: RobotHabits, most: number): RobotGo {
  const { count } = flock
  const robot = createRobot(habits)
  let home = 0
  while (home < count && flock.seconds < most) {
    stepFlock(flock, field, robot.think(flock, field, STEP), STEP)
    home = countHome(flock)
  }
  return { home, count, seconds: flock.seconds }
}

export function middleOf(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}
