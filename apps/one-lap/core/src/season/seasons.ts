import { addDays, isDayKey } from '@ld/utils/date/local-time'

/** Three months of tracks, sold once. Winter runs from 1 December to the end of February. */
export interface Season {
  /** `winter-2026`, by the year it starts in. Also the name of what a purchase gives you. */
  id: string
  name: 'Winter' | 'Spring' | 'Summer' | 'Autumn'
  from: string
  to: string
}

const STARTS = [['Winter', 12], ['Autumn', 9], ['Summer', 6], ['Spring', 3]] as const

const firstOf = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}-01`

export function seasonOf(day: string): Season {
  const year = Number(day.slice(0, 4))
  const month = Number(day.slice(5, 7))
  // January and February belong to the winter that began the year before.
  const [name, start] = STARTS.find(([, first]) => month >= first) ?? STARTS[0]
  const began = month < 3 ? year - 1 : year
  const from = firstOf(began, start)
  const next = start === 12 ? firstOf(began + 1, 3) : firstOf(began, start + 3)
  return { id: `${name.toLowerCase()}-${began}`, name, from, to: addDays(next, -1) }
}

/** The season with this id, or null for anything else. */
export function seasonById(id: unknown): Season | null {
  const found = typeof id === 'string' ? /^(winter|spring|summer|autumn)-(\d{4})$/.exec(id) : null
  if (!found)
    return null
  const start = STARTS.find(([name]) => name.toLowerCase() === found[1])![1]
  const from = firstOf(Number(found[2]), start)
  return isDayKey(from) ? seasonOf(from) : null
}

export function daysOf({ from, to }: Pick<Season, 'from' | 'to'>): string[] {
  const days: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1))
    days.push(day)
  return days
}

/** What the store sells: `onelap_season_winter_2026`. */
export const productOf = (season: Pick<Season, 'id'>) => `onelap_season_${season.id.replace('-', '_')}`
