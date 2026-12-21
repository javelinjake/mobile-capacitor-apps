import type { GameConfig } from './config'
import type { DayTotals } from './play'
import { compareNames } from './names'

// League tables. Lowest spend wins; ties go to fewer panic buys, then to the faster total answer time.

export interface MemberRef {
  userId: string
  name: string
}

export interface RankedEntry extends MemberRef {
  /** Null for a member who has not finished: they are listed after everyone ranked. */
  rank: number | null
  spend: number | null
  panicBuys: number
  totalTimeMs: number
}

export interface WeekEntry extends RankedEntry {
  spend: number
  daysPlayed: number
  daysMissed: number
  /** Whether today's game is already in the total. */
  todayCounted: boolean
}

interface Comparable {
  spend: number
  panicBuys: number
  totalTimeMs: number
}

/** Negative when `a` is ahead of `b`. */
export function compareResults(a: Comparable, b: Comparable): number {
  return a.spend - b.spend || a.panicBuys - b.panicBuys || a.totalTimeMs - b.totalTimeMs
}

function assignRanks<T extends Comparable & { rank: number | null }>(sorted: T[]): void {
  sorted.forEach((entry, position) => {
    const previous = sorted[position - 1]
    entry.rank = previous && compareResults(previous, entry) === 0 ? previous.rank : position + 1
  })
}

/** Today's table: finished members ranked, the rest after them in name order. */
export function rankDay(members: MemberRef[], totals: ReadonlyMap<string, DayTotals>): RankedEntry[] {
  const finished: Array<RankedEntry & Comparable> = []
  const waiting: RankedEntry[] = []
  for (const member of members) {
    const day = totals.get(member.userId)
    if (day?.finished)
      finished.push({ ...member, rank: null, spend: day.totalSpend, panicBuys: day.panicBuys, totalTimeMs: day.totalTimeMs })
    else
      waiting.push({ ...member, rank: null, spend: null, panicBuys: day?.panicBuys ?? 0, totalTimeMs: day?.totalTimeMs ?? 0 })
  }
  finished.sort(compareResults)
  assignRanks(finished)
  waiting.sort((a, b) => compareNames(a.name, b.name))
  return [...finished, ...waiting]
}

/** The members who won a day: everyone ranked first. Empty until someone has finished. */
export function dayWinners(table: RankedEntry[]): string[] {
  return table.filter(entry => entry.rank === 1).map(entry => entry.userId)
}

/**
 * The week table. Every closed day of the week counts: a day not played costs `missedDayFee`, so skipping never beats
 * playing. Today counts once it is finished; until then it is left out for everyone who has not finished it.
 * `days` are the week's day keys up to and including today, oldest first.
 */
export function rankWeek(input: {
  members: MemberRef[]
  days: string[]
  todayKey: string
  results: ReadonlyMap<string, ReadonlyMap<string, DayTotals>>
  config: GameConfig
}): WeekEntry[] {
  const { members, days, todayKey, results, config } = input
  const entries: WeekEntry[] = members.map((member) => {
    const mine = results.get(member.userId)
    let spend = 0
    let panicBuys = 0
    let totalTimeMs = 0
    let daysPlayed = 0
    let daysMissed = 0
    let todayCounted = false
    for (const day of days) {
      const totals = mine?.get(day)
      if (day === todayKey) {
        if (totals?.finished) {
          spend += totals.totalSpend
          panicBuys += totals.panicBuys
          totalTimeMs += totals.totalTimeMs
          daysPlayed += 1
          todayCounted = true
        }
        continue
      }
      if (totals && totals.answered > 0) {
        // A game cut off by the end of the day was settled with panic buys, so its total is complete.
        spend += totals.totalSpend
        panicBuys += totals.panicBuys
        totalTimeMs += totals.totalTimeMs
        daysPlayed += 1
      }
      else {
        spend += config.missedDayFee
        daysMissed += 1
      }
    }
    return { ...member, rank: null, spend, panicBuys, totalTimeMs, daysPlayed, daysMissed, todayCounted }
  })
  entries.sort((a, b) => compareResults(a, b) || compareNames(a.name, b.name))
  assignRanks(entries)
  return entries
}

/** The share of other players who spent more than `mine`, as a whole percentage. Null with nobody to compare. */
export function percentBeaten(mine: number, others: readonly number[]): number | null {
  if (others.length === 0)
    return null
  const beaten = others.filter(spend => spend > mine).length
  return Math.round((beaten / others.length) * 100)
}
