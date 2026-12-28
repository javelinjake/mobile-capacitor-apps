import type { VillageId, VillagePerson, Who } from '../../rules/types'
import type { Looks, Says } from '../mistakes/types'
import type { Idle } from '../people'
import type { Customer, PartWords, Scene } from '../types'
import type { VillageStory } from './types'
import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

export type { FinaleLine, VillageStory } from './types'

/** The words of every village down the line. A new one is a folder beside this, and a line here. */
export const villageStories: Record<VillageId, VillageStory> = {
  'much-rattling': muchRattling,
  'nether-creak': netherCreak,
  'great-wobbling': greatWobbling,
}

const stories = Object.values(villageStories)

export const villageParts: Record<string, PartWords> = Object.assign({}, ...stories.map(({ parts }) => parts))
export const villageLooks: Record<string, Looks> = Object.assign({}, ...stories.map(({ looks }) => looks))
export const villageSays: Record<string, Says> = Object.assign({}, ...stories.map(({ says }) => says))
export const villageScenes: Scene[] = stories.flatMap(({ scenes }) => scenes)
/** Everybody who only ever stops at a table down the line. */
export const villageCustomers: Customer[] = stories.flatMap(({ customers = [] }) => customers)
/** The check says so if anybody who lives down the line is missing. */
export const villagePeople = Object.assign({}, ...stories.map(({ people }) => people)) as Record<VillagePerson, Idle[]>
export const villageNeat = Object.assign({}, ...stories.map(({ neat }) => neat)) as Record<VillagePerson, readonly string[]>

/** What somebody at home has to say about each village, in the order of the villages. */
export const aboutTheVillages = (who: Who): Idle[] => stories.flatMap(({ atHome }) => atHome[who] ?? [])
