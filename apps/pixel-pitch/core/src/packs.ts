import type { Rng } from '@ld/utils/random/rng'
import type { Player } from './catalogue'
import type { GameConfig } from './config'
import type { Position, Rarity } from './positions'
import { createRng } from '@ld/utils/random/rng'
import { packPool } from './catalogue'
import { RARITIES } from './positions'

/** Odds for a league tier. Tier 1 is League 5; tiers past the table (League 1 and the Prestige tiers) use the last row. */
export function oddsForTier(tier: number, config: GameConfig): number[] {
  const rows = config.packs.oddsByLeague
  return rows[Math.min(Math.max(1, tier), rows.length) - 1]
}

const STAR_INDEX = RARITIES.indexOf('star')

export function isStarOrBetter(rarity: Rarity) {
  return RARITIES.indexOf(rarity) >= STAR_INDEX
}

export interface PackRoll {
  players: Player[]
  /** Players since the last Star or better, to store for the next pack. */
  pityAfter: number
  /** Whether each player was handed out by the guarantee instead of by chance. */
  guaranteed: boolean[]
}

export interface RollPackInput {
  catalogue: readonly Player[]
  /** League tier of the club (1 is League 5). */
  tier: number
  /** Players opened since the last Star or better. */
  pity: number
  seed: number | string
  config: GameConfig
  /** A Position pack (bought with tokens, `arcade` in the data): every player in it plays the position chosen. */
  position?: Position
  /** A Star pack: one player, picked at random from the pack's slots, is Star or better. */
  guaranteeStar?: boolean
  /** A Pro pack: one player, picked at random from the pack's slots, is Pro or better. */
  guaranteePro?: boolean
}

const PRO_INDEX = RARITIES.indexOf('pro')

/** A rarity at the league's odds, or, for a guaranteed slot, one at `floor` or better in proportion to their odds. */
function rollRarity(rng: Rng, odds: readonly number[], floor: number): Rarity {
  if (floor === 0)
    return RARITIES[rng.weighted(odds)]
  return RARITIES[floor + rng.weighted(odds.slice(floor))]
}

/**
 * The players a Position pack draws from at one rarity: those whose position is the one chosen. If a rarity had none,
 * those who can also play there, and only then anyone, so a pack can always be rolled whatever the catalogue holds.
 */
function positionPool(pool: Player[], position?: Position): Player[] {
  if (!position)
    return pool
  const main = pool.filter(player => player.position === position)
  if (main.length > 0)
    return main
  const alt = pool.filter(player => player.altPosition === position)
  return alt.length > 0 ? alt : pool
}

/**
 * Rolls a pack. Each player's rarity follows the league's odds, except that a Star or better is guaranteed within
 * `pityPlayers` players, so a long dry spell always ends. Seeded, so the app can show what the server rolled.
 */
export function rollPack(input: RollPackInput): PackRoll {
  const { catalogue, tier, seed, config, position } = input
  const rng = createRng(seed)
  const odds = oddsForTier(tier, config)
  let pity = input.pity
  const starSlot = input.guaranteeStar ? rng.int(0, config.shelf.playersPerPack - 1) : -1
  const proSlot = input.guaranteePro ? rng.int(0, config.shelf.playersPerPack - 1) : -1

  const pool = packPool(catalogue, config)
  const byRarity = new Map<Rarity, Player[]>(RARITIES.map(rarity => [rarity, pool.filter(player => player.rarity === rarity)]))
  const players: Player[] = []
  const guaranteed: boolean[] = []

  for (let slot = 0; slot < config.shelf.playersPerPack; slot++) {
    const forced = slot === starSlot || pity >= config.packs.pityPlayers - 1
    const rarity = rollRarity(rng, odds, forced ? STAR_INDEX : slot === proSlot ? PRO_INDEX : 0)
    const pool = byRarity.get(rarity) ?? []
    if (pool.length === 0)
      throw new Error(`The catalogue has no ${rarity} players.`)

    players.push(rng.pick(positionPool(pool, position)))
    guaranteed.push(forced)
    pity = isStarOrBetter(rarity) ? 0 : pity + 1
  }

  return { players, pityAfter: pity, guaranteed }
}

/**
 * The starter pack from onboarding: one player for each starter position, so a full lineup can be fielded at once.
 * `starterPros` of them (chosen at random) are Pro, the rest Grassroots or Semi-Pro in League 5's proportions.
 */
export function rollStarterSquad(input: { catalogue: readonly Player[], seed: number | string, config: GameConfig }): Player[] {
  const { catalogue, seed, config } = input
  const rng = createRng(seed)
  const positions = config.onboarding.starterPositions
  const proSlots = new Set(rng.shuffle(positions.map((_, index) => index)).slice(0, config.onboarding.starterPros))
  const [grassrootsOdds, semiproOdds] = oddsForTier(1, config)
  const chosen = new Set<string>()

  return positions.map((position, index) => {
    const rarity: Rarity = proSlots.has(index) ? 'pro' : rng.weighted([grassrootsOdds, semiproOdds]) === 0 ? 'grassroots' : 'semipro'
    const pool = packPool(catalogue, config).filter(player => player.position === position && player.rarity === rarity && !chosen.has(player.id))
    if (pool.length === 0)
      throw new Error(`The catalogue has no ${rarity} ${position} left for a starter pack.`)
    const player = rng.pick(pool)
    chosen.add(player.id)
    return player
  })
}
