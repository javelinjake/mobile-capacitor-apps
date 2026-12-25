import type { Quest, Step } from '../rules/quests'
import type { Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { answerQuest, finishStep, isOver, questsOffered, stepOf, takeQuest, underWay } from '../rules/quests'

/** The side quests, for somebody who does them all. Measuring, printing and fitting are the same as for a repair. */

/** Real seconds: two or three boxes to read, a look at something, and a page with two buttons on it. */
const SECONDS: Record<Exclude<Step['kind'], 'make'>, number> = { hear: 14, look: 10, find: 10, choose: 12, give: 14 }

/** Whoever asked, and the thing itself, are both found by the part it is all about. */
const partOf = ({ steps }: Quest) => steps.flatMap(step => step.kind === 'make' ? [step.part] : [])[0]!

/** Nobody in here stops for a scene, so by the day a quest needs one it has been watched. */
const watched = (village: Village, save: Save): Save => ({ ...save, seen: [...save.seen, ...village.quests.list.flatMap(({ seen = [] }) => seen)] })

export function questErrands(village: Village, save: Save, { quests }: Kind): Errand[] {
  if (!quests)
    return []
  const asked = questsOffered(village, watched(village, save)).map((quest): Errand => ({
    at: `ask-${partOf(quest)}`,
    seconds: SECONDS.hear,
    act: now => ({ ...takeQuest(village, watched(village, now), quest.id), seen: now.seen }),
  }))
  const next = underWay(village, save).flatMap((quest): Errand[] => {
    const { kind } = stepOf(save, quest)!
    if (kind === 'make')
      return []
    const answer = quest.answers?.[quests === 'first' ? 0 : 1] ?? ''
    const at = kind === 'look' || kind === 'find' ? `part-${partOf(quest)}` as const : `ask-${partOf(quest)}` as const
    return [{ at, seconds: SECONDS[kind], act: now => kind === 'choose' ? answerQuest(village, now, quest.id, answer) : finishStep(village, now, quest.id) }]
  })
  return [...asked, ...next]
}

/** Somebody who does them all is not finished until the last of them is. */
export const hasQuestsLeft = (village: Village, save: Save, { quests }: Kind) => quests !== undefined && village.quests.list.some(quest => !isOver(save, quest))
