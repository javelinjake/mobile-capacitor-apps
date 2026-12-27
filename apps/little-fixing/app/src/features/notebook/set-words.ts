import type { MapSet, RewardId, RoomId, Save, SetName, VillageId } from '@ld/little-fixing-core'
import type { Place } from './places'
import type { Halt, Stop } from '@/game/ride'
import { areaName, find, hasReward, houseSteps, isDone, isOnlyHeard, isPutRight, isQuestPutRight, isVillage, partWords, PARTY, placeSets, questsIn, questWords, repairsOf, rewardWords, stepOf, tallyOf, village, villageCalled, villageStories } from '@ld/little-fixing-core'
import { isAtAStop, lineFor } from './down-the-line'
import { needsWords, placesFor, tramGoesTo } from './places'

/**
 * One place’s page in the notebook: what there is to put right, what somebody would like, and what you get. Anything you
 * have not come across yet is only counted, so the page can leave a line for it and never say what it is. A village down
 * the line has one as well, by the same rules.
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

/** What would take you there from where you are. */
export type Ride = { by: 'tram', to: Stop } | { by: 'railcar', to: Halt }

export interface SetPage {
  title: string
  /** Down the line: what you know about it, or that everybody there is waiting for you. */
  known: string | null
  /** Why you cannot go there, or to one end of it. */
  shut: string[]
  repairs: SetRow[]
  /** "5 of 11", which is what the map says as well. */
  repairsDone: string
  /** How many more there are that nobody has said a word about. */
  repairsToCome: number
  quests: SetRow[]
  questsDone: string
  questsToCome: number
  gifts: SetGift[]
  ride: Ride | null
}

const titleOf = (set: MapSet) => set === 'home' ? 'Your house' : set === 'hill' ? 'Up the hill' : areaName(village, set)

function repairRow(save: Save, id: string, pieces = 1): SetRow {
  // A drip, or a bang. You know where it came from, and it is up to you to go and see what it is.
  if (isOnlyHeard(save, id))
    return { id, name: `Something ${partWords[id]!.where}`, isRight: false, how: 'to look at' }
  const { name } = find(village, id)
  const isRight = isPutRight(village, save, id)
  const fitted = save.fitted[id]?.pieces ?? 0
  return { id, name, isRight, how: isRight ? 'mended' : isDone(village, save, id) ? 'to do again' : fitted > 0 ? `${fitted} of ${pieces} in` : 'to do' }
}

const countOf = (rows: SetRow[], all: readonly unknown[]) => `${rows.filter(({ isRight }) => isRight).length} of ${all.length}`

const isKnown = (save: Save, id: string) => save.asked.includes(id) || save.fitted[id] !== undefined || isOnlyHeard(save, id)

/** The housewarming is only yours once you have been to it. Until then it is mugs. */
const hasHad = (save: Save, reward: RewardId) => hasReward(save, reward) && (reward !== 'housewarming' || save.seen.includes(PARTY))

function giftsFor(save: Save, set: SetName, isOpen: boolean): SetGift[] {
  if (set !== 'home') {
    const { reward } = placeSets.find(({ id }) => id === set)!
    return [{ when: null, words: hasReward(save, reward) ? rewardWords[reward].after : isOpen ? rewardWords[reward].before : null }]
  }
  const next = houseSteps.find(({ reward }) => !hasHad(save, reward))?.reward
  return houseSteps.map(({ done, reward }) => ({
    when: `With ${done === tallyOf(village, save, 'home').of ? `all ${done}` : done} put right`,
    words: hasHad(save, reward) ? rewardWords[reward].after : reward === next ? rewardWords[reward].before : null,
  }))
}

/** What a village gives you is said in its last scene, by everybody in it. The page has nothing to add until then. */
function giftDownTheLine(save: Save, id: VillageId, hasBeen: boolean): SetGift[] {
  const { gift, scenes } = villageStories[id]
  const isSaid = scenes.some(({ id: scene, opens }) => opens?.kind === 'finale' && save.seen.includes(scene))
  return [{ when: null, words: isSaid && save.rewards.includes(villageCalled(id).gives.reward) ? gift.after : hasBeen ? gift.before : null }]
}

const areasOf = (set: SetName) => set === 'home' ? ['home'] : placeSets.find(({ id }) => id === set)!.areas

type Getting = Pick<SetPage, 'known' | 'shut' | 'gifts' | 'ride'>

/** How to get to one of the nine, and what it has for you. */
function onTheMap(save: Save, set: SetName, room: RoomId): Getting {
  const areas: string[] = areasOf(set)
  const places: Place[] = placesFor(village, save, room).filter(({ id }) => areas.includes(id))
  const stop = places.find(place => tramGoesTo(save, room, place))?.id as Stop | undefined
  return {
    known: null,
    shut: places.filter(({ isOpen }) => !isOpen).map(place => `${places.length > 1 ? `${place.name}. ` : ''}Closed. ${needsWords(place)}`),
    gifts: giftsFor(save, set, places.some(({ isOpen }) => isOpen)),
    ride: stop ? { by: 'tram', to: stop } : null,
  }
}

function downTheLine(save: Save, id: VillageId, room: RoomId): Getting {
  const one = lineFor(save, room).find(stop => stop.id === id)
  const canCatch = one !== undefined && !one.isHere && one.why === null && isAtAStop(room)
  return {
    known: one ? one.waiting ?? one.known : null,
    shut: one?.why && !one.isHere ? [one.why] : [],
    gifts: giftDownTheLine(save, id, one?.hasBeen ?? false),
    ride: canCatch ? { by: 'railcar', to: id } : null,
  }
}

export function setPage(save: Save, set: MapSet, room: RoomId): SetPage {
  const repairs = repairsOf(village, set)
  const quests = questsIn(village, set)
  const repairRows = repairs.filter(({ id }) => isKnown(save, id)).map(({ id, pieces }) => repairRow(save, id, pieces))
  // Said no to for now is as good as never heard of.
  const questRows = quests.filter(({ id }) => (save.quests[id]?.step ?? 0) > 0).map((quest) => {
    const isRight = isQuestPutRight(village, save, quest)
    return { id: quest.id, name: questWords[quest.id]!.name, isRight, how: isRight ? 'done' : stepOf(save, quest) ? 'going on' : 'to do again' }
  })
  return {
    title: titleOf(set),
    ...isVillage(set) ? downTheLine(save, set, room) : onTheMap(save, set, room),
    repairs: repairRows,
    repairsDone: countOf(repairRows, repairs),
    repairsToCome: repairs.length - repairRows.length,
    quests: questRows,
    questsDone: countOf(questRows, quests),
    questsToCome: quests.length - questRows.length,
  }
}
