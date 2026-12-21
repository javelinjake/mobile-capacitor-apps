import type { GameResponse } from '@ld/pixel-pitch-core'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { buildName } from '../../lib/grounds'
import { useServerNow } from '../../lib/server-clock'
import { gameKeys } from '../../queries/game.keys'
import { useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'

/**
 * The one build slot, while something is going up: what, and how long to go. The server finishes it on its own clock;
 * when the countdown ends the club is synced so the new level shows.
 */
export function BuildStatus({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const client = useQueryClient()
  const now = useServerNow(game)
  const build = game.club.state.grounds.build
  const sync = useCallback(() => {
    void client.invalidateQueries({ queryKey: gameKeys.club() })
  }, [client])
  if (!build)
    return null
  return (
    <div className="flex items-center justify-between gap-2 bg-base-200 px-3 py-2 text-sm" role="status" aria-label="Build under way">
      <span>{`Building: ${buildName(build, config)}`}</span>
      <span className="font-bold text-warning">
        <Countdown to={build.readyAt} now={now} onDone={sync} />
      </span>
    </div>
  )
}
