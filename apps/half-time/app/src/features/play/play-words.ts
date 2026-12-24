import type { Band, Day, Grid, Surge } from '@ld/half-time-core'
import { nextSurge, NUMBERS, surgeNow, timeAt, TOWNS } from '@ld/half-time-core'
import { oneDecimal } from '@/lib/words'

/** Everything the play screen says while the day goes by. */

export const BAND_NAMES: Record<Band, string> = { steady: 'Steady', drifting: 'Drifting', low: 'Too low', high: 'Too high' }

/** How long the clock goes on calling it half-time. */
const STILL_THAT_MOMENT = 14
/** The last stretch, when there is nothing left to get ready for. */
const NEARLY_THERE = 20

function minutesAndSeconds(seconds: number): string {
  const whole = Math.ceil(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** "7:22, half-time in 0:23", then "7:50, half-time", then just the time. */
export function clockWords(day: Day, second: number): string {
  const time = timeAt(day.clock, second)
  const now = surgeNow(day, second)
  if (now && second < now.at + STILL_THAT_MOMENT)
    return `${time}, ${now.name}`
  const next = nextSurge(day, second)
  return next ? `${time}, ${next.name} in ${minutesAndSeconds(next.at - second)}` : time
}

function darkWords(grid: Grid): string {
  const names = grid.dark.map(({ town }) => TOWNS[town]!)
  if (names.length === 1)
    return `${names[0]} is dark`
  return names.length === 2 ? `${names[0]} and ${names[1]} are dark` : `${names.length} towns are dark`
}

function surgeWords(surge: Surge, second: number): string | undefined {
  const top = surge.at + surge.rise
  if (second < top - 1)
    return 'Here they come'
  return second < top + 3 ? 'It’s peaking now' : undefined
}

/** The one line of help beside the chart: the worst thing that is happening, or the next thing that will. */
export function tipWords(day: Day, grid: Grid): string {
  const { second } = grid
  if (grid.dark.length > 0)
    return darkWords(grid)
  if (second < grid.windOffUntil)
    return 'A wind farm’s switched off'
  const surge = surgeNow(day, second)
  const now = surge && surgeWords(surge, second)
  if (now)
    return now
  const next = nextSurge(day, second)
  if (next)
    return `${next.kettles} at ${timeAt(day.clock, next.at)}`
  return day.seconds - second < NEARLY_THERE ? 'Nearly there' : 'That’s the last of them'
}

function inSeconds(count: number): string {
  return `${count} ${count === 1 ? 'second' : 'seconds'}`
}

/** "16 seconds left". */
export function tankWords(reservoir: number): string {
  return `${inSeconds(Math.ceil(reservoir / NUMBERS.HYDRO_MOST))} left`
}

export function hydroWords({ isOn, isEmpty, isTapped }: { isOn: boolean, isEmpty: boolean, isTapped: boolean }): string {
  if (isEmpty)
    return 'Tank’s empty'
  if (isOn)
    return 'Hydro on'
  return isTapped ? 'Tap for hydro' : 'Hold for hydro'
}

/** "Lands in 4 seconds" while something is on its way. */
export function importsWords(grid: Grid): string {
  const next = grid.onTheWay.find(({ lands }) => lands > grid.second)
  return next ? `Lands in ${inSeconds(Math.ceil(next.lands - grid.second))}` : 'Imports'
}

/** "8.3 GW, heading for 10.4". Not while it is as good as there. */
export function gasWords(making: number, wanted: number): string {
  const now = `${oneDecimal(making)} GW`
  return Math.abs(making - wanted) < 0.1 ? now : `${now}, heading for ${oneDecimal(wanted)}`
}

/** "Drifting, 49.7", for reading out. */
export function bandWords(band: Band, hertz: number): string {
  return `${BAND_NAMES[band]}, ${oneDecimal(hertz)}`
}
