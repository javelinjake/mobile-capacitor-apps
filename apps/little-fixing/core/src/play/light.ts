import type { MessageId } from '../rules/other-light'
import type { Save, Village } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { canWaitForTheDark, properlyDark } from '../rules/after-dark'
import { passTime } from '../rules/day'
import { answerLight, hasAnswered, hasMetMerrin, learnLetter, lettersOf, messages, messageWaiting } from '../rules/other-light'
import { weatherOn } from '../rules/weather'
import { answerCalled } from '../story/chapters'
import { tell } from './outcome'

/** Looking out at the other light, reading what it says and saying something back. Nothing about it has to be quick. */

/** Something new to read, on a day when you can stop up there until it is dark enough to answer. */
const canRead = (save: Save) => messageWaiting(save) !== null && canWaitForTheDark(save)

export const lightLabel = (save: Save): string => canRead(save) ? 'Read the light' : 'Look at the light'

export function atTheLight(save: Save): Outcome {
  if (canRead(save))
    return { save, says: [], then: { kind: 'light' } }
  if (weatherOn(save) === 'fog')
    return { save, says: tell('There’s nothing out there but fog. It’ll still be there behind it.') }
  if (messageWaiting(save))
    return { save, says: tell('It’s saying something new. It’ll still be saying it tonight, and there’s somewhere you want to be today.') }
  if (hasMetMerrin(save))
    return { save, says: tell('It goes on and off, slowly. You don’t need the wheel any more. GOOD NIGHT, it says.') }
  const last = messages.findLast(({ id }) => hasAnswered(save, id))
  if (!last)
    return { save, says: tell('It goes on, and it goes off. It’s saying something. You’ve nothing to read it with.') }
  const { answer } = save.flashes.said[last.id]!
  const reply = answerCalled(last.id, answer)?.reply
  return { save, says: tell(`${last.words}, it said. ${answer}, you said. ${reply ? `${reply}, it said.` : ''}`.trim(), 'It’s still there. On, and off. It hasn’t got anything new to say just yet.') }
}

/** One more letter you can read, wherever it comes up. */
export const letterLearnt = (save: Save, letter: string): Outcome => ({ save: learnLetter(save, letter), says: [] })

/** "Ask Dev": he wrote it all down, and he does not mind. */
export const askedDev = (save: Save, words: string): Outcome => ({ save: lettersOf(words).reduce(learnLetter, save), says: [] })

/** You work the shutter, once it is dark enough to be seen. It answers there and then. */
export function lightAnswered(village: Village, save: Save, id: MessageId, answer: string): Outcome {
  const words = answerCalled(id, answer)
  const after = words ? answerLight(save, id, answer) : save
  if (after === save || !words)
    return { save, says: [] }
  return { save: passTime(village, after, properlyDark(save.day) - save.minute), says: tell(words.after) }
}

/** For the line at the bottom. */
export function lightWaiting(save: Save): Next | null {
  return canRead(save) ? { words: 'The other light’s saying something new', to: { room: 'lens-room', thing: 'other-light' } } : null
}
