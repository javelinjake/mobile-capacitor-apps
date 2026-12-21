import type { GameConfig, MatchReport, ReportMoment } from '@ld/pixel-pitch-core'
import { REPLAY_VERSION, REPORT_VERSION } from '@ld/pixel-pitch-core'

const first = new Set(['tapIn', 'curler', 'dive', 'fingertip', 'post', 'wide'])

export function canWatch(moment: ReportMoment, config: GameConfig) {
  const { replays, library } = config.matchday.switches
  const { replay } = moment
  return replays && !moment.filler && replay && replay.version <= REPLAY_VERSION && (library || first.has(replay.family))
}

export function visibleReport(report: MatchReport, config: GameConfig): MatchReport {
  return { ...report, moments: report.moments.map(moment => canWatch(moment, config) ? moment : { ...moment, replay: null }) }
}

/**
 * A report as this app can show it. One saved by a newer version than this app reads keeps its written report, score
 * and result, with no highlights to play, so an old app still opens it and the club, rather than failing on it.
 */
export function readableReport(report: MatchReport): MatchReport {
  return report.version > REPORT_VERSION ? { ...report, moments: report.moments.map(moment => ({ ...moment, replay: null })) } : report
}
