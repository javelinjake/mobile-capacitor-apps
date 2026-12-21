import type { GameConfig } from './config'
import type { LeagueState } from './league'

const HOUR = 60 * 60 * 1000

type Schedule = Pick<LeagueState, 'tier' | 'rampFrom'>

/**
 * The match the ramp starts at: the one after the first promotion (`rampFrom`), or, for a club still in Park League 3,
 * the end of the opening run. A club saved above it before the ramp existed has long passed it.
 */
export function rampStart(league: Schedule, config: GameConfig): number {
  return league.rampFrom ?? (league.tier === 1 ? config.league.openingRun.maxMatches : 0)
}

/**
 * The time before league match `no` (counting from 0), from the one before it or, for the first, from founding the
 * club. In the opening run the first few are minutes apart (`openingGapsMinutes`), so a player who leaves still sees
 * the league move, then the full interval (the player kicks the rest off). From the ramp's start the next few ease
 * from minutes to hours (`rampGapsMinutes`), then the full interval.
 */
export function gapBefore(no: number, league: Schedule, config: GameConfig): number {
  const from = rampStart(league, config)
  const { openingGapsMinutes: opening, rampGapsMinutes: ramp, matchIntervalHours } = config.league
  if (no < from)
    return no < opening.length ? opening[no] * 60_000 : matchIntervalHours * HOUR
  return no - from < ramp.length ? ramp[no - from] * 60_000 : matchIntervalHours * HOUR
}

/** The first match from which every gap is the full interval, so the rest can be counted without walking them. */
const steadyFrom = (league: Schedule, config: GameConfig) => Math.max(config.league.openingGapsMinutes.length, rampStart(league, config) + config.league.rampGapsMinutes.length)

/**
 * How many league matches are due by `now`, counting the one at `nextKickoffAt`, on the schedule as it stands (a
 * promotion among them can bring later ones forward: `playDueFixtures` plays on until none is due).
 */
export function dueCount(league: LeagueState, now: number, config: GameConfig): number {
  let due = 0
  let no = league.fixtureNo
  let at = league.nextKickoffAt
  const steady = steadyFrom(league, config)
  // The short gaps one at a time; there are only a few.
  while (at <= now && no + 1 < steady) {
    due += 1
    no += 1
    at += gapBefore(no, league, config)
  }
  if (at <= now)
    due += Math.floor((now - at) / (config.league.matchIntervalHours * HOUR)) + 1
  return due
}

/** Moves the schedule on `count` matches without playing them: the number and the next kick-off. */
export function skipMatches(league: LeagueState, count: number, config: GameConfig): LeagueState {
  let no = league.fixtureNo
  let at = league.nextKickoffAt
  let left = count
  const steady = steadyFrom(league, config)
  while (left > 0 && no + 1 < steady) {
    no += 1
    at += gapBefore(no, league, config)
    left -= 1
  }
  return { ...league, fixtureNo: no + left, nextKickoffAt: at + left * config.league.matchIntervalHours * HOUR }
}
