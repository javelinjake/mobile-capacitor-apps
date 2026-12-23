import type { FormationOption, GameResponse, Odds } from '@ld/pixel-pitch-core'
import { albumPower, bestFormation, matchOdds, matchWarmup, sideOf } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { useMemo } from 'react'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { currentScore, nextRival, rivalSide, squadPool } from './club'

/** Closer than this in expected points and switching would not really help: the current formation counts as best. */
const CLOSE_ENOUGH = 0.02

const whole = (chance: number) => Math.round(chance * 100)

/**
 * What a switch would change, in the whole percentages the player sees: a better chance to win, or, when that reads
 * the same, a smaller chance to lose. Null when neither moves on screen: a button that offers "win 10%" to a player
 * already on 10% has nothing to offer, whatever the model gained in a decimal place.
 */
export function visibleGain(from: Odds, to: Odds): string | null {
  if (whole(to.win) > whole(from.win))
    return `win ${formatPercent(from.win)} → ${formatPercent(to.win)}`
  if (whole(to.win) === whole(from.win) && whole(to.loss) < whole(from.loss))
    return `loss ${formatPercent(from.loss)} → ${formatPercent(to.loss)}`
  return null
}

/**
 * Every formation with its best five against the next league rival, best first, and whether the club's own
 * formation is already the best (or close enough). The squad screen and the line-up check before kick-off both show
 * it, so they always agree. `gain` says what switching to `best` changes for the five picked now; it is null when the
 * player would see no difference, and then their own formation counts as best too.
 */
export function useBestFormation(game: GameResponse): { options: FormationOption[], best: FormationOption | undefined, isBest: boolean, gain: string | null } {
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
  const same = !best || !current || best.formation === state.formation || best.points - current.points <= CLOSE_ENOUGH
  const gain = same ? null : visibleGain(matchOdds(sideOf(state.formation, currentScore(game, lookup, config)), rivalSide(rival), config, warmup), best.odds)
  return { options, best, isBest: gain === null, gain }
}
