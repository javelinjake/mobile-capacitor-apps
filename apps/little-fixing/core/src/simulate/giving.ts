import type { FinishId, Save, Village, Who } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { copyKey, readCopy } from '../rules/finishes'
import { findItem, uses } from '../rules/items'
import { canGo } from '../rules/jobs'
import { readyFor, seeToCard } from '../rules/notice-board'
import { answerOddCard, hasFor, oddCardUp } from '../rules/odd-cards'
import { givePresent, hasHadTheirs, takeAsPresent, wishers, wishOf } from '../rules/presents'
import { printing } from '../rules/printers'
import { FOR_THE_STALL, startSale } from '../rules/printing'
import { idlePrinters } from './plates'

/** Somebody who makes everybody what they would love, and never leaves a card up on the notice board. They listened, so they always guess right. */

/** Real seconds to read a card and hand things over, and to hear what somebody says about a present. */
export const GIVING_TAKES = { card: 10, present: 12 }

/** This week’s odd card, and the answer they were after. When it is a thing, there is one ready for it or they wait until there is. */
function oddOne(village: Village, save: Save) {
  const card = oddCardUp(village, save)
  const answer = card?.answers.find(({ isRight }) => isRight)
  return card && answer ? { card, answer } : null
}

interface Wanted {
  item: string
  finish?: FinishId
  count: number
}

/** What each person would love, for as long as there is a drawing of it and they are without. */
function wishes(village: Village, save: Save): (Wanted & { who: Who })[] {
  return wishers(village).filter(who => !hasHadTheirs(save, who)).flatMap((who) => {
    const { design: item, in: finish } = wishOf(village, who)!
    return save.designs.includes(item) ? [{ who, item, finish, count: 1 }] : []
  })
}

const coming = (save: Save, { item, finish }: Wanted) => printing(save).filter(print => print.for === FOR_THE_STALL && print.part === item && (!finish || print.finish === finish)).length
function has(save: Save, wanted: Wanted) {
  return Object.entries(save.stock).reduce((sum, [key, count]) => {
    const { item, finish } = readCopy(key)
    return item === wanted.item && (!wanted.finish || finish === wanted.finish) ? sum + count : sum
  }, 0)
}

/** On whatever printers have nothing better to do: a present before a card. Something in a finish waits until there is a spool of it. */
export function startToGive(village: Village, save: Save, { givesThings }: Kind): Save {
  if (!givesThings)
    return save
  let after = save
  const odd = oddOne(village, save)?.answer.takes
  for (const wanted of [...wishes(village, save), ...save.cards, ...odd ? [odd] : []] as Wanted[]) {
    const { item, finish } = wanted
    if (finish && after.finishes[finish] < uses(findItem(village, item)))
      continue
    for (let missing = wanted.count - has(after, wanted) - coming(after, wanted); missing > 0; missing--) {
      // The large one last, as ever. One that cannot make it leaves things as they are.
      const started = idlePrinters(after).toSorted((one, other) => Number(one.kind === 'large') - Number(other.kind === 'large')).map(({ id }) => startSale(village, after, id, item, FOR_THE_STALL, finish)).find(next => next !== after)
      if (!started)
        break
      after = started
    }
  }
  return after
}

/** Beside something of theirs: anywhere that is a walk to the same person. */
export const besideThem = ({ parts }: Village, who: Who) => `ask-${parts.find(part => part.who === who)!.id}` as const

export function thingsToGive(village: Village, save: Save, { givesThings }: Kind): Errand[] {
  if (!givesThings)
    return []
  const cards = save.cards.filter(card => readyFor(save, card) >= card.count)
  const odd = oddOne(village, save)
  return [
    ...odd && hasFor(save, odd.answer) ? [{ at: 'board' as const, seconds: GIVING_TAKES.card, act: (now: Save) => answerOddCard(village, now, odd.card.id, odd.answer.id) }] : [],
    ...cards.length > 0 ? [{ at: 'board' as const, seconds: cards.length * GIVING_TAKES.card, act: (now: Save) => cards.reduce((after, { id }) => seeToCard(village, after, id), now) }] : [],
    ...wishes(village, save).flatMap(({ who, item, finish }): Errand[] => {
      const key = copyKey({ item, finish })
      return save.stock[key] && canReach(village, save, who) ? [{ at: besideThem(village, who), seconds: GIVING_TAKES.present, act: now => givePresent(village, takeAsPresent(village, now, key), who) }] : []
    }),
  ]
}

/** Their first part is somewhere you can get to, so they are as well. */
function canReach({ parts }: Village, save: Save, who: Who): boolean {
  const { area, askAt = area } = parts.find(part => part.who === who)!
  return canGo(save, askAt)
}
