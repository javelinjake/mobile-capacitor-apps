import type { RoomId, Save, SetName, Tally } from '@ld/little-fixing-core'
import type { Place } from './places'
import type { Stop } from '@/game/ride'
import { areaName, hasReward, houseSteps, isDone, isPutRight, isQuestPutRight, placeSets, questsIn, questWords, repairsOf, rewardWords, stepOf, tallyOf, village } from '@ld/little-fixing-core'
import { needsWords, placesFor, tramGoesTo } from './places'

/**
 * One place’s page in the notebook: what there is to put right, what somebody would like, and what you get. Anything you
 * have not come across yet is only counted, so the page can leave a line for it and never say what it is.
 */

export interface SetRow {
  id: string
  name: string
  /** It counts. */
  isRight: boolean
  how: string
}

export interface SetGift {
  /** "With 4 put right". Nothing when it is the whole place. */
  when: string | null
  /** Nothing yet, and then it is an empty line. */
  words: string | null
}

export interface SetPage {
  title: string
  tally: Tally
  /** Why you cannot go there, or to one end of it. */
  shut: string[]
  repairs: SetRow[]
  /** How many more there are that nobody has said a word about. */
  repairsToCome: number
  quests: SetRow[]
  questsToCome: number
  gifts: SetGift[]
  /** The tram goes there from here. */
  stop: Stop | null
}

const titleOf = (set: SetName) => set === 'home' ? 'Your house' : set === 'hill' ? 'Up the hill' : areaName(village, set)

function repairRow(save: Save, id: string, pieces = 1): SetRow {
  const { name } = [...village.parts, ...village.extras].find(part => part.id === id)!
  const isRight = isPutRight(village, save, id)
  const fitted = save.fitted[id]?.pieces ?? 0
  return { id, name, isRight, how: isRight ? 'mended' : isDone(village, save, id) ? 'to do again' : fitted > 0 ? `${fitted} of ${pieces} in` : 'in your notebook' }
}

const isKnown = (save: Save, id: string) => save.asked.includes(id) || save.fitted[id] !== undefined

function giftsFor(save: Save, set: SetName, isOpen: boolean): SetGift[] {
  if (set !== 'home') {
    const { reward } = placeSets.find(({ id }) => id === set)!
    return [{ when: null, words: hasReward(save, reward) ? rewardWords[reward].after : isOpen ? rewardWords[reward].before : null }]
  }
  const next = houseSteps.find(({ reward }) => !hasReward(save, reward))?.reward
  return houseSteps.map(({ done, reward }) => ({
    when: `With ${done === tallyOf(village, save, 'home').of ? `all ${done}` : done} put right`,
    words: hasReward(save, reward) ? rewardWords[reward].after : reward === next ? rewardWords[reward].before : null,
  }))
}

const areasOf = (set: SetName) => set === 'home' ? ['home'] : placeSets.find(({ id }) => id === set)!.areas

export function setPage(save: Save, set: SetName, room: RoomId): SetPage {
  const areas: string[] = areasOf(set)
  const places: Place[] = placesFor(village, save, room).filter(({ id }) => areas.includes(id))
  const repairs = repairsOf(village, set)
  const quests = questsIn(village, set)
  const knownRepairs = repairs.filter(({ id }) => isKnown(save, id))
  // Said no to for now is as good as never heard of.
  const knownQuests = quests.filter(({ id }) => (save.quests[id]?.step ?? 0) > 0)
  return {
    title: titleOf(set),
    tally: tallyOf(village, save, set),
    shut: places.filter(({ isOpen }) => !isOpen).map(place => `${places.length > 1 ? `${place.name}. ` : ''}Closed. ${needsWords(place)}`),
    repairs: knownRepairs.map(({ id, pieces }) => repairRow(save, id, pieces)),
    repairsToCome: repairs.length - knownRepairs.length,
    quests: knownQuests.map((quest) => {
      const isRight = isQuestPutRight(village, save, quest)
      return { id: quest.id, name: questWords[quest.id]!.name, isRight, how: isRight ? 'done' : stepOf(save, quest) ? 'going on' : 'to do again' }
    }),
    questsToCome: quests.length - knownQuests.length,
    gifts: giftsFor(save, set, places.some(({ isOpen }) => isOpen)),
    stop: places.find(place => tramGoesTo(save, room, place))?.id as Stop | undefined ?? null,
  }
}
