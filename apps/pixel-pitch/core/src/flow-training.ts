import type { OwnedCard } from './cards'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { FlowContext, FlowResult } from './flow'
import { TRAINING_BLOCKED, trainingCost } from './cards'
import { GameRuleError } from './errors'
import { groundEffect } from './grounds'
import { recordProgress } from './progress'

const MINUTE = 60_000

/** How many players the training ground takes at once, its session length and its discount (all 0 when not built). */
export function trainingGround(state: ClubState, config: GameConfig) {
  const level = groundEffect(state, 'training', config)
  return { slots: level?.slots ?? 0, minutes: level?.trainMinutes ?? 0, discount: level?.discount ?? 0 }
}

/** What a session costs for this card at the training ground: the on-the-spot coin price less the discount. */
export function sessionCost(onTheSpot: number, discount: number): number {
  return Math.ceil(onTheSpot * (1 - discount))
}

/** Refuses selling or training a card on the spot while it is in a training-ground session. */
export function checkNotTraining(state: ClubState, cardId: string, name: string) {
  if (state.grounds.training.some(session => session.cardId === cardId))
    throw new GameRuleError('in-training', `${name} is at the training ground. Collect them when the session ends.`)
}

/**
 * Puts a player in a training-ground session: paid now, in coins, at the ground's discount, and +1 trained when it
 * ends and is collected. One session per player at a time, as many players as the ground has slots.
 */
export function startTraining(ctx: FlowContext, cardId: string): FlowResult<{ cardId: string, cost: number, readyAt: number }> {
  const { state, cards, players, config, now } = ctx
  const ground = trainingGround(state, config)
  if (ground.slots === 0)
    throw new GameRuleError('no-training-ground', 'Build the Training Ground first.')
  const card = cards.find(entry => entry.id === cardId)
  if (!card)
    throw new GameRuleError('not-owned', 'That player is not in your squad.')
  const player = players(card.playerId)
  if (!player)
    throw new Error(`Card ${card.id} refers to ${card.playerId}, which is not in the catalogue.`)
  if (state.grounds.training.some(session => session.cardId === cardId))
    throw new GameRuleError('in-training', `${player.name} is already training.`)
  if (state.grounds.training.length >= ground.slots)
    throw new GameRuleError('slots-full', 'Every training slot is in use. Collect a player first.')
  const price = trainingCost(card, player, config)
  if ('blocked' in price)
    throw new GameRuleError(price.blocked, TRAINING_BLOCKED[price.blocked])
  const cost = sessionCost(price.cost, ground.discount)
  if (state.coins < cost)
    throw new GameRuleError('coins', `The session costs ${cost.toLocaleString('en-GB')} coins.`)
  const readyAt = now + ground.minutes * MINUTE
  const paid: ClubState = { ...state, coins: state.coins - cost, grounds: { ...state.grounds, training: [...state.grounds.training, { cardId, readyAt }] } }
  return {
    state: recordProgress(paid, 'trainPlayers'),
    ledger: [{ currency: 'coins', amount: -cost, reason: 'train', ref: `ground:${cardId}` }],
    extra: { cardId, cost, readyAt },
  }
}

/**
 * Collects every session that has ended: each player +1 trained. A player who can no longer take it (sold is not
 * allowed; merged up to the top rating can happen) is let go of the session without the point.
 */
export function collectTraining(ctx: FlowContext): FlowResult<{ collected: Array<{ cardId: string, trained: number }> }> {
  const { state, cards, players, config, now } = ctx
  const done = state.grounds.training.filter(session => session.readyAt <= now)
  if (done.length === 0)
    throw new GameRuleError('nothing-ready', 'No training session has ended yet.')
  const finished = new Set(done.map(session => session.cardId))
  const collected: Array<{ cardId: string, trained: number }> = []
  const next: OwnedCard[] = cards.map((card) => {
    if (!finished.has(card.id))
      return card
    const player = players(card.playerId)
    if (!player || 'blocked' in trainingCost(card, player, config))
      return card
    collected.push({ cardId: card.id, trained: card.trained + 1 })
    return { ...card, trained: card.trained + 1 }
  })
  return {
    state: { ...state, grounds: { ...state.grounds, training: state.grounds.training.filter(session => !finished.has(session.cardId)) } },
    cards: next,
    extra: { collected },
  }
}
