import type { pancakeGame } from '@ld/little-fixing-core'
import { pancakeGame as game } from '@ld/little-fixing-core'

/** The race while it is being run: where you are and where your pancake is, from one frame to the next. Nothing in here is drawn. */

type Mark = pancakeGame.Mark
type Flip = pancakeGame.Flip

export interface Flight {
  height: pancakeGame.Height
  /** Seconds up, and how many there are of them. */
  seconds: number
  of: number
  /** What will come of it, once you have had your say. */
  comesDown: 'in' | 'out' | null
}

export interface Race {
  pace: pancakeGame.Pace | null
  gone: number
  flips: readonly Flip[]
  flight: Flight | null
  /** Walking, and how high you have said. It goes up when you get to the chalk. */
  choice: pancakeGame.Height | null
  /** Walking, and stopped for a look at what came of the last one. */
  isStopped: boolean
}

export const NOT_OFF_YET: Race = { pace: null, gone: 0, flips: [], flight: null, choice: null, isStopped: false }

/** How far either side of the chalk is near enough, in tiles, and how far you get while it is in the air. */
const NEAR = 1.3
const PAST_IT = 0.4
const MEANWHILE = 1.8
/** Tiles a second, for somebody who has said that they are walking it, and once they have made their mind up. */
const [STROLL, STRIDES] = [4.5, 9]
/** Seconds, for a flip that nobody has to catch. */
const EASY = { low: 0.8, high: 1.25 }

/** After the app was shut half way round: just past the last chalk mark there was, and stopped, so that nobody is running before they have looked. */
export function carriedOn(before: ReturnType<typeof game.fromBookmark>, course: readonly Mark[]): Race {
  const last = before && course[before.flips.length - 1]
  return last ? { ...NOT_OFF_YET, ...before, gone: last.at + MEANWHILE, isStopped: true } : NOT_OFF_YET
}

export const isHome = ({ gone, flight }: Race) => gone >= game.FINISH && !flight
export function isAtTheChalk({ gone, flips, flight }: Race, course: readonly Mark[]) {
  const mark = course[flips.length]
  return !flight && mark !== undefined && gone >= mark.at - NEAR
}

/** Your pancake has come down, one way or the other. */
function landed(race: Race, grip: pancakeGame.GripId, wasRight: boolean): Race {
  return { ...race, flight: null, choice: null, flips: [...race.flips, game.flipped(grip, wasRight, race.flips)], isStopped: race.pace === 'walk' }
}

/** Up it goes, for somebody running. */
export function tossed(race: Race, course: readonly Mark[]): Race {
  const { wants, seconds } = course[race.flips.length]!
  return { ...race, flight: { height: wants, seconds: 0, of: seconds, comesDown: null } }
}

/** The pan goes out. Too soon changes nothing, and once it has been in or out there is no second go. */
export function reached(race: Race, grip: pancakeGame.GripId): Race {
  const { flight } = race
  if (!flight || flight.comesDown)
    return race
  const how = game.caught(grip, flight.seconds - flight.of)
  return how === 'too-soon' ? race : { ...race, flight: { ...flight, comesDown: how } }
}

/** Walking from here on, whenever they say so. One that is up in the air already is caught for them: nobody ought to lose a pancake by slowing down. */
export const slowed = (race: Race): Race => ({ ...race, pace: 'walk', flight: race.flight && { ...race.flight, comesDown: race.flight.comesDown ?? 'in' } })

/** Low or high, for somebody walking. */
export const chosen = (race: Race, height: pancakeGame.Height): Race => ({ ...race, choice: height })

/** Straight to the end of whatever is going on: it has come down, or you have got there. */
export function hurried(race: Race, course: readonly Mark[], grip: pancakeGame.GripId): Race {
  const mark = course[race.flips.length]
  if (mark && (race.flight || race.choice))
    return landed({ ...race, gone: mark.at + MEANWHILE }, grip, race.flight ? race.flight.comesDown === 'in' : race.choice === mark.wants)
  return race.isStopped ? race : { ...race, gone: mark?.at ?? game.FINISH }
}

/** So many seconds later. */
export function later(race: Race, course: readonly Mark[], grip: pancakeGame.GripId, seconds: number): Race {
  const { pace, flight, flips } = race
  if (!pace || race.isStopped || isHome(race))
    return race
  const mark = course[flips.length]
  if (flight) {
    const next = { ...race, gone: race.gone + MEANWHILE / flight.of * seconds, flight: { ...flight, seconds: flight.seconds + seconds } }
    const isDown = next.flight.seconds >= flight.of + (flight.comesDown ? 0 : game.slackOf(grip))
    return isDown ? landed({ ...next, gone: Math.min(next.gone, mark!.at + MEANWHILE) }, grip, flight.comesDown === 'in') : next
  }
  if (pace === 'walk') {
    const gone = Math.min(mark?.at ?? game.FINISH, race.gone + (race.choice ? STRIDES : STROLL) * seconds)
    const { choice } = race
    return mark && choice && gone === mark.at
      ? { ...race, gone, flight: { height: choice, seconds: 0, of: EASY[choice], comesDown: choice === mark.wants ? 'in' : 'out' } }
      : { ...race, gone }
  }
  const gone = Math.min(game.FINISH, race.gone + game.tilesASecond(grip) * seconds)
  // Nobody runs past the chalk with a pancake still in the pan. It goes up by itself.
  return mark && gone > mark.at + PAST_IT ? tossed({ ...race, gone }, course) : { ...race, gone }
}
