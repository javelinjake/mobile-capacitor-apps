import type { Quest } from './quests'
import type { RewardId } from './rewards'
import type { AreaId, Part, PlasticId, Save, Village, VillageId } from './types'
import { everyPart, find, PRINTS_A_SPOOL } from './items'
import { MILL_POWER, pluggedIn } from './mill-power'
import { ownPrinters } from './printers'
import { printsInASpool } from './rewards'
import data from './sets.json'
import { isVillage, villages } from './villages'

/**
 * Everything there is to put right in one place, and what you get when it is. Your own house is one, and there are seven
 * others: the observatory and the lighthouse are both up the hill. A side quest belongs where you do the work. What each
 * reward then does is in `rewards.ts`.
 *
 * A village down the line is a place as well, and by the same rule: it is finished when all eleven of its jobs are put
 * right. Its side quest is three of the eleven. What it gives you is in `villages.json`, with the rest of it.
 */

export type PlaceSetId = 'street' | 'harbour' | 'allotments' | 'pier' | 'station' | 'works' | 'hill'
export type SetName = 'home' | PlaceSetId
/** Everything on the map with a page of its own. */
export type MapSet = SetName | VillageId

export interface PlaceSet {
  id: PlaceSetId
  areas: AreaId[]
  reward: RewardId
}

/** Your house has a reward at each of these, and not only at the end. */
export interface HouseStep {
  done: number
  reward: RewardId
  /** Things you will know how to print. They are in a tin on the table at the housewarming, so that is when you get them. */
  designs?: string[]
}

const written = data as unknown as { house: HouseStep[], places: PlaceSet[] }
export const houseSteps = written.house
export const placeSets = written.places

/** The set a part of the map belongs to. A village down the line is all one. */
export function setOf(area: AreaId): MapSet {
  return area === 'home' || isVillage(area) ? area : placeSets.find(({ areas }) => areas.includes(area))!.id
}

/** The repairs in one, in the order they are on the pegboard and then whatever else goes wrong there. */
export function repairsOf(village: Village, set: MapSet): Part[] {
  if (isVillage(set))
    return village.extras.filter(part => part.set === set)
  if (set === 'home')
    return everyPart(village).filter(part => part.set === 'house' || (!part.set && part.area === 'home'))
  const { areas } = placeSets.find(({ id }) => id === set)!
  return village.parts.filter(({ area }) => areas.includes(area))
}

/** Wherever the thing you make for it goes. Nowhere, for one that has you make nothing: `check` says so. */
const whereTheWorkIs = (village: Village, { steps }: Quest): AreaId | undefined => steps.flatMap(step => step.kind === 'make' ? [find(village, step.part).area] : [])[0]

/** The side quests in one, in the order they are written. */
export function questsIn(village: Village, set: MapSet): Quest[] {
  const { areas = [] } = placeSets.find(({ id }) => id === set) ?? {}
  return village.quests.list.filter((quest) => {
    const area = whereTheWorkIs(village, quest)
    return area !== undefined && areas.includes(area)
  })
}

/** One of the pieces was the wrong plastic, and the last one in was not: it is drooping, or it has cracked and is to do again. */
function hasOneBadPiece({ cracks, asked, found }: Save, partId: string) {
  return cracks.some(({ part }) => part === partId) || (asked.includes(partId) && !found.includes(partId))
}

/**
 * In, with every piece of it, and made of what it should be. The wrong plastic droops and then gives way, so that is not
 * put right until there is a new one in, or something from the jar holding it up. One that rattles or squeaks is only like that, and it counts.
 */
export function isPutRight(village: Village, save: Save, partId: string): boolean {
  const { plastic, pieces = 1 } = find(village, partId)
  const fitted = save.fitted[partId]
  return fitted !== undefined && fitted.pieces >= pieces && (fitted.isSteady === true || fitted.plastic === plastic) && !(pieces > 1 && hasOneBadPiece(save, partId))
}

/** Every step of it is behind you, and what you made for it is as it should be: or has gone off with somebody, which is as good. */
export function isQuestPutRight(village: Village, save: Save, { id, steps, takenAwayBy = [] }: Quest): boolean {
  const said = save.quests[id]
  if (!said || said.step < steps.length)
    return false
  return takenAwayBy.includes(said.answer ?? '') || steps.every(step => step.kind !== 'make' || isPutRight(village, save, step.part))
}

export interface Tally {
  done: number
  of: number
}

/** How much of one is put right. */
export function tallyOf(village: Village, save: Save, set: MapSet): Tally {
  const all = [
    ...repairsOf(village, set).map(({ id }) => isPutRight(village, save, id)),
    ...questsIn(village, set).map(quest => isQuestPutRight(village, save, quest)),
  ]
  return { done: all.filter(Boolean).length, of: all.length }
}

/** There is nothing left to do there. Nowhere that has nothing in it is finished. */
export function isAllPutRight(village: Village, save: Save, set: MapSet): boolean {
  const { done, of } = tallyOf(village, save, set)
  return of > 0 && done === of
}

/** By the name it goes by in `save.rewards`, and the drawing that comes with it. */
interface Given {
  reward: string
  design?: string
}

/** What you have earned and not been given. */
function due(village: Village, save: Save): Given[] {
  const isNew = ({ reward }: { reward: string }) => !save.rewards.includes(reward)
  const steps = houseSteps.filter(isNew)
  const inTheHouse = steps.length === 0 ? 0 : tallyOf(village, save, 'home').done
  return [
    ...steps.filter(({ done }) => inTheHouse >= done).map(({ reward }) => ({ reward })),
    ...placeSets.filter(isNew).filter(({ id }) => isAllPutRight(village, save, id)).map(({ reward }) => ({ reward })),
    ...villages.filter(({ gives }) => isNew(gives)).filter(({ id }) => isAllPutRight(village, save, id)).map(({ gives }) => gives),
  ]
}

/** The spools you have started are in the airing cupboard as well, so there is that much more in each of them. */
function dried(save: Save): Save {
  const more = printsInASpool(save) - PRINTS_A_SPOOL
  const spools = Object.entries(save.spools).map(([id, prints]) => [id, prints + Math.ceil(prints / PRINTS_A_SPOOL) * more])
  return { ...save, spools: Object.fromEntries(spools) as Record<PlasticId, number> }
}

/**
 * Gives you whatever you have finished and not had yet, once ever. Asked whenever something goes in, and every morning, so
 * somebody who finished a place before there was anything to be had for it wakes up to it. The very same save when there is
 * nothing.
 */
export function rewarded(village: Village, save: Save): Save {
  return due(village, save).reduce<Save>((after, { reward, design }) => {
    const designs = design && !after.designs.includes(design) ? [...after.designs, design] : after.designs
    const given = { ...after, rewards: [...after.rewards, reward], designs }
    // The wire goes to the first of your printers, until you say which.
    if (reward === MILL_POWER)
      return pluggedIn(given, ownPrinters(given)[0]!.id)
    return reward === 'airing-cupboard' ? dried(given) : given
  }, save)
}
