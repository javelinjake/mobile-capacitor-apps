import type { Day } from '@ld/half-time-core'
import { NUMBERS, surgeAt } from '@ld/half-time-core'

/** What the sounds should be doing at a moment, as plain sums. The nodes that make the noise are in the files beside this. */

const HUM_AT_PERFECT = 220
/** A fall of a hundredth is too small to hear, so the hum falls by ten of them. */
const EXAGGERATED = 10
const LOWEST_HUM = 90
const HIGHEST_HUM = 400

/** The hum’s pitch. It follows the frequency, tenfold, so an ear hears a drop before an eye finds the needle. */
export function humPitch(hertz: number): number {
  const change = (hertz - NUMBERS.PERFECT) / NUMBERS.PERFECT * EXAGGERATED
  return Math.min(HIGHEST_HUM, Math.max(LOWEST_HUM, HUM_AT_PERFECT * (1 + change)))
}

const WARNS_BELOW = NUMBERS.PERFECT - NUMBERS.DRIFTING_WITHIN
const WARNING_PITCH = { from: 110, to: 165 }

/** A second, lower hum under 49.5, louder and higher the closer the first blackout gets. */
export function warning(hertz: number): { level: number, pitch: number } {
  const level = Math.min(1, Math.max(0, (WARNS_BELOW - hertz) / (WARNS_BELOW - NUMBERS.BLACKOUT_BELOW)))
  return { level, pitch: WARNING_PITCH.from + (WARNING_PITCH.to - WARNING_PITCH.from) * level }
}

/** One kettle as a surge starts, then hundreds at the top of it, then nobody. */
export function kettles(day: Day, second: number): { one: number, hundreds: number } {
  let one = 0
  let hundreds = 0
  for (const surge of day.surges) {
    const share = surgeAt(surge, second) / surge.size
    const isClimbing = second >= surge.at && second < surge.at + surge.rise
    one = Math.max(one, isClimbing ? Math.min(1, second - surge.at) : share ** 2)
    hundreds = Math.max(hundreds, share ** 2)
  }
  return { one, hundreds }
}

/** The days with a crowd at them. */
const HAS_CROWD: readonly Day['picture'][] = ['cup', 'crown', 'firework']
const HUSH_BEFORE = 6
const QUIET = 0.12
const BACK_AFTER = 12

/** A crowd a long way off. It goes quiet just before the moment, and comes back when everybody has sat down again. */
export function crowd(day: Day, second: number): number {
  if (!HAS_CROWD.includes(day.picture))
    return 0
  let level = 1
  for (const surge of day.surges) {
    const until = surge.at - second
    const since = second - surge.at - surge.rise
    if (until > 0)
      level = Math.min(level, Math.max(QUIET, until / HUSH_BEFORE))
    else
      level = Math.min(level, Math.max(QUIET, since / BACK_AFTER))
  }
  return level
}
