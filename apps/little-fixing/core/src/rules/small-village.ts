import type { Save, Village } from './types'
import { ownRules } from './chapters'
import { houseSteps, placeSets } from './sets'
import { villages } from './villages'

/** The village, very small: what there is a tiny one of. It is asked many times a second, so it only looks at what you have been given. */

export interface TinyPlace {
  id: string
  isFinished: (village: Village, save: Save) => boolean
}

const hasBeenGiven = (reward: string) => (_: Village, save: Save) => save.rewards.includes(reward)

/**
 * Everywhere that can be in it, in the order they stand. A village down the line is in it from its row in `villages.json`,
 * and a chapter from its line in `ownRules`. Anything else that ought to have one is a line here. How each looks is a line
 * in `app/src/world/art/plans/tiny.ts`.
 */
export const tinyPlaces: readonly TinyPlace[] = [
  { id: 'home', isFinished: hasBeenGiven(houseSteps.at(-1)!.reward) },
  ...placeSets.map(({ id, reward }) => ({ id, isFinished: hasBeenGiven(reward) })),
  ...villages.map(({ id, gives }) => ({ id, isFinished: hasBeenGiven(gives.reward) })),
  ...Object.entries(ownRules).map(([id, { isOver }]) => ({ id, isFinished: isOver })),
]

/** The ones that are standing on it today, by name. */
export const tinyOnes = (village: Village, save: Save): string[] => tinyPlaces.filter(({ isFinished }) => isFinished(village, save)).map(({ id }) => id)
