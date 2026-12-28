import type { TimedLap } from './day-table'
import { rankLaps } from './day-table'

export interface CrewMember {
  userId: string
  /** The day they joined. Laps from before it are theirs, not the group's. */
  since: string
}

export interface WeekRow {
  userId: string
  /** One for each day of the week. Null for a day they did not drive. */
  points: Array<number | null>
  total: number
  /** Shared when level: two on 18 points are both 1st, and the next is 3rd. */
  place: number
}

/** With seven in the group, first gets seven, second six, and so on. */
export const pointsFor = (place: number, members: number) => members - place + 1

/**
 * The week so far. Each day counts the people who were in the group by then, so somebody joining on Friday does not
 * change what Monday was worth.
 */
export function weekTable(members: readonly CrewMember[], days: readonly string[], lapsOf: (day: string) => readonly TimedLap[]): WeekRow[] {
  const points = new Map<string, Array<number | null>>(members.map(member => [member.userId, days.map(() => null)]))
  days.forEach((day, index) => {
    const there = new Set(members.filter(member => member.since <= day).map(member => member.userId))
    rankLaps(lapsOf(day).filter(lap => there.has(lap.userId))).forEach((lap, i) => {
      points.get(lap.userId)![index] = pointsFor(i + 1, there.size)
    })
  })
  const rows = members.map(({ userId }) => {
    const mine = points.get(userId)!
    return { userId, points: mine, total: mine.reduce<number>((sum, one) => sum + (one ?? 0), 0) }
  }).sort((a, b) => b.total - a.total || (a.userId < b.userId ? -1 : 1))
  return rows.map(row => ({ ...row, place: rows.findIndex(other => other.total === row.total) + 1 }))
}

/** Who wears the gold wing next week. Winning takes somebody to beat, so one person driving alone wins nothing. */
export function winnersOf(rows: readonly WeekRow[]): string[] {
  const drove = rows.filter(row => row.total > 0)
  return drove.length < 2 ? [] : drove.filter(row => row.place === 1).map(row => row.userId)
}
