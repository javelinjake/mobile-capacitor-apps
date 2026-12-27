import type { Save, Village } from '../rules/types'
import type { Outcome } from './outcome'
import { pounds } from '../money'
import { finishCalled } from '../rules/finishes'
import { finishForACard, seeToCard } from '../rules/notice-board'
import { tell } from './outcome'

/** Seeing to a card off the notice board. You are told what was where the card had been. */
export function cardSeenTo(village: Village, save: Save, id: string): Outcome {
  const card = save.cards.find(one => one.id === id)
  const after = seeToCard(village, save, id)
  if (!card || after === save)
    return { save, says: [] }
  const finish = finishForACard(village, save)
  return {
    save: after,
    says: tell(
      `You leave ${card.count === 1 ? 'it' : 'them'} with ${card.who}. ${pounds(card.pays)}, and the drawing pin back.`,
      ...finish ? [`And a spool of ${finishCalled(village, finish).name.toLowerCase()}, wrapped in the card.`] : [],
    ),
  }
}
