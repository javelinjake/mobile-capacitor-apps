import type { LostView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { createRng } from '@ld/utils/random/rng'

export const LOST_BOT = {
  /** How long a pretend player takes to "hear" what a customer wants and find it. Longer when it is only described. */
  findMs: [2_500, 7_000],
  findByWordsMs: [4_000, 10_000],
  /** How often they send a lookalike first. */
  wrongChance: 0.25,
  /**
   * How long they wait before sending their own customer away. Other pretend players serve well inside this; a
   * person never heard them ask.
   */
  patienceMs: 15_000,
} as const

/**
 * Pretend players cannot talk or listen, so they peek at who wants what. When a customer anywhere wants something on
 * their counter, they send it after a pause, now and then sending a lookalike first. Their own customers give up after a
 * while, since a person holding the thing never heard them ask.
 */
export const lostBrain: BotBrain<LostView> = ({ game, view, me, playing, now, truth }) => {
  const state = truth.game
  if (!playing || game.phase !== 'shift' || state?.kind !== 'lost' || now >= state.deadlineAt || now < (state.lockedUntil[me] ?? 0))
    return null
  const key = `lost:${view.gamesPlayed}:${game.shift}`
  const counter = state.counters[me] ?? []

  for (const playerId of state.players) {
    const customer = state.customers[playerId]
    if (playerId === me || !customer || !counter.includes(customer.itemId))
      continue
    const rng = createRng(`${key}:${customer.id}:${me}`)
    const missed = state.misses[me]
    const triedWrong = missed !== null && missed !== undefined && missed.to === playerId && missed.at >= customer.arrivedAt
    const family = state.items.find(item => item.id === customer.itemId)?.family
    const lookalike = counter.find(itemId => itemId !== customer.itemId && state.items.find(item => item.id === itemId)?.family === family)
      ?? counter.find(itemId => itemId !== customer.itemId)
    const wrongFirst = rng.next() < LOST_BOT.wrongChance && lookalike && !triedWrong
    return {
      key: `${key}:${customer.id}:${wrongFirst ? 'wrong' : 'right'}`,
      waitMs: game.byWords ? LOST_BOT.findByWordsMs : LOST_BOT.findMs,
      message: () => ({ t: 'lost.send', itemId: wrongFirst && lookalike ? lookalike : customer.itemId, to: playerId }),
    }
  }

  const mine = state.customers[me]
  if (mine && now - mine.arrivedAt >= LOST_BOT.patienceMs)
    return { key: `${key}:${mine.id}:skip`, waitMs: [0, 1_000], message: () => ({ t: 'lost.skip', customer: mine.id }) }
  return null
}
