import type { Player } from './catalogue'
import type { ClubState, DayCounter, PackSource } from './club-state'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { OfferKind } from './pack-offers'
import type { Position } from './positions'
import { hashSeed } from '@ld/utils/random/rng'
import { dayIndex } from './advance'
import { albumSets, recordCollected } from './album'
import { applySignings, benchLimit, planSignings } from './cards'
import { GameRuleError } from './errors'
import { rollKey } from './flow'
import { checkShown, packOffer } from './pack-offers'
import { rollPack } from './packs'
import { addXp, recordProgress } from './progress'

export const NEW_CARD_PREFIX = 'new:'

export function usedToday(counter: DayCounter, day: number) {
  return counter.day === day ? counter.count : 0
}

export function bump(counter: DayCounter, day: number): DayCounter {
  return { day, count: usedToday(counter, day) + 1 }
}

/** Opens a pack: rolls the three players (seeded by how many packs this club has opened) and holds them as pending. */
function rollInto(ctx: FlowContext, state: ClubState, source: PackSource, options: { guaranteeStar?: boolean } = {}): ClubState {
  const roll = rollPack({
    catalogue: ctx.catalogue,
    tier: state.league.tier,
    pity: state.pity,
    seed: hashSeed(rollKey(ctx.clubId, ctx.secret), 'pack', state.packsOpened),
    config: ctx.config,
    guaranteeStar: options.guaranteeStar,
  })
  return holdPending(ctx, { ...state, pity: roll.pityAfter }, source, roll.players, roll.guaranteed)
}

/** Holds a pack's three players to be signed or sold, and counts it as opened. */
function holdPending(ctx: FlowContext, state: ClubState, source: PackSource, players: readonly Player[], guaranteed: boolean[]): ClubState {
  const next: ClubState = {
    ...state,
    packsOpened: state.packsOpened + 1,
    pendingPack: { no: state.packsOpened + 1, source, playerIds: players.map(player => player.id), guaranteed },
  }
  return addXp(recordProgress(next, 'openPacks'), ctx.config.pass.xp.pack, ctx.config)
}

/** Takes the offer the player saw (`shown`, its player ids in order) and holds its players as a pending pack. */
function buyOffer(ctx: FlowContext, paid: ClubState, kind: OfferKind, shown: readonly string[], position?: Position): ClubState {
  const offer = packOffer(ctx.clubId, ctx.state, kind, dayIndex(ctx.now, ctx.config), ctx.catalogue, ctx.config, position)
  checkShown(offer, shown)
  return holdPending(ctx, paid, kind, offer, offer.map(() => false))
}

function requireNoPending(state: ClubState) {
  if (state.pendingPack)
    throw new GameRuleError('pending-pack', 'Sign or sell the players from your last pack first.')
}

/** Opens a pack from the shelf, or a Star pack. */
export function openPack(ctx: FlowContext, source: 'shelf' | 'star'): FlowResult {
  const { state, config } = ctx
  requireNoPending(state)

  if (source === 'star') {
    if (state.starPacks < 1)
      throw new GameRuleError('no-packs', 'You have no Star packs.')
    return { state: rollInto(ctx, { ...state, starPacks: state.starPacks - 1 }, 'star', { guaranteeStar: true }) }
  }

  if (state.idle.shelfPacks < 1)
    throw new GameRuleError('no-packs', 'There are no packs on the shelf yet.')
  const capacity = state.idle.hasPass ? config.shelf.capacityWithPass : config.shelf.capacity
  // A full shelf has its clock stopped; taking a pack from it starts the clock again.
  const wasFull = state.idle.shelfPacks >= capacity
  const idle = { ...state.idle, shelfPacks: state.idle.shelfPacks - 1, shelfClockAt: wasFull ? ctx.now : state.idle.shelfClockAt }
  return { state: rollInto(ctx, { ...state, idle }, 'shelf') }
}

/** Buys the extra pack on offer (`shown`: its players, as the player saw them) with coins, `extraPacksPerDay` a day. */
export function buyPack(ctx: FlowContext, shown: readonly string[]): FlowResult {
  const { state, config, now } = ctx
  requireNoPending(state)
  const day = dayIndex(now, config)
  if (usedToday(state.extraPacks, day) >= config.shelf.extraPacksPerDay)
    throw new GameRuleError('daily-limit', `You can take ${config.shelf.extraPacksPerDay} of today's offers a day.`)
  if (state.coins < config.shelf.extraPackCoins)
    throw new GameRuleError('coins', `Today's offer costs ${config.shelf.extraPackCoins} coins.`)

  const paid: ClubState = { ...state, coins: state.coins - config.shelf.extraPackCoins, extraPacks: bump(state.extraPacks, day) }
  return {
    state: buyOffer(ctx, paid, 'buy', shown),
    ledger: [{ currency: 'coins', amount: -config.shelf.extraPackCoins, reason: 'buy-pack' }],
  }
}

