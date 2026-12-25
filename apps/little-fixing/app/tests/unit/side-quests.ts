import type { Quest, Save } from '@ld/little-fixing-core'
import { everyPart, village } from '@ld/little-fixing-core'

/** Said in more than one test about the side quests. */

/** Every one of them over, with the first of its two answers or the second. */
export const questsAnswered = (which: 0 | 1): Save['quests'] => Object.fromEntries(village.quests.list.map(({ id, steps, answers }) => [id, { step: steps.length, day: 1, answer: answers![which] }]))

const partsOf = ({ steps }: Quest) => steps.flatMap(step => step.kind === 'make' ? [step.part] : [])

/** A late save with every repair done, and one side quest this many steps in, with what it has made by then fitted. */
export function onlyQuest(save: Save, quest: Quest, step: number, which?: 0 | 1): Save {
  const isMade = (part: string) => quest.steps.findIndex(one => one.kind === 'make' && one.part === part) < step
  const others = village.extras.filter(({ comesFrom }) => comesFrom === 'quest').map(({ id }) => id).filter(id => !partsOf(quest).includes(id) || !isMade(id))
  return {
    ...save,
    fitted: Object.fromEntries(everyPart(village).filter(({ id }) => !others.includes(id)).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])),
    quests: step === 0 ? {} : { [quest.id]: { step, day: 1, ...(which === undefined ? {} : { answer: quest.answers![which] }) } },
  }
}
