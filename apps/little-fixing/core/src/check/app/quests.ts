import type { Quest } from '../../rules/quests'
import type { Village } from '../../rules/types'
import type { AppFiles } from './files'
import { questWords } from '../../story/quests'
import { isListed, wordsIn } from './files'

/** What the app still has to draw for a side quest: each of its things, on the map it is on. The part it has you make is like any other, and is with the rest of those. */

/** Drawn by the room it is in, under another name, because it was there before anybody asked: the table in the café. */
function thingsMissing(files: AppFiles, { things }: Quest): string[] {
  const drawn = wordsIn(files, 'world/places')
  return things.filter(({ id }) => !isListed(drawn, id)).map(({ id, room }) => `“${id}” is not drawn in ${room}: that goes in app/src/world/places/quests.ts`)
}

/** A look for each of the two answers, on a line about something of its own: the same word for another quest does not count. */
function answersMissing(files: AppFiles, { id: quest, things, answers: both }: Quest): string[] {
  const answers: string[] = both ?? []
  const drawn = wordsIn(files, 'world/places/quests')
  const isDrawnHere = things.some(({ id, part }) => part && isListed(drawn, id))
  const lines = (drawn ?? '').split('\n').filter(line => [quest, ...things.map(({ id }) => id)].some(name => line.includes(`'${name}'`))).join('\n')
  return isDrawnHere ? answers.filter(answer => !isListed(lines, answer)).map(answer => `looks no different for the answer “${answer}” in app/src/world/places/quests.ts`) : []
}

export function questsInTheApp(files: AppFiles, village: Village): string[] {
  return village.quests.list.flatMap(quest => [...thingsMissing(files, quest), ...answersMissing(files, quest)].map(problem => `${questWords[quest.id]?.name ?? quest.id}: ${problem}`))
}
