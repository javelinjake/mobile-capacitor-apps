import type { Player } from './catalogue'
import type { GameConfig } from './config'
import type { Fielded } from './lineup'
import type { SkillId } from './skills'
import { GameRuleError } from './errors'
import { cardSkill, skillLevel, skillOf } from './skills'

/**
 * A player one person owns: one card per footballer. Another copy of the same footballer, from a pack or a Star
 * Signing, is not a second card: it adds to `copies` and takes no bench place. Spare copies are spent to raise
 * `stars` (merging); `trained` grows by spending coins.
 */
export interface OwnedCard {
  id: string
  playerId: string
  stars: number
  trained: number
  /** Spare copies banked on this card, waiting to be merged into the next star. */
  copies: number
}

export const MAX_RATING = 99

/** Rating a card plays with: the player's base, +6 for every star above the first, +1 for every training. */
export function cardRating(card: OwnedCard, player: Player, config: GameConfig): number {
  return Math.min(MAX_RATING, player.rating + (card.stars - 1) * config.cards.mergeBonus + card.trained)
}

export function toFielded(card: OwnedCard, player: Player, config: GameConfig): Fielded {
  const skill = cardSkill(card, player, config)
  return { position: player.position, altPosition: player.altPosition, nation: player.nation, rating: cardRating(card, player, config), ...(player.team ? { team: player.team } : {}), ...(skill ? { skill } : {}) }
}

/**
 * What the card's next star gives: rating (up to 99), and its skill unlocking or going up a level. Null at the top
 * star. For "Next star: …" on the card and the merge prompt, so a merge past 99 still says what it is for.
 */
export function nextStarGain(card: OwnedCard, player: Player, config: GameConfig): { rating: number, skill: { id: SkillId, from: number, to: number } | null } | null {
  if (card.stars >= config.cards.maxStars)
    return null
  const next = { ...card, stars: card.stars + 1 }
  const from = skillLevel(card.stars, config)
  const to = skillLevel(next.stars, config)
  return {
    rating: cardRating(next, player, config) - cardRating(card, player, config),
    skill: to > from ? { id: skillOf(player, config), from, to } : null,
  }
}

/**
 * Spare copies it takes to raise a card from `stars` to the next star: 2, then 6, 18, 54. The same as three cards
 * merging into one a star higher (`mergeCopies`), counted in copies of the one-star card.
 */
export function copiesToUpgrade(stars: number, config: GameConfig): number {
  const { mergeCopies } = config.cards
  return (mergeCopies - 1) * mergeCopies ** (stars - 1)
}

/** Whether the card has enough spare copies to go up a star now. */
export function canUpgrade(card: OwnedCard, config: GameConfig): boolean {
  return card.stars < config.cards.maxStars && card.copies >= copiesToUpgrade(card.stars, config)
}

/**
 * Spends spare copies to raise the card a star (+`mergeBonus` rating). The card keeps its id, its training and any
 * copies left over, so it stays in the lineup if it was there.
 */
export function upgradeCard(card: OwnedCard, config: GameConfig): OwnedCard {
  if (card.stars >= config.cards.maxStars)
    throw new GameRuleError('max-stars', 'This player is already at the top star level.')
  const needed = copiesToUpgrade(card.stars, config)
  if (card.copies < needed)
    throw new GameRuleError('copies', `Merging needs ${needed} spare copies; this card has ${card.copies}.`)
  return { ...card, stars: card.stars + 1, copies: card.copies - needed }
}

/** What selling returns: the card and its spare copies, each counted as one-star cards (a merged card is worth what went into it). */
export function sellValue(card: OwnedCard, player: Player, config: GameConfig): number {
  return config.cards.sellValue[player.rarity] * (config.cards.mergeCopies ** (card.stars - 1) + card.copies)
}

/** A card read from storage that may come from before copies stacked: anything missing is filled in. */
export function normaliseCard(card: Omit<OwnedCard, 'copies'> & { copies?: number | null }): OwnedCard {
  return { ...card, copies: Math.max(0, Math.floor(card.copies ?? 0)) }
}

/** Why a card cannot be trained: it has had every session its rarity allows, or it is already rated 99. */
export type TrainingBlock = 'maxed' | 'max-rating'

/**
 * What the card's next +1 rating costs, in coins or in tokens (the player picks), or why it cannot be trained. Each
 * training costs more than the last.
 */
