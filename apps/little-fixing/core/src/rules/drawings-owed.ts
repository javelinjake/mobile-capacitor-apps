import type { Save, Village } from './types'
import { THINGS } from '../games/apart'
import { PARTY } from './party'
import { hasReward } from './rewards'
import { houseSteps } from './sets'
import { villages } from './villages'

/**
 * Every drawing comes once, at the end of something: a side quest, a village, something off the kerb, or the housewarming.
 * Somebody who had got to the end of one of those before there was a drawing in it would never have been given it, and the
 * page of them could never be filled. So a village from back then is given it when it is opened.
 */
export function drawingsOwed(village: Village, save: Save): string[] {
  const due = [
    ...village.quests.list.flatMap(({ id, steps, gives }) => 'design' in gives && (save.quests[id]?.step ?? 0) >= steps.length ? [gives.design] : []),
    ...villages.flatMap(({ gives }) => save.rewards.includes(gives.reward) ? [gives.design] : []),
    ...THINGS.flatMap(({ id, design }) => save.apart.done.includes(id) ? [design] : []),
    ...hasReward(save, 'housewarming') && save.seen.includes(PARTY) ? houseSteps.flatMap(({ designs = [] }) => designs) : [],
  ]
  return due.filter(id => !save.designs.includes(id))
}
