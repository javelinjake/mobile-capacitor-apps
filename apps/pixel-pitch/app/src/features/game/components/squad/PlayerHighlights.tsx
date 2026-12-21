import type { MatchReport } from '@ld/pixel-pitch-core'
import { ScreenDialog } from '@ld/mobile-ui'
import { useState } from 'react'
import { useClub, useGameConfig } from '../../queries/use-game'
import { canWatch } from '../../replays/available'
import { ReplayPlayer } from '../../replays/ReplayPlayer'
import { playedDay } from '../history/history-words'

export function PlayerHighlights({ playerId }: { playerId: string }) {
  const history = useClub().data?.club.state.highlights
  const config = useGameConfig()
  const [playing, watch] = useState<MatchReport | null>(null)
  const winners = history?.winners.filter(({ report }) => {
    const goal = report.moments[0]
    return goal && canWatch(goal, config) && report.ours.players.find(player => player.slot === goal.cast?.p)?.playerId === playerId
  })
  if (!config.matchday.switches.history || !winners?.length)
    return null
  return (
    <section className="flex flex-col gap-2" aria-label="Winning highlights">
      <h3 className="font-display text-xs text-warning">Goal of the Week</h3>
      {winners.map(({ report }) => (
        <button key={report.id} type="button" className="btn btn-outline min-h-12" onClick={() => watch(report)}>
          {playedDay(report.playedAt)}
          {' '}
          · Watch against
          {report.theirs.name}
        </button>
      ))}
      <ScreenDialog open={playing !== null} title="Winning goal" onClose={() => watch(null)}>
        {playing && <ReplayPlayer report={playing} moments={playing.moments} onClose={() => watch(null)} />}
      </ScreenDialog>
    </section>
  )
}
