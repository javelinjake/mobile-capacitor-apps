import type { GameConfig } from './config'
import type { MatchReport } from './match-report'
import { dayIndex } from './advance'
import { weekOf } from './challenge'
import { GameRuleError } from './errors'

interface Result {
  id: string
  at: number
  margin: number
}

interface Goal {
  id: string
  week: number
  report: MatchReport
}

export interface ClubHighlights {
  recent: Result[]
  earlier: { unbeaten: number, best: number, margin: number }
  nominees: Goal[]
  winners: Goal[]
}

export function records(rows: readonly Result[], previous = { unbeaten: 0, best: 0, margin: 0 }) {
  return rows.reduce((total, row) => {
    const unbeaten = row.margin < 0 ? 0 : total.unbeaten + 1
    return { unbeaten, best: Math.max(total.best, unbeaten), margin: Math.max(total.margin, row.margin) }
  }, previous)
}

/** Keep a revision window, folding older results into the running records. Only one goal per match. */
export function addHighlights(old: ClubHighlights | undefined, reports: readonly MatchReport[], config: GameConfig): ClubHighlights {
  const recent = new Map(old?.recent.map(row => [row.id, row]))
  let nominees = old?.nominees ?? []
  let winners = old?.winners ?? []
  for (const report of reports) {
    if (report.competition === 'friendly' || report.competition === 'debut')
      continue
    if (recent.has(report.id) || report.revision === 1)
      recent.set(report.id, { id: report.id, at: report.playedAt, margin: report.score[0] - report.score[1] })
    const week = weekOf(dayIndex(report.playedAt, config))
    const eligible = report.moments.filter(m => m.kind === 'goal' && m.side === 'for' && m.replay && !m.filler && m.play?.family !== 'ownGoal')
    const existing = winners.find(item => item.report.id === report.id)
    const moment = existing ? eligible.find(m => m.id === existing.report.moments[0]?.id) : eligible.at(-1)
    nominees = nominees.filter(item => item.report.id !== report.id)
    if (!moment)
      continue
    const goal = { id: JSON.stringify([report.id, moment.id]), week, report: { ...report, moments: [moment], events: [], milestones: [] } }
    if (existing)
      winners = winners.map(item => item === existing ? goal : item)
    else
      nominees = [...nominees, goal].sort((a, b) => b.report.playedAt - a.report.playedAt || a.id.localeCompare(b.id))
  }
  const rows = [...recent.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  const earlier = records(rows.splice(0, Math.max(0, rows.length - config.matchday.history.keep)), old?.earlier)
  nominees = nominees.filter(item => item.week === nominees[0]?.week).slice(0, config.matchday.nominees)
  return { recent: rows, earlier, nominees, winners }
}

export function pickGoal(history: ClubHighlights | undefined, id: string, now: number, config: GameConfig) {
  const week = weekOf(dayIndex(now, config))
  const goal = history?.nominees.find(item => item.id === id && item.week === week)
  if (!history || !goal || !config.matchday.switches.history || !config.matchday.switches.replays)
    throw new GameRuleError('gone', 'That goal is no longer available.')
  if (history.winners.some(item => item.week === week))
    throw new GameRuleError('chosen', 'You have picked a goal this week.')
  return { ...history, winners: [goal, ...history.winners].slice(0, config.matchday.winners) }
}
