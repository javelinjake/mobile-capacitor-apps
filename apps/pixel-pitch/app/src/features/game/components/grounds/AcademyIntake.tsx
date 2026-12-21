import type { GameResponse } from '@ld/pixel-pitch-core'
import { academyReady } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { useServerNow } from '../../lib/server-clock'
import { useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'

/** The youth academy's intake on the grounds page: ready to sign one, or how long until the next arrives. */
export function AcademyIntake({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const now = useServerNow(game)
  const { state } = game.club
  if ((state.grounds.levels.academy ?? 0) === 0)
    return null
  if (academyReady(state, config, now))
    return <Link to="/academy" className="btn btn-primary min-h-11">Intake ready · sign a player</Link>
  return (
    <div className="flex items-center justify-between gap-2 bg-base-200 px-3 py-2 text-sm" role="status" aria-label="Next intake">
      <span>Next intake</span>
      <span className="font-bold text-warning"><Countdown to={state.grounds.academy.nextAt} now={now} /></span>
    </div>
  )
}
