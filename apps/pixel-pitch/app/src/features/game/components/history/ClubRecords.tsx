import type { MatchReport } from '@ld/pixel-pitch-core'
import { ScreenDialog } from '@ld/mobile-ui'
import { clubRecords, dayIndex, momentLabel, weekOf } from '@ld/pixel-pitch-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useServerMinute } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { useClub, useGameConfig } from '../../queries/use-game'
import { canWatch } from '../../replays/available'
import { ReplayPlayer } from '../../replays/ReplayPlayer'
import { playedDay } from './history-words'

export function ClubRecords() {
  const game = useClub().data
  const config = useGameConfig()
  const now = useServerMinute(game)
  const toast = useToast()
  const pick = useGameAction((id: string) => gameApi.pickGoal(id))
  const [watch, setWatch] = useState<MatchReport | null>(null)
  const [choice, choose] = useState<string | null>(null)
  const history = game?.club.state.highlights
  if (!history || !history.recent.length)
    return null
  const stats = clubRecords(history.recent, history.earlier)
  const week = weekOf(dayIndex(now, config))
  const voted = history.winners.some(goal => goal.week === week)
  const options = voted ? [] : history.nominees.filter(goal => goal.week === week)
  const goals = [...options, ...history.winners].filter(goal => canWatch(goal.report.moments[0], config))
  return (
    <details className="bg-base-100 p-3">
      <summary className="min-h-12 cursor-pointer font-bold">Club records · Goal of the Week</summary>
      <p>{`Unbeaten now ${stats.unbeaten} · Best run ${stats.best} · Biggest winning margin ${stats.margin}`}</p>
      <p className="text-sm text-muted">Competitive matches since records began, before penalties.</p>
      {goals.length > 0 && <h3 className="mt-3 font-bold">Goal of the Week</h3>}
      {goals.map(({ report, id }) => (
        <div key={id} className="flex flex-wrap items-center gap-2 py-2">
          <button type="button" className="btn btn-outline h-auto min-h-12 flex-1 whitespace-normal" onClick={() => setWatch(report)}>
            {momentLabel(report, report.moments[0])}
            {' '}
            ·
            {playedDay(report.playedAt)}
          </button>
          {options.some(goal => goal.id === id)
            ? <button type="button" className="btn btn-primary min-h-12" disabled={pick.isPending} onClick={() => choose(id)}>Pick</button>
            : <span className="text-warning">★ Winner</span>}
        </div>
      ))}
      <ConfirmDialog
        open={choice !== null}
        title="Pick this goal?"
        body={`You can choose once per week. Your last ${config.matchday.winners} winners stay here.`}
        confirmLabel="Pick goal"
        onCancel={() => choose(null)}
        onConfirm={() => {
          if (choice)
            pick.mutate(choice, { onError: error => toast.push(formatError(error), 'error') })
          choose(null)
        }}
      />
      <ScreenDialog open={watch !== null} title="Goal of the Week" onClose={() => setWatch(null)}>
        {watch && <ReplayPlayer report={watch} moments={watch.moments} onClose={() => setWatch(null)} />}
      </ScreenDialog>
    </details>
  )
}