export function trainingCost(card: OwnedCard, player: Player, config: GameConfig): { cost: number, tokens: number } | { blocked: TrainingBlock } {
  if (card.trained >= config.cards.trainingCap[player.rarity])
    return { blocked: 'maxed' }
  // Training past 99 would take coins and change nothing.
  if (cardRating(card, player, config) >= MAX_RATING)
    return { blocked: 'max-rating' }
  return { cost: config.cards.trainingCost[player.rarity] * (card.trained + 1), tokens: config.cards.trainingTokens[player.rarity] * (card.trained + 1) }
}

/** What the rules say when a card cannot be trained. */
export const TRAINING_BLOCKED: Record<TrainingBlock, string> = {
  'maxed': 'This card is fully trained.',
  'max-rating': `This card is already rated ${MAX_RATING}, the top rating.`,
}

export function train(card: OwnedCard, player: Player, config: GameConfig): { card: OwnedCard, cost: number } {
  const next = trainingCost(card, player, config)
  if ('blocked' in next)
    throw new GameRuleError(next.blocked, TRAINING_BLOCKED[next.blocked])
  return { card: { ...card, trained: card.trained + 1 }, cost: next.cost }
}

/** Cards that are not in the lineup count against the bench limit. */
export function benchCount(cards: readonly OwnedCard[], lineupIds: ReadonlyArray<string | null>): number {
  const inLineup = new Set(lineupIds.filter((id): id is string => id !== null))
  return cards.filter(card => !inLineup.has(card.id)).length
}

/** How many cards the bench holds: the base size, plus what the Chairman's Licence and bought bench slots add. */
export function benchLimit(state: { perks?: { licence: boolean, benchBuys: number } }, config: GameConfig): number {
  const perks = state.perks ?? { licence: false, benchBuys: 0 }
  return config.cards.benchSize + perks.benchBuys * config.shop.benchSlotsEach + (perks.licence ? config.shop.licenceBenchSlots : 0)
}

/** Whether `incoming` more cards fit. `limit` is the club's own `benchLimit`, never the base size. */
export function benchHasRoom(cards: readonly OwnedCard[], lineupIds: ReadonlyArray<string | null>, limit: number, incoming = 1): boolean {
  return benchCount(cards, lineupIds) + incoming <= limit
}

/** What happens to each player in a pack when it is signed: a new card (a bench place), a copy stacked on a card, or a sale. */
export type SigningOutcome = 'new' | 'copy' | 'sell'

export interface SigningPlan {
  outcomes: SigningOutcome[]
  /** Bench places the new cards need. Copies need none. */
  places: number
  /** Bench places free before signing. */
  room: number
  fits: boolean
}

/**
 * What signing these players would do, in pack order: a footballer the club already has (or signed earlier in the
 * same pack) stacks as a copy; anyone else is a new card and needs a bench place. The server checks this and the
 * pack screen shows it, so both agree on what fits.
 */
export function planSignings(cards: readonly OwnedCard[], lineupIds: ReadonlyArray<string | null>, playerIds: readonly string[], decisions: ReadonlyArray<'sign' | 'sell'>, limit: number): SigningPlan {
  const owned = new Set(cards.map(card => card.playerId))
  const outcomes = playerIds.map((playerId, index): SigningOutcome => {
    if (decisions[index] !== 'sign')
      return 'sell'
    if (owned.has(playerId))
      return 'copy'
    owned.add(playerId)
    return 'new'
  })
  const places = outcomes.filter(outcome => outcome === 'new').length
  const room = limit - benchCount(cards, lineupIds)
  return { outcomes, places, room, fits: places <= room }
}

/**
 * The squad after signing, from a plan: a copy adds one to the footballer's card, a new player is a one-star card with
 * the id `newId(index)`. A footballer appears once however many copies arrive.
 */
export function applySignings(cards: readonly OwnedCard[], playerIds: readonly string[], outcomes: readonly SigningOutcome[], newId: (index: number) => string): OwnedCard[] {
  const next = [...cards]
  for (const [index, playerId] of playerIds.entries()) {
    if (outcomes[index] === 'new') {
      next.push({ id: newId(index), playerId, stars: 1, trained: 0, copies: 0 })
    }
    else if (outcomes[index] === 'copy') {
      const at = next.findIndex(card => card.playerId === playerId)
      next[at] = { ...next[at], copies: next[at].copies + 1 }
    }
  }
  return next
}
