import type { Player } from './catalogue'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { FlowContext, FlowResult } from './flow'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { dayIndex } from './advance'
import { albumSets, recordCollected } from './album'
import { applySignings, benchLimit, planSignings } from './cards'
import { packPool } from './catalogue'
import { weekOf } from './challenge'
import { GameRuleError } from './errors'
import { NEW_CARD_PREFIX } from './flow-packs'
import { recordProgress } from './progress'

/**
 * The transfer list: each club its own named players a day, at fixed prices (see `market.transfer`). It is how a
 * player buys the copies a card needs for its next star, instead of waiting on packs. The list is drawn from the club
 * and the day, so it is the same all day on every device; the price is ten times the sell value, so buying a player
 * to sell them never pays.
 */
export function transferOffer(clubId: string | number, day: number, catalogue: readonly Player[], config: GameConfig): Player[] {
  const rng = createRng(hashSeed(clubId, 'transfers', day))
  // Sorted first, so the list is the same whatever order the catalogue came in (the api reads it from the database).
  const pool = [...packPool(catalogue, config)].sort((a, b) => a.id.localeCompare(b.id))
  const of = (rarity: Player['rarity']) => rng.shuffle(pool.filter(player => player.rarity === rarity))
  const { pros, stars, legendChance } = config.market.transfer
  const legend = rng.next() < legendChance
  const top = [...(legend ? of('legend').slice(0, 1) : []), ...of('star').slice(0, legend ? stars - 1 : stars)]
  return [...top, ...of('pro').slice(0, pros)]
}

/** What a player costs on the transfer list. */
export function transferPrice(player: Pick<Player, 'rarity'>, config: GameConfig): number {
  return config.cards.sellValue[player.rarity] * config.market.transfer.priceMultiple
}

/** Today's and this week's buys, started again when the day or week has turned. */
export function transfersNow(state: Pick<ClubState, 'transfers'>, now: number, config: GameConfig): ClubState['transfers'] {
  const day = dayIndex(now, config)
  const week = weekOf(day)
  const { transfers } = state
  return {
    day,
    bought: transfers.day === day ? transfers.bought : [],
    week,
    topBuys: transfers.week === week ? transfers.topBuys : 0,
    requests: transfers.day === day ? transfers.requests ?? 0 : 0,
  }
}

const isTop = (player: Pick<Player, 'rarity'>) => player.rarity === 'star' || player.rarity === 'legend'

/**
 * Buys a player from today's transfer list. Each one once, `buysPerDay` a day, and Stars and Legends `topBuysPerWeek`
 * a week. A footballer the club already has stacks on that card as a spare copy; anyone else needs a bench place.
 */
export function buyTransfer(ctx: FlowContext, playerId: string): FlowResult<{ player: Player, price: number }> {
  const { state, cards, catalogue, config, now, clubId } = ctx
  const counts = transfersNow(state, now, config)
  const player = transferOffer(clubId, counts.day, catalogue, config).find(entry => entry.id === playerId)
  if (!player)
    throw new GameRuleError('not-offered', 'That player is not on today\'s transfer list.')
  if (counts.bought.includes(playerId))
    throw new GameRuleError('bought', 'You have bought that player today.')
  if (counts.bought.length >= config.market.transfer.buysPerDay)
    throw new GameRuleError('daily-limit', `You can buy ${config.market.transfer.buysPerDay} players a day from the list.`)
  if (isTop(player) && counts.topBuys >= config.market.transfer.topBuysPerWeek)
    throw new GameRuleError('weekly-limit', `You can buy ${config.market.transfer.topBuysPerWeek} Stars or Legends a week from the list.`)
  const price = transferPrice(player, config)
  if (state.coins < price)
    throw new GameRuleError('coins', `${player.name} costs ${price.toLocaleString('en-GB')} coins.`)
  const plan = planSignings(cards, state.lineup, [player.id], ['sign'], benchLimit(state, config))
  if (!plan.fits)
    throw new GameRuleError('bench-full', `Your bench holds ${benchLimit(state, config)} players. Sell some to make room.`)

  let next: ClubState = {
    ...state,
    coins: state.coins - price,
    transfers: { ...counts, bought: [...counts.bought, player.id], topBuys: counts.topBuys + (isTop(player) ? 1 : 0) },
  }
  next = recordProgress(recordCollected(next, [player.id], albumSets(catalogue, config)), 'signPlayers')
  return {
    state: next,
    cards: applySignings(cards, [player.id], plan.outcomes, () => `${NEW_CARD_PREFIX}transfer`),
    source: 'pack',
    ledger: [{ currency: 'coins', amount: -price, reason: 'transfer', ref: player.id }],
    extra: { player, price },
  }
}
