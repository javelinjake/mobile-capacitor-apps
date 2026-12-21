import type { GameConfig, PackSource, Rarity } from '@ld/pixel-pitch-core'
import { DEFAULT_CONFIG, leagueLabel, oddsForTier, RARITIES } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'

/** The level pictures drawn; a level added to the config without one uses the Grand League's. */
const LEVEL_PACKS = ['park', 'floodlit', 'stadium', 'grand']

/**
 * The pack picture: one per level (bronze in the Park League, silver Floodlit, gold Stadium, red Grand), the holo
 * Star pack and the green Position pack. None has a league printed on it: `packLabel` is drawn over a level pack.
 */
export function packArt(tier: number, source: PackSource = 'shelf', config: Pick<GameConfig, 'league'> = DEFAULT_CONFIG) {
  if (source === 'star')
    return 'packs/pack_star.png'
  if (source === 'arcade')
    return 'packs/pack_position.png'
  if (source === 'pro')
    return 'packs/pack_pro.png'
  const { id } = leagueLabel(tier, config)
  return `packs/pack_${LEVEL_PACKS.includes(id) ? id : 'grand'}.png`
}

/** The short name written on a level pack (P3, F1, S5, G), or null for a pack with its own mark. */
export function packLabel(tier: number, source: PackSource = 'shelf', config: Pick<GameConfig, 'league'> = DEFAULT_CONFIG) {
  return source === 'star' || source === 'arcade' || source === 'pro' ? null : leagueLabel(tier, config).short
}

export const RARITY_LABEL: Record<Rarity, string> = { grassroots: 'Grassroots', semipro: 'Semi-Pro', pro: 'Pro', star: 'Star', legend: 'Legend' }

/**
 * Each rarity's colour, as a text class on the theme's `--color-rarity-*` tokens: the reveal sting, and the rarity word
 * on a squad row. Whole class names, so Tailwind finds them and keeps the tokens.
 */
export const RARITY_TEXT: Record<Rarity, string> = {
  grassroots: 'text-rarity-grassroots',
  semipro: 'text-rarity-semipro',
  pro: 'text-rarity-pro',
  star: 'text-rarity-star',
  legend: 'text-rarity-legend',
}

/** The odds for each rarity in a league, as whole-looking percentages, for the "odds before every rip" rule. */
export function oddsRows(tier: number, config: GameConfig) {
  const odds = oddsForTier(tier, config)
  return RARITIES.map((rarity, index) => ({ rarity, label: RARITY_LABEL[rarity], percent: odds[index] }))
}

/** A pack odd, given as a percentage (0.25 means 0.25%): two places under 1%, one above, trailing zeros dropped. */
export function formatOdds(percent: number) {
  return formatPercent(percent / 100, { decimals: percent < 1 ? 2 : 1, trim: true })
}
