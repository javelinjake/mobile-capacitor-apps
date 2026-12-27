import type { Save, Village } from '../rules/types'
import type { Outcome } from './outcome'
import { pounds } from '../money'
import { finishCalled } from '../rules/finishes'
import { finishForACard, seeToCard } from '../rules/notice-board'
import { answerOddCard, lastSaid, oddCards, oddPays } from '../rules/odd-cards'
import { leftWith, noticesOn } from '../story/board'
import { oddCardWords, oddPaid } from '../story/odd-cards'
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

/** Your answer to the odd one, what they say to it, and what is under the pin. */
export function oddCardAnswered(village: Village, save: Save, cardId: string, answerId: string): Outcome {
  const after = answerOddCard(village, save, cardId, answerId)
  if (after === save)
    return { save, says: [] }
  const card = oddCards.find(({ id }) => id === cardId)!
  const pays = oddPays(village, card.answers.find(({ id }) => id === answerId)!)
  return { save: after, says: [{ who: card.who, words: oddCardWords[cardId]!.answers[answerId]!.says }, ...tell(oddPaid(card.who, pounds(pays)))] }
}

/** All the other bits of paper. What came of the last thing you said to somebody is at the front of them. */
export function papersOn(save: Save): string[] {
  const last = lastSaid(save)
  return [...last ? [oddCardWords[last.card.id]!.answers[last.answer]!.later] : [], ...noticesOn(save)]
}
