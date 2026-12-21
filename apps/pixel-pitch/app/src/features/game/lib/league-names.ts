import type { GameConfig } from '@ld/pixel-pitch-core'
import { leagueLabel, leagueName, prestigeLevel } from '@ld/pixel-pitch-core'

/**
 * What a move up the ladder is called. In the Grand League a move up is a title won there; anywhere else it is a
 * promotion to the next league.
 */
export function promotionWords(tier: number, config: Pick<GameConfig, 'league'>, champion = false): string {
  const label = leagueLabel(tier, config)
  if (label.titles > 0)
    return `Grand League champions! Title number ${label.titles}.`
  return champion ? `Champions! Up to ${label.name}!` : `Up to ${label.name}!`
}

/** A trophy cabinet line for a move up. */
export function trophyWords(tier: number, config: Pick<GameConfig, 'league' | 'cups'>, champion = false, cup?: string): string {
  if (cup)
    return `${config.cups.levels.find(entry => entry.id === cup)?.name ?? 'Cup'} winners`
  const label = leagueLabel(tier, config)
  if (label.titles > 0)
    return `${label.levelName} title ${label.titles}`
  return champion ? `${leagueName(tier - 1, config)} champions: up to ${label.name}` : `Promoted to ${label.name}`
}

/** The coin bonus for tiers climbed past Floodlit League 2, as a whole percentage. */
export function coinBonusPercent(tier: number, config: Pick<GameConfig, 'prestige'>): number {
  return Math.round(prestigeLevel(tier) * config.prestige.coinBonusPerTier * 100)
}
