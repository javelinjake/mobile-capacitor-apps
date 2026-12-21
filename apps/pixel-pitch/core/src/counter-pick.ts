import type { GameConfig } from './config'
import type { PoolPlayer } from './lineup'
import type { Odds, Side } from './match'
import type { FormationId } from './positions'
import { autoPick, scoreLineup, sideOf } from './lineup'
import { expectedPoints, matchOdds } from './match'
import { FORMATION_IDS } from './positions'

export interface FormationOption {
  formation: FormationId
  /** The auto-picked lineup for this formation, in slot order. */
  ids: string[]
  att: number
  def: number
  odds: Odds
  /** Average league points against this rival. Options are sorted by this, best first. */
  points: number
}

/**
 * Every formation's best lineup from the squad, ranked by how it would do against one rival. Drives the squad screen's
 * hint ("Diamond is your best reply to their Wall"). Five auto-picks, each a few milliseconds. `warmupBonus` is the
 * one already earned for the next match, so these odds compare like for like with the lineup's own.
 */
export function bestFormation(pool: readonly PoolPlayer[], rival: Side, config: GameConfig, bonus = 0, warmupBonus = 0): FormationOption[] {
  const byId = new Map(pool.map(player => [player.id, player]))
  return FORMATION_IDS.map((formation) => {
    const { ids } = autoPick(formation, pool, config)
    const score = scoreLineup(formation, ids.map(id => byId.get(id) ?? null), config, bonus)
    const odds = matchOdds(sideOf(formation, score), rival, config, warmupBonus)
    return { formation, ids, att: score.att, def: score.def, odds, points: expectedPoints(odds, config) }
  }).sort((a, b) => b.points - a.points)
}
