import type { MatchReport, ReportMoment } from './match-report'

// How a moment is named on full time and in the match history: who, and what it was.

/** The name a moment is told by: the keeper for a save, the defender for an own goal, else the player on the ball. */
export function momentName(report: MatchReport, moment: ReportMoment): string | null {
  const cast = moment.cast
  if (!cast || !moment.side)
    return null
  const attacking = moment.side === 'for' ? report.ours : report.theirs
  const defending = moment.side === 'for' ? report.theirs : report.ours
  const name = moment.kind === 'save'
    ? defending.players[cast.gk]?.name
    : moment.play?.family === 'ownGoal' ? defending.players[cast.d]?.name : attacking.players[cast.p]?.name
  return name ? (name.trim().split(/\s+/).at(-1) ?? name) : null
}

const WHAT: Record<string, string> = { goal: 'Goal', save: 'Save', miss: 'Near miss' }

/** "38′ Reyes · Goal": the minute, who, and what it was. */
export function momentLabel(report: MatchReport, moment: ReportMoment): string {
  const name = momentName(report, moment)
  const what = moment.play?.family === 'ownGoal' ? 'Own goal' : WHAT[moment.kind] ?? 'Moment'
  return `${moment.minute}′ ${name ? `${name} · ` : ''}${what}`
}
