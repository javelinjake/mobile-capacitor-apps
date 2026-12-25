import type { Quest, Save } from '@ld/little-fixing-core'
import { everyPart, scenes, village } from '@ld/little-fixing-core'
import { mendedBut } from './play'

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

/**
 * The morning a side quest can first be asked about, long after everything else has been done, so it is the only thing on
 * anybody's mind. With a `step` you have said yes, and got that far.
 */
export function readyFor({ id, from }: Quest, step = 0, answer?: string): Partial<Save> {
  const { [id]: _this, ...others } = questsAnswered(0)
  return {
    day: from,
    minute: 9 * 60,
    cash: 2000,
    hasTicket: true,
    place: 'works-3',
    gear: ['bike', 'backpack'],
    spools: Object.fromEntries(village.plastics.map(plastic => [plastic.id, 60])) as Save['spools'],
    open: village.areas.map(area => area.id),
    fitted: mendedBut(),
    seen: scenes.map(scene => scene.id),
    quests: step === 0 ? others : { ...others, [id]: { step, day: from, ...(answer ? { answer } : {}) } },
  }
}
