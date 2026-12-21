import type { GameConfig } from './config'
import type { MatchReport } from './match-report'
import { eventIds } from './moment-ids'

// Player careers: what each footballer has done for this club, from the matches it saved. Kept by catalogue player,
// so one sold and signed again keeps their record here. Credited from each saved report, once per revision: a revision
// takes the last one's part back and adds its own, so a goal a played chance added is counted and nothing twice.
// Only what the match data says is credited: a goal to the player whose slot scored it (never an own goal), a save
// to the keeper who played, and nothing to an empty slot.

/** What counts towards milestones: league, cup and Gauntlet matches. Friendlies and the first match are kept apart. */
export interface CareerStats {
  apps: number
  goals: number
  saves: number
  cleanSheets: number
  wins: number
  cupApps: number
  gauntletApps: number
  /** League titles won with them in the side. */
  titles: number
  /** Cups won with them in the side. */
  cups: number
}

export interface Career {
  stats: CareerStats
  /** Friendlies and the first match: appearances and goals, not counted towards milestones. */
  friendly: { apps: number, goals: number }
  /** Server times of the first and latest saved appearance. */
  first: number | null
  last: number | null
  /** Milestones marked (`goals:10`), never taken away: one a revision crosses again is not news again. */
  reached: string[]
  /** The special shirt worn, if any (`ShirtId`). */
  shirt?: ShirtId | null
}

export type CareerStat = 'apps' | 'goals' | 'saves' | 'cleanSheets' | 'trophies'

/** A milestone a footballer reached, and the match it was reached in (null for a trophy won away from a report). */
export interface CareerMilestone {
  playerId: string
  name: string
  stat: CareerStat
  count: number
  reportId: string | null
}

export const SHIRT_IDS = ['gold', 'century', 'goalscorer', 'keeper', 'champions', 'legend'] as const
export type ShirtId = (typeof SHIRT_IDS)[number]

const COMPETITIVE = new Set(['league', 'cup', 'all-comers', 'gauntlet'])
const CUPS = new Set(['cup', 'all-comers'])

const zero = (): CareerStats => ({ apps: 0, goals: 0, saves: 0, cleanSheets: 0, wins: 0, cupApps: 0, gauntletApps: 0, titles: 0, cups: 0 })
export const emptyCareer = (): Career => ({ stats: zero(), friendly: { apps: 0, goals: 0 }, first: null, last: null, reached: [] })

/** Trophies counted towards milestones: titles and cups. */
export const trophiesOf = (stats: CareerStats) => stats.titles + stats.cups

interface Part { stats: CareerStats, friendly: { apps: number, goals: number }, name: string }

/**
 * What one report gives each of our footballers who started it. An own goal (told as one: its moment's family) is
 * nobody's; a save goes to the keeper on the pitch; a slot with no footballer gets nothing.
 */
export function reportCareerParts(report: MatchReport): Map<string, Part> {
  const parts = new Map<string, Part>()
  const competitive = COMPETITIVE.has(report.competition)
  const ownGoals = new Set(report.moments.filter(moment => moment.play?.family === 'ownGoal').map(moment => moment.id))
  const ids = eventIds(report.events)
  const bySlot = new Map(report.ours.players.map(player => [player.slot, player]))
  const part = (playerId: string, name: string) => {
    let found = parts.get(playerId)
    if (!found) {
      found = { stats: zero(), friendly: { apps: 0, goals: 0 }, name }
      parts.set(playerId, found)
    }
    return found
  }
  for (const player of report.ours.players) {
    if (!player.playerId)
      continue
    const entry = part(player.playerId, player.name)
    if (!competitive) {
      entry.friendly.apps = 1
      continue
    }
    entry.stats.apps = 1
    entry.stats.wins = report.result === 'win' ? 1 : 0
    entry.stats.cleanSheets = report.score[1] === 0 ? 1 : 0
    entry.stats.cupApps = CUPS.has(report.competition) ? 1 : 0
    entry.stats.gauntletApps = report.competition === 'gauntlet' ? 1 : 0
  }
  const keeper = report.ours.players.find(player => player.role === 'GK' && player.playerId)
  for (const event of report.events) {
    if (event.side === 'for' && event.kind === 'goal' && !ownGoals.has(ids.get(event)!)) {
      const scorer = bySlot.get(event.slot)
      if (scorer?.playerId) {
        const entry = part(scorer.playerId, scorer.name)
        if (competitive)
          entry.stats.goals++
        else
          entry.friendly.goals++
      }
    }
    if (event.side === 'against' && event.kind === 'save' && keeper && competitive)
      part(keeper.playerId!, keeper.name).stats.saves++
  }
  return parts
}

function add(career: Career, part: Part, sign: 1 | -1): Career {
  const stats = { ...career.stats }
  for (const key of Object.keys(stats) as Array<keyof CareerStats>)
    stats[key] = Math.max(0, stats[key] + sign * part.stats[key])
  return {
    ...career,
    stats,
    friendly: { apps: Math.max(0, career.friendly.apps + sign * part.friendly.apps), goals: Math.max(0, career.friendly.goals + sign * part.friendly.goals) },
  }
}

