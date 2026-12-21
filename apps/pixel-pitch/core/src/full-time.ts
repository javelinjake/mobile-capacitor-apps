import type { MomentKind } from './commentary'
import type { GameConfig } from './config'
import type { MatchResult, MatchSide } from './match'
import type { MatchReport, ReportMoment } from './match-report'

// Full time, from a saved report only: a headline, the one moment that mattered, a short reel and a timeline of what
// was recorded. Nothing here draws a random number or invents a statistic. Chances added only to fill a quiet written
// report (`filler`) are never featured, reeled or put on the timeline.

export type HeadlineKind
  = | 'cup-winners' | 'promoted'
    | 'through-on-penalties' | 'out-on-penalties' | 'through-on-ratings' | 'out-on-ratings' | 'through' | 'knocked-out'
    | 'rung-cleared' | 'rung-missed'
    | 'late-winner' | 'comeback' | 'keeper-saves' | 'upset-win' | 'first-clean-sheet' | 'big-win' | 'win'
    | 'late-equaliser' | 'goalless' | 'draw'
    | 'losing-run' | 'so-close' | 'upset-loss' | 'loss'

export interface Headline {
  kind: HeadlineKind
  text: string
}

/** What is known about the club around this match, beyond the report itself. */
export interface FullTimeContext {
  /** The club's earlier results in this competition, newest first. */
  form?: readonly MatchResult[]
  /** Clean sheets the club kept before this match. */
  cleanSheetsBefore?: number
  /** This match won the cup. */
  trophy?: boolean
}

export interface TimelineEntry {
  id: string
  minute: number
  kind: Extract<MomentKind, 'goal' | 'save' | 'miss' | 'halftime' | 'fulltime'>
  side: MatchSide | null
  /** The score once it had happened, ours first. */
  score: [number, number]
  /** A chance the manager played themselves. */
  played: boolean
}

export interface FullTime {
  headline: Headline
  /** The moment that mattered, or null when nothing recorded fits: show the result without a replay panel. */
  featured: ReportMoment | null
  /** Up to five moments for Watch highlights, in match order. */
  reel: ReportMoment[]
  timeline: TimelineEntry[]
}

const REEL = 5
/** Late: the last few minutes of a match. */
const lateFrom = (config: Pick<GameConfig, 'match'>) => config.match.minutes - 5

/** Recorded chances with something to show: never a filler. */
const recorded = (report: MatchReport) => report.moments.filter(moment => !moment.filler && (moment.kind === 'goal' || moment.kind === 'save' || moment.kind === 'miss'))
const goals = (report: MatchReport) => recorded(report).filter(moment => moment.kind === 'goal')

/** The score just before a moment, ours first. */
function before(moment: ReportMoment): [number, number] {
  if (moment.kind !== 'goal')
    return moment.score
  return moment.side === 'for' ? [moment.score[0] - 1, moment.score[1]] : [moment.score[0], moment.score[1] - 1]
}

/** The goal that put the winner ahead for good: the winner's goal that took them one past the loser's final tally. */
function winningGoal(report: MatchReport): ReportMoment | null {
  const [ours, theirs] = report.score
  if (ours === theirs)
    return null
  const side: MatchSide = ours > theirs ? 'for' : 'against'
  const loser = Math.min(ours, theirs)
  return goals(report).find(goal => goal.side === side && (side === 'for' ? goal.score[0] : goal.score[1]) === loser + 1) ?? null
}

/** The last goal that levelled the match, in a draw. */
function equaliser(report: MatchReport): ReportMoment | null {
  if (report.score[0] !== report.score[1])
    return null
  return goals(report).filter(goal => goal.score[0] === goal.score[1]).at(-1) ?? null
}

/** The most goals the club was behind by at any point. */
function deepestDeficit(report: MatchReport) {
  return goals(report).reduce((deepest, goal) => Math.max(deepest, goal.score[1] - goal.score[0]), 0)
}

const latest = (moments: readonly ReportMoment[]) => [...moments].sort((a, b) => b.minute - a.minute || (a.id < b.id ? 1 : -1))[0] ?? null

/**
 * The moment that mattered, by the master plan's order: a chance the manager played that changed the result, the
 * winning or equalising goal (in a narrow defeat, the club's own late chance first), a save that kept the result, a
 * late chance that could have changed it, then any goal or save, then a miss in a goalless game. Later wins a tie.
 */
export function featuredMoment(report: MatchReport, config: Pick<GameConfig, 'match'>): ReportMoment | null {
  const chances = recorded(report).filter(moment => moment.replay)
  const [ours, theirs] = report.score
  const late = lateFrom(config)
  const played = latest(chances.filter(moment => moment.play?.played))
  if (played)
    return played
  if (report.result === 'loss' && theirs - ours === 1) {
    const ownLate = latest(chances.filter(moment => moment.side === 'for' && moment.kind !== 'goal' && moment.minute >= late - 5))
    if (ownLate)
      return ownLate
  }
  const decisive = winningGoal(report) ?? equaliser(report)
  if (decisive?.replay)
    return decisive
  const keptOut = latest(chances.filter(moment => moment.kind === 'save' && moment.side === 'against' && report.result !== 'loss'))
  if (keptOut)
    return keptOut
  const close = latest(chances.filter(moment => moment.kind !== 'goal' && moment.minute >= late - 5 && Math.abs(before(moment)[0] - before(moment)[1]) <= 1))
  if (close)
    return close
  const any = latest(chances.filter(moment => moment.kind === 'goal' || moment.kind === 'save'))
  if (any)
    return any
  return ours + theirs === 0 ? latest(chances.filter(moment => moment.kind === 'miss')) : null
}

