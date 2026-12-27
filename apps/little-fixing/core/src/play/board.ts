import type { Save, Village } from '../rules/types'
import type { Outcome } from './outcome'
import { pounds } from '../money'
import { finishCalled } from '../rules/finishes'
import { finishForACard, seeToCard } from '../rules/notice-board'
import { leftWith } from '../story/board'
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
      leftWith(card.who, pounds(card.pays), card.count, save.cardsDone),
      ...finish ? [`And a spool of ${finishCalled(village, finish).name.toLowerCase()}, wrapped in the card.`] : [],
    ),
  }
}