/** Buys the Pro pack on offer (three players, one Pro or better, shown first) with coins, `market.proPack.perDay` a day. */
export function buyProPack(ctx: FlowContext, shown: readonly string[]): FlowResult {
  const { state, config, now } = ctx
  requireNoPending(state)
  const { coins, perDay } = config.market.proPack
  const day = dayIndex(now, config)
  if (usedToday(state.proPacks, day) >= perDay)
    throw new GameRuleError('daily-limit', `You can buy ${perDay} Pro ${perDay === 1 ? 'pack' : 'packs'} a day.`)
  if (state.coins < coins)
    throw new GameRuleError('coins', `The Pro offer costs ${coins} coins.`)
  const paid: ClubState = { ...state, coins: state.coins - coins, proPacks: bump(state.proPacks, day) }
  return {
    state: buyOffer(ctx, paid, 'pro', shown),
    ledger: [{ currency: 'coins', amount: -coins, reason: 'pro-pack' }],
  }
}

/** Buys the Position pack on offer for a position (every player plays it; shown first) with tokens. */
export function arcadePack(ctx: FlowContext, position: Position, shown: readonly string[]): FlowResult {
  const { state, config } = ctx
  requireNoPending(state)
  if (!['GK', 'DEF', 'MID', 'FWD'].includes(position))
    throw new GameRuleError('position', 'Choose a position.')
  if (state.tokens < config.cabinets.arcadePackTokens)
    throw new GameRuleError('tokens', `A position offer costs ${config.cabinets.arcadePackTokens} tokens.`)
  const day = dayIndex(ctx.now, config)
  const limit = config.cabinets.positionPacksPerDay
  if (limit !== undefined && usedToday(state.positionPacks, day) >= limit)
    throw new GameRuleError('daily-limit', `You can buy ${limit} Position ${limit === 1 ? 'pack' : 'packs'} a day.`)

  return {
    state: buyOffer(ctx, { ...state, tokens: state.tokens - config.cabinets.arcadePackTokens, positionPacks: bump(state.positionPacks, day) }, 'arcade', shown, position),
    ledger: [{ currency: 'tokens', amount: -config.cabinets.arcadePackTokens, reason: 'arcade-pack', ref: position }],
  }
}

export interface DecideResult {
  /** Players signed: new cards and copies together. */
  signed: number
  /** Of those, copies stacked on a card the club already had (no bench place). */
  copies: number
  sold: number
  coins: number
}

/**
 * A manager's choices for a pack, with the pack they were made for: its number and its players in the order shown.
 * All three come from the same reveal, so choices made for one pack can never be applied to another.
 */
export interface PackDecision {
  packNo: number
  playerIds: readonly string[]
  decisions: readonly string[]
}

/** The code of the refusal when the pack waiting is not the one the choices were made for. */
export const PACK_CHANGED = 'pack-changed'

/**
 * Signs or sells each of the three players from the pending pack. A footballer the club already has stacks on that
 * card as a spare copy and needs no bench place; anyone else becomes a one-star card on the bench, if there is room.
 *
 * The choices are positional, so they are bound to the pack they were made for: if another device has decided that
 * pack and opened another since (even one of the same size, or with the same players in another order), they are
 * refused with `pack-changed` and nothing changes. The app then shows the pack that is waiting now.
 */
export function decidePack(ctx: FlowContext, choice: PackDecision): FlowResult<DecideResult> {
  const { state, config } = ctx
  const { decisions } = choice
  const pending = state.pendingPack
  if (!pending)
    throw new GameRuleError('no-pending', 'There is no pack to sign or sell.')
  const samePack = choice.packNo === pending.no
    && choice.playerIds.length === pending.playerIds.length
    && choice.playerIds.every((id, at) => id === pending.playerIds[at])
  if (!samePack)
    throw new GameRuleError(PACK_CHANGED, 'That pack has changed since you saw it. Here is the one waiting now.')
  if (decisions.length !== pending.playerIds.length || decisions.some(choice => choice !== 'sign' && choice !== 'sell'))
    throw new GameRuleError('decisions', 'Choose sign or sell for every player.')

  const players = pending.playerIds.map((id) => {
    const player = ctx.players(id)
    if (!player)
      throw new Error(`The pack holds ${id}, which is not in the catalogue.`)
    return player
  })
  const plan = planSignings(ctx.cards, state.lineup, pending.playerIds, decisions as Array<'sign' | 'sell'>, benchLimit(state, config))
  if (!plan.fits)
    throw new GameRuleError('bench-full', `Your bench holds ${benchLimit(state, config)} players. Sell some to make room, or sell the new players.`)
  const signs = plan.outcomes.filter(outcome => outcome !== 'sell').length
  const copies = plan.outcomes.filter(outcome => outcome === 'copy').length

  const ledger: LedgerEntry[] = []
  let coins = 0
  for (const [index, player] of players.entries()) {
    if (plan.outcomes[index] !== 'sell')
      continue
    const value = config.cards.sellValue[player.rarity]
    coins += value
    ledger.push({ currency: 'coins', amount: value, reason: 'sell', ref: player.id })
  }

  let next: ClubState = { ...state, coins: state.coins + coins, pendingPack: null }
  next = recordCollected(next, pending.playerIds, albumSets(ctx.catalogue, config))
  if (signs > 0)
    next = recordProgress(next, 'signPlayers', signs)

  return {
    state: next,
    cards: applySignings(ctx.cards, pending.playerIds, plan.outcomes, index => `${NEW_CARD_PREFIX}${index}`),
    source: pending.source === 'arcade' ? 'arcade' : 'pack',
    ledger,
    extra: { signed: signs, copies, sold: players.length - signs, coins },
  }
}

export type { Player }