/** Up to five moments to watch: the featured one, then goals, saves and late chances, shown in match order. */
export function highlightReel(report: MatchReport, config: Pick<GameConfig, 'match'>): ReportMoment[] {
  const featured = featuredMoment(report, config)
  const chances = recorded(report).filter(moment => moment.replay)
  const weight = (moment: ReportMoment) => (moment === featured ? 4 : moment.kind === 'goal' ? 3 : moment.kind === 'save' ? 2 : moment.minute >= lateFrom(config) ? 1 : 0)
  const chosen = [...chances].sort((a, b) => weight(b) - weight(a) || b.minute - a.minute).slice(0, REEL)
  return chances.filter(moment => chosen.includes(moment))
}

/** Goals, saves and misses as recorded, half-time and full time, each with the score once it had happened. */
export function matchTimeline(report: MatchReport): TimelineEntry[] {
  return report.moments.flatMap((moment): TimelineEntry[] => {
    if (moment.filler || !['goal', 'save', 'miss', 'halftime', 'fulltime'].includes(moment.kind))
      return []
    return [{ id: moment.id, minute: moment.minute, kind: moment.kind as TimelineEntry['kind'], side: moment.side, score: [...moment.score], played: Boolean(moment.play?.played) }]
  })
}

const knockout = (kind: HeadlineKind, text: string): Headline => ({ kind, text })

/**
 * The headline, from what is confirmed: a trophy, promotion or a knockout result first, then what kind of win, draw or
 * defeat it was. A defeat is never put on a player.
 */
export function matchHeadline(report: MatchReport, config: Pick<GameConfig, 'match'>, context: FullTimeContext = {}): Headline {
  const [ours, theirs] = report.score
  const late = lateFrom(config)
  if (context.trophy && report.advanced)
    return knockout('cup-winners', 'Cup winners!')
  if (report.rewards.promotedTo !== null)
    return knockout('promoted', 'Promotion secured!')
  if (report.competition === 'gauntlet' && report.advanced !== null)
    return report.advanced ? knockout('rung-cleared', 'Rung cleared') : knockout('rung-missed', ours === theirs || theirs - ours === 1 ? 'So close: the rung is still there' : 'The rung holds firm')
  if (report.advanced !== null) {
    if (report.decidedBy === 'shootout')
      return report.advanced ? knockout('through-on-penalties', 'Through on penalties') : knockout('out-on-penalties', 'Out on penalties')
    if (report.decidedBy === 'ratings')
      return report.advanced ? knockout('through-on-ratings', 'Through on ratings') : knockout('out-on-ratings', 'Out on ratings')
    return report.advanced ? knockout('through', 'Through to the next round') : knockout('knocked-out', 'Knocked out')
  }
  const odds = report.odds
  if (report.result === 'win') {
    const winner = winningGoal(report)
    if (winner && winner.minute >= late)
      return { kind: 'late-winner', text: 'A last-minute winner!' }
    const deficit = deepestDeficit(report)
    if (deficit >= 1)
      return { kind: 'comeback', text: deficit >= 2 ? 'Back from two down!' : 'A comeback win' }
    if (odds && odds.win < 0.3)
      return { kind: 'upset-win', text: 'An upset against the favourites' }
    if (theirs === 0 && context.cleanSheetsBefore === 0)
      return { kind: 'first-clean-sheet', text: 'Your first clean sheet' }
    if (theirs === 0 && recorded(report).filter(moment => moment.kind === 'save' && moment.side === 'against').length >= 2)
      return { kind: 'keeper-saves', text: 'Your keeper saves the day' }
    if (ours - theirs >= 3)
      return { kind: 'big-win', text: 'A big win' }
    return { kind: 'win', text: 'A win' }
  }
  if (report.result === 'draw') {
    const level = equaliser(report)
    if (level && level.side === 'for' && level.minute >= late)
      return { kind: 'late-equaliser', text: 'A late equaliser!' }
    return ours === 0 ? { kind: 'goalless', text: 'Goalless' } : { kind: 'draw', text: 'Honours even' }
  }
  const form = context.form ?? []
  if (form.length >= 2 && form[0] === 'loss' && form[1] === 'loss')
    return { kind: 'losing-run', text: 'Three defeats on the bounce' }
  if (theirs - ours === 1 && recorded(report).some(moment => moment.side === 'for' && moment.kind !== 'goal' && moment.minute >= late - 5 && before(moment)[1] - before(moment)[0] === 1))
    return { kind: 'so-close', text: 'So close to an equaliser' }
  if (odds && odds.win > 0.6)
    return { kind: 'upset-loss', text: 'An upset: you were favourites' }
  return { kind: 'loss', text: 'A defeat' }
}

/** Full time from a saved report: headline, featured moment, reel and timeline. */
export function fullTime(report: MatchReport, config: Pick<GameConfig, 'match'>, context: FullTimeContext = {}): FullTime {
  return { headline: matchHeadline(report, config, context), featured: featuredMoment(report, config), reel: highlightReel(report, config), timeline: matchTimeline(report) }
}
