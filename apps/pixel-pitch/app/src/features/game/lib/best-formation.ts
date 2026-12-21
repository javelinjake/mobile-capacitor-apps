import type { FormationOption, GameResponse } from '@ld/pixel-pitch-core'
import { albumPower, bestFormation, matchWarmup } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { nextRival, rivalSide, squadPool } from './club'

/** Closer than this in expected points and switching would not really help: the current formation counts as best. */
const CLOSE_ENOUGH = 0.02

/**
 * Every formation with its best five against the next league rival, best first, and whether the club's own
 * formation is already the best (or close enough). The squad screen and the line-up check before kick-off both show
 * it, so they always agree.
 */
export function useBestFormation(game: GameResponse): { options: FormationOption[], best: FormationOption | undefined, isBest: boolean } {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const { state } = game.club
  const pool = useMemo(() => squadPool(game.cards, lookup, config), [game.cards, lookup, config])
  const rival = nextRival(game, config)
  // The player's own warm-up or the office assistant's, the bigger, as the server will play it.
  const warmup = matchWarmup(state, config, state.league.nextKickoffAt)
  const bonus = albumPower(state, config)
  const options = useMemo(() => bestFormation(pool, rivalSide(rival), config, bonus, warmup), [pool, rival, config, bonus, warmup])
  const best = options[0]
  const current = options.find(option => option.formation === state.formation)
  const isBest = !best || !current || best.formation === state.formation || best.points - current.points <= CLOSE_ENOUGH
  return { options, best, isBest }
}
