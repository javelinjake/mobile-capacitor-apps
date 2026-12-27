import type { HowItWent } from '../../rules/big-day'
import type { AreaId, Save } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { putOnThisYear } from '../../rules/clocks'
import { canGo } from '../../rules/jobs'
import rules from './clocks.json'

/**
 * The Clocks Go Forward: nine clocks, all over the village, each put on an hour in a way of its own. Arthur has lost the list,
 * so finding them is most of it. One that is missed is an hour out until October: see `rules/clocks.ts`.
 */

export * from './toys'

export type ClockId = 'kitchen' | 'post-office' | 'cafe' | 'flats' | 'allotments' | 'station' | 'works' | 'arcade' | 'harbour'
export type AnyClockId = ClockId | 'much-rattling'

/** The nine, on the way round from your own front door. */
export const CLOCKS = rules.clocks as readonly { id: ClockId, area: AreaId }[]
/** Much Rattling’s, which counts as one over, and never as one of the nine. */
export const EXTRA = rules.extra as { id: AnyClockId, area: AreaId }

const wayTo = (save: Save) => ({ area }: { area: AreaId }) => canGo(save, area)

/** The ones there is a way to. Arthur sees to any others himself, without a word about how he got there. */
export const inReach = (save: Save): ClockId[] => CLOCKS.filter(wayTo(save)).map(({ id }) => id)

/** The ones of the nine there are still to put on, in the order you would come to them. */
export const stillToFind = (save: Save, put: readonly string[] = putOnThisYear(save)): ClockId[] => inReach(save).filter(id => !put.includes(id))

/** Whether there is one more down the line, that is not on the list. */
export const hasOneOver = (save: Save, put: readonly string[] = putOnThisYear(save)): boolean => wayTo(save)(EXTRA) && !put.includes(EXTRA.id)

/** How many of the nine are on, with any that Arthur has had to do. */
export const howManyOn = (put: readonly string[]): number => CLOCKS.filter(({ id }) => put.includes(id)).length

const ends = rules.ends as [string, number][]

/** How the day has gone, from how much of what there was to do is done. */
export function howItWent(save: Save, put: readonly string[] = putOnThisYear(save)): string {
  const reach = inReach(save).length
  const share = (reach - stillToFind(save, put).length) / reach
  return ends.find(([, atLeast]) => share >= atLeast)![0]
}

/** With this one put on as well, which is how it stands if you go home now. */
export function withOneOn(save: Save, id: AnyClockId): HowItWent {
  const reach: string[] = inReach(save)
  const arthurs = CLOCKS.filter(clock => !reach.includes(clock.id)).map(clock => clock.id)
  const put = [...new Set<string>([...arthurs, ...putOnThisYear(save), id])]
  return { went: howItWent(save, put), place: howManyOn(put), answer: put.join(',') }
}

/** As it stands now, for telling Arthur that it will do. */
export function asItStands(save: Save): HowItWent {
  const put = putOnThisYear(save)
  return { went: howItWent(save, put), place: howManyOn(put), answer: put.join(',') }
}

/** Where the list turns up in the end, out of however many places it has ever been. */
export const listTurnsUp = (save: Pick<Save, 'seed' | 'day'>): number => bigDayDice(save, 'clocks-forward', 'list').int(0, rules.listPlaces - 1)
