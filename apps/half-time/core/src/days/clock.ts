import type { DayClock } from './types'

const HOUR = 60
const HALF_DAY = 12 * HOUR

/** Minutes after midnight at a second of play. On the night the clocks go back, an hour comes round again. */
export function minutesAt(clock: DayClock, second: number): number {
  const goneBack = clock.goesBack && second >= clock.goesBack.at ? clock.goesBack.minutes : 0
  return clock.opensAt + Math.floor(second * clock.minutesASecond) - goneBack
}

/** "7:45", the way a kitchen clock says it. */
export function timeAt(clock: DayClock, second: number): string {
  const minutes = minutesAt(clock, second)
  const sinceTwelve = minutes % HALF_DAY
  const hour = Math.floor(sinceTwelve / HOUR)
  return `${hour === 0 ? 12 : hour}:${String(sinceTwelve % HOUR).padStart(2, '0')}`
}
