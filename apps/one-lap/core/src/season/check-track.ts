import type { Point } from '../types'
import { STEPS_A_SECOND } from '../car/numbers'
import { driveWithRobot, ROBOTS } from '../lap/robot'
import { isDrivable } from '../track/make-track'
import { kindFor } from './kinds'

/** What a quick lap may take, in seconds. */
const QUICK_LAP = { least: 19, most: 31 }
/** Rounding to whole numbers moves a bend a little. This much is not enough to feel. */
const ROUNDING = 2.5

/**
 * What is wrong with a day's track, as it is saved. Run when a season is made, again on what the database gives back,
 * and never on a phone.
 */
export function problemsWith(day: string, points: readonly Point[]): string[] {
  const { kind } = kindFor(day)
  if (!points.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= kind.field && y <= kind.field))
    return ['Its points are not whole numbers inside the field.']
  if (!isDrivable(points, { tightest: kind.tightest - ROUNDING, room: kind.room - ROUNDING }))
    return ['A bend is too tight, or two stretches are too close.']
  const problems: string[] = []
  const quick = driveWithRobot({ points }, ROBOTS.quick).steps
  if (quick === null || quick < QUICK_LAP.least * STEPS_A_SECOND || quick > QUICK_LAP.most * STEPS_A_SECOND)
    problems.push(`A quick lap takes ${quick === null ? 'for ever' : `${(quick / STEPS_A_SECOND).toFixed(1)} seconds`}.`)
  if (driveWithRobot({ points }, ROBOTS.quick, 'slower').steps === null)
    problems.push('The slower car does not get round.')
  if (driveWithRobot({ points }, ROBOTS.firstGo).steps === null)
    problems.push('Somebody on their first go does not get round.')
  return problems
}

const SPOKES = 48

/** How far out a track goes in each direction from its middle, so two can be compared whichever way up they are. */
function outline(points: readonly Point[]): number[] {
  const middle = points.reduce<[number, number]>(([x, y], point) => [x + point[0] / points.length, y + point[1] / points.length], [0, 0])
  const reach = Array.from<number>({ length: SPOKES }).fill(0)
  for (const [x, y] of points) {
    const spoke = Math.floor((Math.atan2(y - middle[1], x - middle[0]) / (2 * Math.PI) + 1) * SPOKES) % SPOKES
    reach[spoke] = Math.max(reach[spoke]!, Math.hypot(x - middle[0], y - middle[1]))
  }
  const mean = reach.reduce((sum, one) => sum + one, 0) / SPOKES
  return reach.map(one => one / mean)
}

/** Closer than this and people would say they had driven it before. */
export const TOO_ALIKE = 0.115
/** How many days back a new track is compared with. */
export const DAYS_COMPARED = 10

/** How different two tracks look, turned to match as well as they can. 0 is the same track. */
export function differenceBetween(a: readonly Point[], b: readonly Point[]): number {
  const one = outline(a)
  const two = outline(b)
  let least = Number.POSITIVE_INFINITY
  // A quarter turn either way still looks like the same track. More than that, nobody would notice.
  for (let turn = -SPOKES / 4; turn <= SPOKES / 4; turn++)
    least = Math.min(least, one.reduce((sum, reach, i) => sum + Math.abs(reach - two[(i + turn + SPOKES) % SPOKES]!), 0) / SPOKES)
  return least
}
