import type { Wedding } from '../types'
import { coupleNames, FEATURE_NAMES, nameOf } from '../family/people'
import { plainMeaning } from '../family/wording'
import { FEATURE_IDS } from '../types'

/** A wedding as plain sentences, to skim before it ships. A computer can prove it works. It can't tell you it's boring. */
export function readAloud(wedding: Wedding): string {
  const room = FEATURE_IDS.flatMap((feature) => {
    const chairs = wedding.features[feature]
    return chairs ? [`${FEATURE_NAMES[feature]} by ${chairs.map(chair => chair + 1).join(' and ')}`] : []
  })
  return [
    `${wedding.id}. ${coupleNames(wedding.couple)}, ${wedding.seats} chairs, ${wedding.rounds} ${wedding.rounds === 1 ? 'round' : 'rounds'}.`,
    `  Coming: ${wedding.guests.map(nameOf).join(', ')}.`,
    `  In the room: ${room.join(', ')}.`,
    ...wedding.clues.map(clue => `  - ${clue.words}  (${plainMeaning(clue)})`),
    `  Answer: ${wedding.answer.map(nameOf).join(', ')}.`,
    ...wedding.hints.map(hint => `  Nan on ${nameOf(hint.about)}: [${hint.title}] ${hint.says}`),
  ].join('\n')
}
