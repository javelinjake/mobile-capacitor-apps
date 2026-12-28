import type { Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { letterRead } from '../play/letters'
import { askedDev, lightAnswered } from '../play/light'
import { pageOver } from '../play/scenes'
import { unread } from '../rules/letters'
import { BOAT_IN, FOR_THE_SKERRY, messageWaiting } from '../rules/other-light'
import { chapterStories, messageWords } from '../story/chapters'
import { LETTERS_A_SECOND } from './errands'

/** What there is to do after the ending that is not a repair: the post, the light across the water, and who comes of it. */

/** Finding a letter on the wheel: up to four turns of it, and a look at what it says. */
const A_LETTER = 9
/** Choosing what to say, and reading what comes back. */
const TO_ANSWER = 25

export function chapterErrands(village: Village, save: Save, kind: Kind): Errand[] {
  const [letter] = unread(save)
  const post: Errand[] = letter ? [{ at: 'mat', seconds: 10, act: now => letterRead(now, letter.id).save }] : []
  return kind.followsChapters ? [...post, ...toTheLight(village, save), ...toTheJetty(save)] : post
}

/** They read it themselves, and always say the first thing on the list. */
function toTheLight(village: Village, save: Save): Errand[] {
  const message = messageWaiting(save)
  if (!message)
    return []
  const fresh = new Set([...message.words.replaceAll(' ', '')].filter(letter => !save.flashes.letters.includes(letter)))
  return [{
    at: 'other-light',
    seconds: fresh.size * A_LETTER + TO_ANSWER,
    act: now => lightAnswered(village, askedDev(now, message.words).save, message.id, messageWords[message.id].answers[0].words).save,
    isRepair: true,
  }]
}

/** Everybody is on the quay, and you have what the boat came for. */
function toTheJetty(save: Save): Errand[] {
  if (!save.seen.includes(BOAT_IN) || !save.carrying.some(({ part }) => part === FOR_THE_SKERRY))
    return []
  const letters = chapterStories['other-light']!.finale!.reduce((sum, { words }) => sum + words.length, 0)
  return [{
    at: `part-${FOR_THE_SKERRY}`,
    seconds: letters / LETTERS_A_SECOND,
    fits: FOR_THE_SKERRY,
    act: now => pageOver(now, { kind: 'finale', village: 'other-light' }),
    isRepair: true,
  }]
}
