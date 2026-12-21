import type { GameResponse } from '@ld/pixel-pitch-core'
import { buildingOf, leagueName, tacticsBoost } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { useGameConfig } from '../../queries/use-game'

/** Where the Tactics Room is built: the grounds tab of the stadium screen. */
export const TACTICS_ROOM_PAGE = '/stadium?tab=grounds'

/**
 * Auto-play stopped after a run of matches without a win: what would help (packs, the squad, the Tactics Room, another
 * team), and Keep trying. The Tactics Room opens in a later league than the Gauntlet, so a club below it is told which.
 */
export function GauntletStuck({ game, rung, winChance, onChangeTeam, onKeepTrying }: {
  game: GameResponse
  rung: number
  /** The team's chance of winning this rung, or null when it may not play it. */
  winChance: number | null
  onChangeTeam: () => void
  onKeepTrying: () => void
}) {
  const config = useGameConfig()
  const room = buildingOf('tactics', config)
  const locked = room !== null && game.club.state.league.tier < room.unlockTier
  const built = tacticsBoost(game.club.state, config) > 0
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-warning)]" aria-label="Stuck">
      <span className="font-display text-warning">{`Stuck on rung ${rung}`}</span>
      <span>{`${config.gauntlet.stopAfterWinlessMatches} matches without a win. ${winChance !== null ? `Your team wins ${formatPercent(winChance)} of the time here.` : ''}`}</span>
      <span className="text-sm text-muted">
        {`A stronger side gets further: open packs, train and merge your best players, or ${built ? 'build the Tactics Room up' : 'build the Tactics Room'}.`}
        {locked && room ? ` The Tactics Room opens in ${leagueName(room.unlockTier, config)}.` : ''}
      </span>
      <div className="grid grid-cols-2 gap-2">
        <Link to="/packs" className="btn btn-outline min-h-11">Packs</Link>
        <Link to="/squad" className="btn btn-outline min-h-11">Squad</Link>
        <Link to={TACTICS_ROOM_PAGE} className="btn btn-outline min-h-11">Tactics Room</Link>
        <button type="button" className="btn btn-outline min-h-11" onClick={onChangeTeam}>Change team</button>
      </div>
      <button type="button" className="btn btn-primary min-h-12" onClick={onKeepTrying}>Keep trying</button>
    </section>
  )
}
