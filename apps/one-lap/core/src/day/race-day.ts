import { addDays, dayEnd, dayKey, UK_CLOCK, weekday } from '@ld/utils/date/local-time'
import { STEPS_A_SECOND } from '../car/numbers'

// One clock for everybody: a new track at midnight in the UK, so ghosts are always on the same one.

/** The day whose track is open at this moment. */
export const raceDay = (now: number) => dayKey(now, UK_CLOCK)

/** The moment a day's track closes. */
export const closesAt = (day: string) => dayEnd(day, UK_CLOCK)

/** How long after midnight a lap that could not be sent is still taken, marked late. */
export const LATE_FOR_MS = 60 * 60 * 1000
/** Room for a slow signal, for a lap that was under way at midnight. */
const SENDING_MS = 5000

/**
 * What a lap of a day's track is worth, by when it arrived. `counts`: driven that day, or started before midnight.
 * `late`: sent within the hour after, and it counts. `over`: for fun, on a track from the season. `not-yet`: no such lap.
 */
export type Arrival = 'counts' | 'late' | 'over' | 'not-yet'

export function arrivalOf(day: string, now: number, steps: number): Arrival {
  const today = raceDay(now)
  if (day > today)
    return 'not-yet'
  if (day === today)
    return 'counts'
  const over = now - closesAt(day)
  if (over < steps / STEPS_A_SECOND * 1000 + SENDING_MS)
    return 'counts'
  return over < LATE_FOR_MS ? 'late' : 'over'
}

/** A week is named by its Monday. */
export const weekOf = (day: string) => addDays(day, -weekday(day))

export const daysOfWeek = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i))
