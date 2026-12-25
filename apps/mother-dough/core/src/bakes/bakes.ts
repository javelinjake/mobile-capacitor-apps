import type { Starter } from '../starter/types'
import { CRUMPET_AGE, DAY } from '../numbers'
import { isExtraWater } from '../starter/changes'
import { kitchenOf, stateNow, timeForHim, timesOf } from '../starter/state'

export const BAKE_IDS = ['pancakes', 'loaf', 'pizza', 'focaccia', 'crumpets'] as const
export type BakeId = typeof BAKE_IDS[number]

export interface Bake {
  id: BakeId
  name: string
  /** What it needs, in words. */
  needs: string
  joke: string
  /** Why it can't be made with him as he is, once he has doubled. Null when it can. */
  problem: (starter: Starter, now: number) => string | null
}

const daysOld = (starter: Starter, now: number) => Math.max(0, Math.floor((now - starter.born) / DAY))
const days = (count: number) => count === 1 ? '1 day' : `${count} days`

export const BAKES: readonly Bake[] = [
  {
    id: 'pancakes',
    name: 'Pancakes',
    needs: 'Any starter that’s doubled',
    joke: 'The first one’s always wrong',
    problem: () => null,
  },
  {
    id: 'loaf',
    name: 'Loaf',
    needs: 'Doubled in the last two hours',
    joke: 'You’ll photograph it',
    problem: (starter, now) => timeForHim(starter, now) > timesOf(starter, kitchenOf(starter)).tooLateForBreadAt ? 'He’s past his best for bread today' : null,
  },
  {
    id: 'pizza',
    name: 'Pizza',
    needs: 'Extra water in his last feed',
    joke: 'You’ll burn your mouth',
    problem: starter => isExtraWater(starter.water) ? null : 'He needs a wetter feed',
  },
  {
    id: 'focaccia',
    name: 'Focaccia',
    needs: 'Extra water, two days running',
    joke: 'Mostly olive oil',
    problem: ({ wetDays }) => wetDays >= 2 ? null : wetDays === 1 ? 'One more wet day and he’s ready' : 'He needs two wet days running',
  },
  {
    id: 'crumpets',
    name: 'Crumpets',
    needs: 'A starter over 30 days old',
    joke: 'Worth the wait',
    problem: (starter, now) => now - starter.born > CRUMPET_AGE ? null : daysOld(starter, now) === 0 ? 'He was only born today' : `He’s only ${days(daysOld(starter, now))} old`,
  },
]

export type BakeCounts = Record<BakeId, number>
export const NO_BAKES: BakeCounts = { pancakes: 0, loaf: 0, pizza: 0, focaccia: 0, crumpets: 0 }
export const bakesMade = (counts: BakeCounts) => BAKE_IDS.reduce((sum, id) => sum + counts[id], 0)
export const bakeById = (id: BakeId) => BAKES.find(bake => bake.id === id)!

/** Whether it can go in the oven now: he has to have doubled, and to suit it. */
export function canBake(id: BakeId, starter: Starter, now: number): boolean {
  return stateNow(starter, now).mood === 'doubled' && bakeById(id).problem(starter, now) === null
}
