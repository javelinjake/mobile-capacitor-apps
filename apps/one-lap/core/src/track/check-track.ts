import type { Pace, Point, Track } from '../types'
import { STEPS_A_SECOND } from '../car/numbers'
import { replay } from '../lap/replay'
import { driveWithRobot, ROBOTS } from '../lap/robot'
import { starsFor, starTimes } from '../stars/star-times'
import { feelOf, KINDS } from './kinds'
import { isDrivable } from './make-track'

/** What a quick lap may take, in seconds. */
const QUICK_LAP = { least: 19, most: 31 }
/** Rounding to whole numbers moves a bend a little. This much is not enough to feel. */
const ROUNDING = 2.5

const PACES: readonly Pace[] = ['normal', 'slower']

/**
 * What is wrong with a track, as it is saved. Run when a season or the levels are made, again on what the database gives
 * back, and never on a phone.
 */
export function problemsWith({ id, points, quick }: Pick<Track, 'id' | 'points' | 'quick'>): string[] {
  const kind = KINDS[feelOf(id)]
  if (!points.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= kind.field && y <= kind.field))
    return ['Its points are not whole numbers inside the field.']
  if (!isDrivable(points, { tightest: kind.tightest - ROUNDING, room: kind.room - ROUNDING }))
    return ['A bend is too tight, or two stretches are too close.']
  const problems: string[] = []
  for (const pace of PACES) {
    const { steps, changes } = quick[pace]
    const again = replay({ points }, changes, pace)
    if (again !== steps)
      problems.push(`Its quick lap (${pace}) takes ${again ?? 'for ever'} and not ${steps}.`)
    const untouched = replay({ points }, [], pace)
    if (untouched !== null && starsFor(untouched, starTimes(steps)) > 0)
      problems.push(`A car nobody steers earns a star (${pace}).`)
  }
  const seconds = quick.normal.steps / STEPS_A_SECOND
  if (seconds < QUICK_LAP.least || seconds > QUICK_LAP.most)
    problems.push(`A quick lap takes ${seconds.toFixed(1)} seconds.`)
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
/** How many tracks back a new one is compared with. */
export const TRACKS_COMPARED = 10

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
