import type { Rng } from '@ld/utils/random/rng'
import type { Item } from './items'
import type { Card, FinishId, Part, Save, Village, Who } from './types'
import { dayName } from './calendar'
import { designsToPrint } from './designs'
import { createDice } from './dice'
import { addFinish, finishCalled, FINISHES_ARE, readCopy } from './finishes'
import { blockOf, findItem, forSale, salePlastic } from './items'
import { canGo } from './jobs'
import { hasStall } from './printing'
import { bank } from './takings'
import { rules } from './village'

/**
 * The notice board on the high street. Somebody pins a card up most mornings, asking for a few of something you know how
 * to make. Nobody is waiting, nothing is said about it, and one that has been up for a week comes down again without a word.
 * What a card asks for comes out of the box you keep for the stall.
 */

/** Rolls of `Card.note`. Whoever writes the endings takes the remainder. */
const NOTES = 1000

export const isCardDay = (save: Pick<Save, 'day'>): boolean => save.day >= rules.board.fromDay
/** Somewhere to pin one more. */
export const hasRoomForACard = (save: Pick<Save, 'cards'>): boolean => save.cards.length < rules.board.holds

/** This morning’s cards: a week-old one comes down, and there is somebody new, or two of them on a Thursday. */
export function morningCards(village: Village, save: Save): Save {
  if (!isCardDay(save))
    return save
  const { staysFor, holds, aDay, onAThursday } = village.rules.board
  const cards = save.cards.filter(({ day }) => save.day - day < staysFor)
  const most = Math.min(holds - cards.length, dayName(save.day) === 'Thursday' ? onAThursday : aDay)
  const dice = createDice(save, 'notice-board')
  for (let index = 0; index < most; index++) {
    const card = drawCard(village, save, cards, `card-${save.day}-${index}`, dice.fork(`${index}`))
    if (card)
      cards.push(card)
  }
  return cards.length === save.cards.length && cards.every((card, index) => card === save.cards[index]) ? save : { ...save, cards }
}

/** They have something you could have been asked about by now: Ines has not come until the ticket machine works. */
const isAbout = (save: Save) => ({ askAt, area, needs }: Part): boolean => canGo(save, askAt ?? area) && needs.every(id => save.fitted[id])
/**
 * Who writes them: everybody who lives here, once you could walk up to them. A card from somebody you have never heard of would
 * be a puzzle, and one from Ida in May would give her away. Nobody from down the line, who have boards of their own.
 */
export const writers = (village: Village, save: Save): Who[] => [...new Set(village.parts.filter(isAbout(save)).map(({ who }) => who))].sort()

/** A third of them want something special: one of your drawings, or a thing in a finish once you could have one. */
function drawCard(village: Village, save: Save, cards: readonly Card[], id: string, dice: Rng): Card | null {
  const { fewest, most, somethingSpecial, paysMore, paysMoreForAFinish } = village.rules.board
  const isUp = (item: string) => cards.some(card => card.item === item)
  const usual = forSale(village, save).filter(({ id: item, big }) => !big && blockOf(village, item) && !isUp(item))
  const drawings = designsToPrint(village, save).filter(({ id: item }) => !isUp(item))
  const isSpecial = dice.int(1, 100) <= somethingSpecial
  const wantsAFinish = isSpecial && hasStall(save) && (drawings.length === 0 || dice.int(0, 1) === 1)
  const inPLA = usual.filter(({ id: item }) => salePlastic(village, save, item) === FINISHES_ARE)
  const choices: readonly Item[] = wantsAFinish ? inPLA : isSpecial && drawings.length > 0 ? drawings : usual
  if (choices.length === 0)
    return null
  const { id: item, sells } = dice.pick(choices)
  // Nobody asks for one of what you made for them in the first place.
  const owner = village.parts.find(part => part.id === item)?.who
  const who = writers(village, save).filter(name => name !== owner && !cards.some(card => card.who === name))
  if (who.length === 0)
    return null
  const finish = wantsAFinish ? dice.pick(village.finishes.filter(({ costs }) => costs !== undefined)).id : undefined
  const count = dice.int(fewest, finish || isSpecial ? Math.min(2, most) : most)
  return {
    id,
    who: dice.pick(who),
    item,
    count,
    ...(finish ? { finish } : {}),
    day: save.day,
    pays: Math.round(count * sells * (100 + (finish ? paysMoreForAFinish : paysMore)) / 100),
    note: dice.int(0, NOTES - 1),
  }
}

/** Whether something out of the box would do. Somebody who has not said does not mind what it is in. */
function wouldDo({ item, finish }: Pick<Card, 'item' | 'finish'>) {
  return (key: string): boolean => {
    const copy = readCopy(key)
    return copy.item === item && (finish === undefined || copy.finish === finish)
  }
}

/** How many of what a card asks for are in the box. */
export function readyFor(save: Pick<Save, 'stock'>, card: Pick<Card, 'item' | 'finish'>): number {
  return Object.entries(save.stock).reduce((sum, [key, count]) => wouldDo(card)(key) ? sum + count : sum, 0)
}

/** One card in every so many comes with a finish pinned to it. */
export const bringsAFinish = (village: Village, save: Pick<Save, 'cardsDone'>): boolean => (save.cardsDone + 1) % village.rules.board.finishEvery === 0

/** Which one, for the card you are about to see to. */
export function finishForACard(village: Village, save: Save): FinishId | null {
  return bringsAFinish(village, save) ? createDice({ seed: save.seed, day: save.cardsDone }, 'pinned-to-it').pick(village.finishes.filter(({ costs }) => costs !== undefined)).id : null
}

/** The box without so many of something, the plain ones first. Null when there are not that many. */
export function takeFromTheBox(box: Save['stock'], wanted: Pick<Card, 'item' | 'finish'>, count: number): Save['stock'] | null {
  const stock = { ...box }
  const plainFirst = Object.keys(stock).filter(wouldDo(wanted)).sort((one, other) => one.length - other.length || one.localeCompare(other))
  let left = count
  for (const key of plainFirst) {
    const taken = Math.min(left, stock[key]!)
    left -= taken
    stock[key]! -= taken
    if (stock[key] === 0)
      delete stock[key]
  }
  return left > 0 ? null : stock
}

/** They are taken their things, out of the box, the plain ones first, and the money is where the card was. */
export function seeToCard(village: Village, save: Save, id: string): Save {
  const card = save.cards.find(one => one.id === id)
  const stock = card && takeFromTheBox(save.stock, card, card.count)
  if (!card || !stock)
    return save
  const paid = bank({ ...save, stock, cards: save.cards.filter(one => one !== card), cardsDone: save.cardsDone + 1 }, { what: 'card', count: card.count, money: card.pays })
  const finish = finishForACard(village, save)
  return finish ? addFinish(village, paid, finish) : paid
}

/** "Three egg cups in silk" needs to know what silk is called. */
export const lookOfCard = (village: Village, { finish }: Pick<Card, 'finish'>): string | null => finish ? finishCalled(village, finish).name.toLowerCase() : null
export const nameOfCard = (village: Village, { item }: Pick<Card, 'item'>): string => findItem(village, item).name
