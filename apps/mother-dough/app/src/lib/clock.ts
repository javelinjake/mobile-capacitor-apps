import type { LocalTime } from '@ld/mother-dough-core'
import { useNow } from '@ld/react-utils'
import { useSyncExternalStore } from 'react'

/**
 * The game's clock, kept out of components. The jar is looked after with no signal, so the phone's own time decides how
 * he is. Where cheating would matter, which is only in how often he can be split, the server goes by its own.
 */

/** How far the playtest tools have moved the time on. Always 0 for players. */
let ahead = 0
const listeners = new Set<() => void>()

export function skipTime(time: number) {
  ahead += time
  listeners.forEach(listener => listener())
}

function onSkip(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const timeNow = () => Date.now() + ahead

const twoDigits = (value: number) => String(value).padStart(2, '0')

/** The day and the hour it is here, at a moment. */
export function localTime(at: number): LocalTime {
  const date = new Date(at)
  return { day: `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`, hour: date.getHours() }
}

export const today = () => localTime(timeNow()).day

/** The time, a second at a time, for a screen that shows how he is. */
export function useTime(): number {
  return useNow(1000) + useSyncExternalStore(onSkip, () => ahead)
}
