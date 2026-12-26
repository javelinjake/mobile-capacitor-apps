import type { Rng } from '@ld/utils/random/rng'
import type { Card, FinishId, GameId, Save, Village } from '../rules/types'
import type { DuckId } from './ducks'
import type { PrizeKind } from './numbers'
import { finishesByVan } from '../rules/deliveries'
import { createDice } from '../rules/dice'
import { addFinish } from '../rules/finishes'
import { hasRoomForACard, isBoardUp } from './board'
import { ducksToWin } from './ducks'
import { TRIES, triesLeft } from './goes'
import { PRIZES } from './numbers'

/** What there is to win on the pier, and where it goes when you have won it. */

export type Prize
  /** Onto the edge of your bath. */
  = | { kind: 'duck', duck: DuckId }
    /** Into the box for the stall. */
    | { kind: 'egg' }
    /** On to the rack at home: a small spool. */
    | { kind: 'finish', finish: FinishId }
    /** Pinned to the notice board. */
    | { kind: 'card', card: Card }

export const EGG = 'dragon-eggs'

/** Whose game it is, and so who gives you a card. */
export const RUNS: Record<GameId, 'Olwen' | 'Mr Cole'> = { 'hook-a-duck': 'Olwen', 'claw': 'Mr Cole' }

/**
 * Everything one game has to give away today, shuffled: the ducks you have not got, the finishes you could buy, eggs, and a
 * card. Nothing is ever offered with nowhere to put it, so there are no ducks once you have all nine, no finishes until you
 * have a stall to use one for, and no cards until there is a board with room on it.
 */
export interface Prizes {
  ducks: DuckId[]
  finishes: FinishId[]
  card: Card | null
}

export function prizesToday(village: Village, save: Save, game: GameId, isUp = isBoardUp(save)): Prizes {
  const dice = createDice(save, `prizes-${game}`)
  return {
    ducks: dice.fork('ducks').shuffle(ducksToWin(save).map(({ id }) => id)),
    finishes: dice.fork('finishes').shuffle(finishesByVan(village, save).map(({ id }) => id)),
    card: isUp && hasRoomForACard(save) ? cardFrom(village, save, game, dice.fork('card')) : null,
  }
}

/** A few of one of the everyday things, for whoever runs the game, and they pay well over the odds. */
function cardFrom({ everyday }: Village, { day }: Save, game: GameId, dice: Rng): Card {
  const { id: item, sells } = dice.pick(everyday)
  const count = dice.int(PRIZES.cardWantsFrom, PRIZES.cardWantsTo)
  return { id: `${game}-${day}`, who: RUNS[game], item, count, day, pays: Math.round(count * sells * (100 + PRIZES.cardPaysMore) / 100), note: 0 }
}

/** The first of a kind that is still to be had. An egg is always to be had. */
export function prizeOf(kind: PrizeKind, { ducks, finishes, card }: Prizes, number = 0): Prize | null {
  const [duck, finish] = [ducks[number], finishes[number]]
  switch (kind) {
    case 'duck': return duck ? { kind, duck } : null
    case 'finish': return finish ? { kind, finish } : null
    case 'card': return card && number === 0 ? { kind, card } : null
    case 'egg': return { kind }
  }
}

/** Puts a prize where it goes. There is only one of each duck, so a duck you have is never counted twice. */
function give(village: Village, save: Save, prize: Prize): Save {
  switch (prize.kind) {
    case 'duck': return { ...save, finds: { ...save.finds, [prize.duck]: 1 } }
    case 'egg': return { ...save, stock: { ...save.stock, [EGG]: (save.stock[EGG] ?? 0) + 1 } }
    case 'finish': return addFinish(village, save, prize.finish, PRIZES.finishPrints)
    case 'card': return { ...save, cards: [...save.cards, prize.card] }
  }
}

/** You have won something: it goes where it goes, and today's go is over. */
export function win(village: Village, save: Save, game: GameId, prize: Prize): Save {
  const left = triesLeft(village, save, game)
  if (left === 0)
    return save
  return { ...give(village, save, prize), goes: { ...save.goes, [game]: { day: save.day, tries: TRIES[game] - left + 1, won: prize.kind } } }
}