const STAT_VALUE: Record<CareerStat, (stats: CareerStats) => number> = {
  apps: stats => stats.apps,
  goals: stats => stats.goals,
  saves: stats => stats.saves,
  cleanSheets: stats => stats.cleanSheets,
  trophies: trophiesOf,
}

/** The milestones a career has passed that are not marked yet, lowest first. */
function newlyReached(career: Career, config: Pick<GameConfig, 'matchday'>): Array<{ stat: CareerStat, count: number }> {
  const marks = config.matchday.milestones
  return (Object.keys(STAT_VALUE) as CareerStat[]).flatMap(stat => marks[stat]
    .filter(count => STAT_VALUE[stat](career.stats) >= count && !career.reached.includes(`${stat}:${count}`))
    .map(count => ({ stat, count })))
}

/** A trophy the club won in this request, and who was in the side that won it. */
export interface TrophyCredit {
  kind: 'title' | 'cup'
  /** Our starters in the match that decided it, by catalogue player. */
  players: ReadonlyArray<{ playerId: string, name: string }>
  reportId: string | null
}

/**
 * The careers after the reports a request saved (each with the version it replaced, or null for a new match) and the
 * trophies it won, and the milestones reached: each once, on the match that reached it. A milestone already marked
 * is never news again, even if a revision took the count back below it and another brought it up.
 */
export function creditCareers(input: {
  careers: Readonly<Record<string, Career>>
  reports: ReadonlyArray<{ before: MatchReport | null, after: MatchReport }>
  trophies?: readonly TrophyCredit[]
  config: Pick<GameConfig, 'matchday'>
}): { careers: Record<string, Career>, milestones: CareerMilestone[] } {
  const careers: Record<string, Career> = { ...input.careers }
  const milestones: CareerMilestone[] = []
  const mark = (playerId: string, name: string, reportId: string | null) => {
    const career = careers[playerId]!
    const reached = newlyReached(career, input.config)
    if (reached.length === 0)
      return
    careers[playerId] = { ...career, reached: [...career.reached, ...reached.map(item => `${item.stat}:${item.count}`)] }
    milestones.push(...reached.map(item => ({ playerId, name, ...item, reportId })))
  }
  for (const { before, after } of input.reports) {
    const old = before ? reportCareerParts(before) : new Map<string, Part>()
    const now = reportCareerParts(after)
    for (const [playerId, part] of old)
      careers[playerId] = add(careers[playerId] ?? emptyCareer(), part, -1)
    for (const [playerId, part] of now) {
      const career = add(careers[playerId] ?? emptyCareer(), part, 1)
      const played = part.stats.apps + part.friendly.apps > 0
      careers[playerId] = played
        ? { ...career, first: career.first === null ? after.playedAt : Math.min(career.first, after.playedAt), last: Math.max(career.last ?? after.playedAt, after.playedAt) }
        : career
      mark(playerId, part.name, after.id)
    }
  }
  for (const trophy of input.trophies ?? []) {
    for (const { playerId, name } of trophy.players) {
      const career = careers[playerId] ?? emptyCareer()
      const stats = { ...career.stats, ...(trophy.kind === 'title' ? { titles: career.stats.titles + 1 } : { cups: career.stats.cups + 1 }) }
      careers[playerId] = { ...career, stats }
      mark(playerId, name, trophy.reportId)
    }
  }
  return { careers, milestones }
}

/** A milestone in words: "50th goal", "100 appearances", "First trophy". */
export function milestoneWords(milestone: Pick<CareerMilestone, 'stat' | 'count'>): string {
  const { stat, count } = milestone
  const nth = (value: number) => {
    const tens = value % 100
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[value % 10] ?? 'th'
    return `${value.toLocaleString('en-GB')}${suffix}`
  }
  if (stat === 'goals')
    return `${nth(count)} goal`
  if (stat === 'saves')
    return `${nth(count)} save`
  if (stat === 'cleanSheets')
    return `${nth(count)} clean sheet`
  if (stat === 'trophies')
    return count === 1 ? 'First trophy' : `${nth(count)} trophy`
  return `${count.toLocaleString('en-GB')} appearances`
}

/**
 * Milestones reached across a catch-up, one line each: of a footballer's milestones in one statistic only the highest,
 * so ten matches away give "25th goal", not "10th goal" and "25th goal".
 */
export function foldMilestones(milestones: readonly CareerMilestone[]): CareerMilestone[] {
  const best = new Map<string, CareerMilestone>()
  for (const milestone of milestones) {
    const key = `${milestone.playerId}:${milestone.stat}`
    const held = best.get(key)
    if (!held || milestone.count > held.count)
      best.set(key, milestone)
  }
  return [...best.values()]
}
