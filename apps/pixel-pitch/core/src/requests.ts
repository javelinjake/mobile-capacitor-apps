import type { OwnedCard } from './cards'
import type { Player } from './catalogue'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { SkillId } from './config-skills'
import type { FlowContext, FlowResult } from './flow'
import type { Position, Rarity } from './positions'
import { albumSets, recordCollected } from './album'
import { applySignings, benchLimit, copiesToUpgrade, planSignings } from './cards'
import { packPool } from './catalogue'
import { GameRuleError } from './errors'
import { transferPrice, transfersNow } from './flow-market'
import { NEW_CARD_PREFIX } from './flow-packs'
import { oddsForTier } from './packs'
import { RARITIES } from './positions'
import { recordProgress } from './progress'
import { skillOf } from './skills'

// Player Requests: the transfer market's dearer route, for a manager who wants one footballer for a reason. The
// manager says what they want, sees every footballer who fits with their exact price, and chooses one before paying.
// No random outcome and no paid refresh. A bought footballer keeps their own skill and goes through the normal merge.

export type RequestKind = 'duplicate' | 'skill' | 'position' | 'nation' | 'team' | 'collection'
export const REQUEST_KINDS: readonly RequestKind[] = ['duplicate', 'skill', 'position', 'nation', 'team', 'collection']

/** What is asked for: a footballer already owned (`duplicate`), a skill, a position, a nation, an album team or set. */
export interface PlayerRequest {
  kind: RequestKind
  target: string
}

/** One footballer who fits a request, at the price the manager will pay, and whether they stack on a card. */
export interface RequestMatch {
  player: Player
  price: number
  /** Already in the squad: a spare copy on that card, no bench place needed. */
  stacks: boolean
}

/** Whether requests are open to the club: the switch is on and its league is high enough. */
export function requestsOpen(state: Pick<ClubState, 'league'>, config: GameConfig): boolean {
  return config.matchday.switches.recruitment && state.league.tier >= config.market.requests.fromTier
}

/** What a request costs for a footballer: the list price times `market.requests.priceMultiple`. */
export function requestPrice(player: Pick<Player, 'rarity'>, config: GameConfig): number {
  return Math.round(transferPrice(player, config) * config.market.requests.priceMultiple)
}

/** Rarities the club's league can sign: those its packs can hold. A Legend is not asked for before packs give them. */
function signable(state: Pick<ClubState, 'league'>, config: GameConfig): Set<Rarity> {
  const odds = oddsForTier(state.league.tier, config)
  return new Set(RARITIES.filter((_, index) => (odds[index] ?? 0) > 0))
}

/** A footballer whose card is at the top star: another copy would do nothing. */
const complete = (card: OwnedCard | undefined, config: GameConfig) => Boolean(card && card.stars >= config.cards.maxStars)

const RARITY_RANK = new Map(RARITIES.map((rarity, index) => [rarity, index]))

/**
 * Every footballer who fits a request, best first (rarity, then rating, then name). Only footballers in packs, of a
 * rarity the club's league can sign, and never one whose card here is already at the top star.
 */
