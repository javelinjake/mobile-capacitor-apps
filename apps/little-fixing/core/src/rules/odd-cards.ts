import type { Save, Village, Who } from './types'
import { createDice } from './dice'
import { findItem } from './items'
import { takeFromTheBox, writers } from './notice-board'
import data from './odd-cards.json'
import { bank } from './takings'

/**
 * One card on the notice board that is not “three of these, please”: it has a question on it, and you pick an answer. Some
 * want to know something about printing, some want a thing out of your box and leave which to you, and some are a sum. There
 * is a new one each week from June. Nobody minds a wrong answer. One you never got round to comes down again and has its
 * turn another week, and they all start again when you have had the lot.
 */

export interface OddAnswer {
  id: string
  /** What goes out of your box with it. Nothing, when they only want telling. */
  takes?: { item: string, count: number }
  isRight?: true
}
export interface OddCard {
  id: string
  who: Who
  answers: OddAnswer[]
}
/** What you said to each, and the day. */
export type OddSaid = Record<string, { day: number, answer: string }>

const { fromDay, upFor, comesBackAfter, advicePays, thingsPayMore } = data
export const oddCards = data.cards as OddCard[]

const inHundreds = (pounds: number, more: number) => Math.round(pounds * (100 + more) / 100)

/** The day this week’s went up. */
const upSince = (day: number) => day - (day - fromDay) % upFor

/** This week’s, whether you have answered it or not. The same one from one Wednesday to the next, whatever you do in between. */
function thisWeeks(village: Village, save: Save): OddCard | null {
  if (save.day < fromDay)
    return null
  const since = upSince(save.day)
  const isDue = ({ id, who }: OddCard) => {
    const said = save.odd[id]
    return (!said || said.day >= since || since - said.day >= comesBackAfter) && writers(village, save).includes(who)
  }
  const answered = oddCards.find(({ id }) => (save.odd[id]?.day ?? 0) >= since)
  if (answered)
    return answered
  // The first few are the ones from people you know by June, in an order of this village’s own.
  const inOrder = createDice({ seed: save.seed, day: 1 }, 'odd-cards').shuffle([...oddCards])
  const turn = (since - fromDay) / upFor % inOrder.length
  return [...inOrder.slice(turn), ...inOrder.slice(0, turn)].find(isDue) ?? null
}

/** The one that is up and waiting for an answer. */
export function oddCardUp(village: Village, save: Save): OddCard | null {
  const card = thisWeeks(village, save)
  return card && (save.odd[card.id]?.day ?? 0) < upSince(save.day) ? card : null
}

/** What came of the last thing you said. It is up from the next morning, for a week. */
export function lastSaid({ odd, day }: Pick<Save, 'odd' | 'day'>): { card: OddCard, answer: string } | null {
  const isUp = ({ id }: OddCard) => odd[id] !== undefined && odd[id].day < day && day - odd[id].day <= upFor
  // Answered late one week and early the next, there would be two of them. The newer one goes up over the other.
  const card = oddCards.filter(isUp).sort((one, other) => odd[other.id]!.day - odd[one.id]!.day)[0]
  return card ? { card, answer: odd[card.id]!.answer } : null
}

/** How many of it are in the box, in any finish or in none. */
export const hasFor = (save: Pick<Save, 'stock'>, { takes }: OddAnswer): boolean => !takes || takeFromTheBox(save.stock, { item: takes.item }, takes.count) !== null

/** What they give you for it: for something told, or for something over its ticket when it was just what they were after. */
export function oddPays(village: Village, { takes, isRight }: OddAnswer): number {
  const how = isRight ? 'right' : 'other'
  return takes ? inHundreds(findItem(village, takes.item).sells * takes.count, thingsPayMore[how]) : advicePays[how]
}

/** You pick one. That is what you said, and nobody asks twice in a week. */
export function answerOddCard(village: Village, save: Save, cardId: string, answerId: string): Save {
  const card = oddCardUp(village, save)
  const answer = card?.id === cardId ? card.answers.find(({ id }) => id === answerId) : undefined
  const stock = answer?.takes ? takeFromTheBox(save.stock, { item: answer.takes.item }, answer.takes.count) : save.stock
  if (!card || !answer || !stock)
    return save
  return bank({ ...save, stock, odd: { ...save.odd, [card.id]: { day: save.day, answer: answer.id } } }, { what: 'card', count: answer.takes?.count ?? 1, money: oddPays(village, answer) })
}

/** Without anything said to a card, or in an answer, that this version of the game does not have. */
export const tidyOdd = (odd: OddSaid): OddSaid => Object.fromEntries(Object.entries(odd).filter(([id, { answer }]) => oddCards.some(card => card.id === id && card.answers.some(one => one.id === answer))))
