import type { OwnedCard } from './cards'
import type { PlayerLookup } from './club'
import type { GameConfig } from './config'
import type { CupRule } from './config-cups'
import type { PoolPlayer } from './lineup'
import type { FormationId, Rarity } from './positions'
import { toFielded } from './cards'
import { autoPick, scoreLineup, SLOT_COUNT } from './lineup'
import { RARITIES } from './positions'

// The All-Comers Cup's rules: what the five in a cup line-up must meet, checked by the server and shown by the app
// with the same words, and auto pick inside a rule. A rule is what makes the cup fair: in an "Under 70" week a Park
// club can knock out a Grand club.

/** A player as a rule sees them: the card's rating, the footballer's nation, album team and rarity. */
export interface RulePlayer {
  name: string
  rating: number
  nation: number
  team?: string
  rarity: Rarity
}

const rarityRank = (rarity: Rarity) => RARITIES.indexOf(rarity)

/** Why one player cannot play under a rule on their own (rating, rarity), or null when they can. */
export function playerProblem(player: RulePlayer, rule: CupRule): string | null {
  if (rule.maxRating !== undefined && player.rating > rule.maxRating)
    return `${player.name} is rated ${player.rating}, over ${rule.maxRating}.`
  if (rule.maxRarity && rarityRank(player.rarity) > rarityRank(rule.maxRarity))
    return `${player.name} is too rare for ${rule.name}.`
  if (rule.oneTeam && !player.team)
    return `${player.name} is in no album team.`
  return null
}

/** Everything wrong with a cup line-up under a rule, in words a player can read; empty when it meets it. */
export function ruleProblems(lineup: ReadonlyArray<RulePlayer | null>, rule: CupRule): string[] {
  const players = lineup.filter((player): player is RulePlayer => player !== null)
  const problems: string[] = []
  if (players.length < SLOT_COUNT)
    problems.push(`Pick all ${SLOT_COUNT} players.`)
  for (const player of players) {
    const problem = playerProblem(player, rule)
    if (problem)
      problems.push(problem)
  }
  if (rule.oneNation && new Set(players.map(player => player.nation)).size > 1)
    problems.push('All five must be from the same nation.')
  if (rule.oneTeam && new Set(players.map(player => player.team)).size > 1)
    problems.push('All five must be from the same album team.')
  return problems
}

/** The cards in a line-up as a rule sees them (null for an empty slot or a card no longer in the squad). */
export function rulePlayers(lineup: ReadonlyArray<string | null>, cards: readonly OwnedCard[], players: PlayerLookup, config: GameConfig): Array<(RulePlayer & PoolPlayer) | null> {
  const byId = new Map(cards.map(card => [card.id, card]))
  return lineup.map((id) => {
    const card = id ? byId.get(id) : undefined
    const player = card ? players(card.playerId) : undefined
    return card && player ? { ...toFielded(card, player, config), id: card.id, name: player.name, rarity: player.rarity } : null
  })
}

/**
 * Auto pick inside a rule: the best five for the formation from the cards that may play, and for a one-nation or
 * one-team rule, from the group that makes the strongest side (the four deepest groups are tried). Returns fewer than
 * five ids when the squad has no five who meet the rule.
 */
export function ruleAutoPick(formation: FormationId, cards: readonly OwnedCard[], players: PlayerLookup, rule: CupRule, config: GameConfig): Array<string | null> {
  const pool = rulePlayers(cards.map(card => card.id), cards, players, config)
    .filter((player): player is RulePlayer & PoolPlayer => player !== null && playerProblem(player, rule) === null)
  const key = rule.oneNation ? (player: RulePlayer) => String(player.nation) : rule.oneTeam ? (player: RulePlayer) => player.team ?? '' : null
  const groups = new Map<string, Array<RulePlayer & PoolPlayer>>()
  for (const player of pool) {
    const group = key ? key(player) : 'all'
    groups.set(group, [...(groups.get(group) ?? []), player])
  }
  const depth = (group: PoolPlayer[]) => [...group].sort((a, b) => b.rating - a.rating).slice(0, SLOT_COUNT).reduce((sum, player) => sum + player.rating, 0)
  const tries = [...groups.values()].sort((a, b) => depth(b) - depth(a)).slice(0, 4)
  let best: { ids: Array<string | null>, total: number } = { ids: Array.from({ length: SLOT_COUNT }, () => null), total: -1 }
  for (const group of tries) {
    const picked = autoPick(formation, group, config).ids
    const byId = new Map(group.map(player => [player.id, player]))
    const score = scoreLineup(formation, picked.map(id => byId.get(id) ?? null), config)
    const total = score.exact * (picked.length >= SLOT_COUNT ? 1 : 0.001)
    if (total > best.total)
      best = { ids: [...picked, ...Array.from({ length: SLOT_COUNT - picked.length }, () => null)], total }
  }
  return best.ids
}