export function requestMatches(request: PlayerRequest, ctx: Pick<FlowContext, 'state' | 'cards' | 'catalogue' | 'config'>): RequestMatch[] {
  const { state, cards, catalogue, config } = ctx
  const owned = new Map(cards.map(card => [card.playerId, card]))
  const rarities = signable(state, config)
  const collected = new Set(state.album.collected)
  const fits = (player: Player): boolean => {
    switch (request.kind) {
      case 'duplicate': return player.id === request.target && owned.has(player.id)
      case 'skill': return skillOf(player, config) === (request.target as SkillId)
      case 'position': return player.position === (request.target as Position) || player.altPosition === (request.target as Position)
      case 'nation': return String(player.nation) === request.target
      case 'team': return player.team === request.target
      case 'collection': return player.team === request.target && !collected.has(player.id)
    }
  }
  return packPool(catalogue, config)
    .filter(player => rarities.has(player.rarity) && !complete(owned.get(player.id), config) && fits(player))
    .sort((a, b) => (RARITY_RANK.get(b.rarity)! - RARITY_RANK.get(a.rarity)!) || b.rating - a.rating || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
    .map(player => ({ player, price: requestPrice(player, config), stacks: owned.has(player.id) }))
}

/** Why no request can be made today, in words, or null when one can. */
export function requestBlock(ctx: Pick<FlowContext, 'state' | 'config' | 'now'>): string | null {
  const { state, config, now } = ctx
  if (!config.matchday.switches.recruitment)
    return 'Player Requests are closed.'
  if (!requestsOpen(state, config))
    return 'Player Requests open in a higher league.'
  const counts = transfersNow(state, now, config)
  if ((counts.requests ?? 0) >= config.market.requests.perDay)
    return `You have made today's ${config.market.requests.perDay === 1 ? 'request' : 'requests'}. More tomorrow.`
  if (counts.bought.length >= config.market.transfer.buysPerDay)
    return `You have signed ${config.market.transfer.buysPerDay} players today, the most a day.`
  return null
}

/** What the next merge asks: copies held and needed, or null at the top star. */
export function mergeNeed(card: OwnedCard, config: GameConfig): { have: number, need: number } | null {
  return card.stars >= config.cards.maxStars ? null : { have: card.copies, need: copiesToUpgrade(card.stars, config) }
}

/**
 * Signs the footballer a manager chose from a request, as they saw it: the request, the footballer, the day it was
 * offered and the price quoted. Everything is checked again here: the day and price unchanged, the footballer still
 * fitting the request, the day's request and the day's and week's signings, the coins and the bench.
 */
export function buyRequest(ctx: FlowContext, input: { request: PlayerRequest, playerId: string, day: number, price: number }): FlowResult<{ player: Player, price: number }> {
  const { state, cards, catalogue, config, now } = ctx
  const counts = transfersNow(state, now, config)
  if (input.day !== counts.day)
    throw new GameRuleError('expired', 'That offer was for another day. Look again.')
  const block = requestBlock(ctx)
  if (block)
    throw new GameRuleError('request-limit', block)
  // Signed today already (a request sent again after its answer was lost, where a day allows more than one).
  if (counts.bought.includes(input.playerId))
    throw new GameRuleError('bought', 'You have signed that player already today.')
  const match = requestMatches(input.request, ctx).find(entry => entry.player.id === input.playerId)
  if (!match)
    throw new GameRuleError('not-offered', 'That player no longer fits the request. Look again.')
  if (match.price !== input.price)
    throw new GameRuleError('price-changed', `The price is now ${match.price.toLocaleString('en-GB')} coins. Look again.`)
  const { player, price } = match
  const top = player.rarity === 'star' || player.rarity === 'legend'
  if (top && counts.topBuys >= config.market.transfer.topBuysPerWeek)
    throw new GameRuleError('weekly-limit', `You can sign ${config.market.transfer.topBuysPerWeek} Stars or Legends a week from the market.`)
  if (state.coins < price)
    throw new GameRuleError('coins', `${player.name} costs ${price.toLocaleString('en-GB')} coins.`)
  const plan = planSignings(cards, state.lineup, [player.id], ['sign'], benchLimit(state, config))
  if (!plan.fits)
    throw new GameRuleError('bench-full', `Your bench holds ${benchLimit(state, config)} players. Sell some to make room.`)
  let next: ClubState = {
    ...state,
    coins: state.coins - price,
    transfers: { ...counts, bought: [...counts.bought, player.id], topBuys: counts.topBuys + (top ? 1 : 0), requests: (counts.requests ?? 0) + 1 },
  }
  next = recordProgress(recordCollected(next, [player.id], albumSets(catalogue, config)), 'signPlayers')
  return {
    state: next,
    cards: applySignings(cards, [player.id], plan.outcomes, () => `${NEW_CARD_PREFIX}request`),
    source: 'pack',
    ledger: [{ currency: 'coins', amount: -price, reason: 'request', ref: player.id }],
    extra: { player, price },
  }
}
