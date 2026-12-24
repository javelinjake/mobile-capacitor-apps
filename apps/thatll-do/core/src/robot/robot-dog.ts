import type { Field, Flock } from '../flock/types'
import type { Group } from './groups'
import { nearestWay } from '../flock/crossings'
import { countHome } from '../flock/flock'
import { findWay } from './find-way'
import { backAt, groupsToFetch, widthOf } from './groups'

/**
 * A dog that plays by itself, so every field can be tried hundreds of times with no screen. It does what a real one is
 * taught: fetch the group that is furthest away and join it to the rest, and once they are together, work from side to
 * side behind them.
 */
export interface RobotHabits {
  /** Seconds between changing its mind. A person is closer to the slow one. */
  thinksEvery: number
}

export const QUICK: RobotHabits = { thinksEvery: 0.12 }
export const SLOW: RobotHabits = { thinksEvery: 0.48 }

export interface Robot {
  /** Where the dog should make for now. Give it to `stepFlock`. */
  think: (flock: Flock, field: Field, dt: number) => Place
}

interface Place { x: number, y: number }

/** How it works. Tuned by watching what gets big flocks home. */
const WORK = {
  /** How close it stands behind the back edge of a group, before the field is scaled. */
  behind: 40,
  /** How far it sweeps from side to side while driving, as a share of the group's width, and how fast. */
  sweep: 0.6,
  sweepSpeed: 0.7,
  /** It backs off when a group has not moved this far in this many seconds, for this long. */
  stuckWithin: 24,
  stuckFor: 6,
  backsOffFor: 1.5,
}

/** Where a group has to go next: the gate home, or the way through the wall above it. */
function gateFor(group: Place, field: Field): Place {
  const next = field.crossings.filter(crossing => group.y > crossing.y).at(-1)
  if (!next)
    return { x: (field.gate[0] + field.gate[1]) / 2, y: field.wallY - 10 }
  const [from, to] = nearestWay(next, group.x)
  const inside = Math.min((to - from) / 2, 60 * field.scale)
  return { x: Math.min(to - inside, Math.max(from + inside, group.x)), y: next.y - next.half }
}

const between = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y)

export function createRobot({ thinksEvery }: RobotHabits): Robot {
  let untilThinks = 0
  let aim: Place = { x: 0, y: 0 }
  /** When it last got somewhere, and how things stood. Pinning sheep in a corner gets nobody anywhere. */
  let since = 0
  let stood = { home: 0, x: 0, y: 0 }
  let backsOffUntil = 0
  /** One sheep in the group being fetched, so it finishes one job before starting the next. */
  let fetching = -1

  /** Which group to move, and where to. */
  function choose(flock: Flock, field: Field): { group: Group, goal: Place } | null {
    const groups = groupsToFetch(flock, field)
    if (groups.length === 0)
      return null
    const main = groups.reduce((best, group) => group.sheep.length > best.sheep.length ? group : best)
    const toGo = between(main, gateFor(main, field))
    // Any that are well ahead can wait: the rest will pick them up on the way.
    const others = groups.filter(group => group !== main && between(group, gateFor(group, field)) > toGo * 0.6)
    if (others.length === 0)
      return { group: main, goal: gateFor(main, field) }
    const current = others.find(group => group.sheep.includes(fetching))
    const group = current ?? others.reduce((best, other) => between(other, flock.dog) < between(best, flock.dog) ? other : best)
    fetching = group.sheep[0]
    const gate = gateFor(group, field)
    // Not worth taking back to the rest when the gate is nearer.
    return { group, goal: between(group, gate) < between(group, main) * 0.8 ? gate : main }
  }

  /** A good dog knows when to back off and let them come out by themselves. */
  function isStuck(flock: Flock, field: Field, group: Group): boolean {
    const now = flock.seconds
    if (now < backsOffUntil)
      return true
    const home = countHome(flock)
    if (home !== stood.home || between(group, stood) > WORK.stuckWithin * field.reach) {
      stood = { home, x: group.x, y: group.y }
      since = now
    }
    if (now - since < WORK.stuckFor)
      return false
    since = now + WORK.backsOffFor
    backsOffUntil = now + WORK.backsOffFor
    return true
  }

  function decide(flock: Flock, field: Field): Place {
    const { dog } = flock
    const job = choose(flock, field)
    if (!job)
      return { x: dog.x, y: dog.y }
    const { group, goal } = job
    if (isStuck(flock, field, group))
      return { x: (field.width + dog.x) / 3, y: (dog.y + field.height) / 2 - 60 }
    const away = between(group, goal) || 1
    const dx = (group.x - goal.x) / away
    const dy = (group.y - goal.y) / away
    const side = widthOf(group, flock, dx, dy)
    // A real dog works from side to side across the back, so the edges keep up with the middle.
    const sweep = Math.sin(flock.seconds * WORK.sweepSpeed) * side * WORK.sweep
    const gap = backAt(group, flock, dx, dy, sweep, 30) + WORK.behind * field.reach
    const spot = { x: group.x + dx * gap - dy * sweep, y: group.y + dy * gap + dx * sweep }
    // Behind them and on their side of any wall.
    let top = field.wallY + 16
    let bottom = field.height - 10
    for (const { y, half } of field.crossings) {
      if (y < group.y)
        top = Math.max(top, y + half + 6)
      else
        bottom = Math.min(bottom, y - half - 6)
    }
    spot.x = Math.min(field.width - 10, Math.max(10, spot.x))
    spot.y = Math.min(bottom, Math.max(top, spot.y))
    return findWay(flock, field, group, dog, spot)
  }

  return {
    think(flock, field, dt) {
      untilThinks -= dt
      if (untilThinks <= 0) {
        untilThinks = thinksEvery
        aim = decide(flock, field)
      }
      // The same as a thumb: a direction, and how far it is dragged. No further ahead than a player can ask for.
      const { dog } = flock
      const away = between(aim, dog) || 1
      const far = Math.min(36 * field.reach, away)
      return { x: dog.x + (aim.x - dog.x) / away * far, y: dog.y + (aim.y - dog.y) / away * far }
    },
  }
}
