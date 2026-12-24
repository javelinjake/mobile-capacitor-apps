import type { Wedding } from '../types'
import { addDays, dayKeyToNumber } from '@ld/utils/date/local-time'

/**
 * Today's wedding, looked up by date. If the phone's date has run past the file, an archive wedding stands in, under
 * today's date, so there is always something to play and the streak carries on.
 */
export function weddingFor(day: string, dailies: readonly Wedding[], archive: readonly Wedding[]): Wedding {
  const daily = dailies.find(wedding => wedding.id === day)
  if (daily)
    return daily
  const standIn = archive[dayKeyToNumber(day) % archive.length]
  return { ...standIn, id: day }
}

/** Whether a wedding belongs to a day rather than the archive. */
export function isDaily(id: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(id)
}

/** The seven days that end today, oldest first. */
export function weekEnding(today: string): string[] {
  return [6, 5, 4, 3, 2, 1, 0].map(daysAgo => addDays(today, -daysAgo))
}
