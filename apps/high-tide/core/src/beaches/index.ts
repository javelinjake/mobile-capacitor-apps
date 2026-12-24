import type { Beach, BeachPlan } from '../tide/types'
import BEST from './best.json' with { type: 'json' }
import { CHANNELS } from './channels'
import { NIGHT_TIDES } from './night-tides'
import { PADDLING } from './paddling'
import { RIVER_MOUTHS } from './river-mouths'
import { ROCKS } from './rocks'
import { STORMS } from './storms'

export interface BeachGroup {
  id: string
  name: string
  /** Stars it takes to open. The last two are bought instead. */
  opensAt: number | 'bought'
  beaches: readonly Beach[]
}

const best: Readonly<Record<string, number>> = BEST

function withBest(plan: BeachPlan): Beach {
  const scoops = best[plan.id]
  if (scoops === undefined)
    throw new Error(`${plan.id} has not been solved. Run pnpm --filter @ld/high-tide-core solve`)
  return { ...plan, best: scoops }
}

export const GROUPS: readonly BeachGroup[] = [
  { id: 'paddling', name: 'Paddling', opensAt: 0, beaches: PADDLING.map(withBest) },
  { id: 'channels', name: 'Channels', opensAt: 15, beaches: CHANNELS.map(withBest) },
  { id: 'rocks', name: 'Rocks', opensAt: 40, beaches: ROCKS.map(withBest) },
  { id: 'storms', name: 'Storms', opensAt: 60, beaches: STORMS.map(withBest) },
  { id: 'night-tides', name: 'Night tides', opensAt: 'bought', beaches: NIGHT_TIDES.map(withBest) },
  { id: 'river-mouths', name: 'River mouths', opensAt: 'bought', beaches: RIVER_MOUTHS.map(withBest) },
]

/** Every beach, in the order they are numbered. */
export const BEACHES: readonly Beach[] = GROUPS.flatMap(({ beaches }) => beaches)
export const FREE_BEACHES = BEACHES.filter((_, index) => index < 40).length

export const beachById = (id: string) => BEACHES.find(beach => beach.id === id)
/** 1 for the first. 0 for one that is not on the list, which a daily beach is not. */
export const numberOf = (beach: Pick<Beach, 'id'>) => BEACHES.findIndex(({ id }) => id === beach.id) + 1
export const groupOf = (beach: Pick<Beach, 'id'>) => GROUPS.find(({ beaches }) => beaches.some(({ id }) => id === beach.id))
