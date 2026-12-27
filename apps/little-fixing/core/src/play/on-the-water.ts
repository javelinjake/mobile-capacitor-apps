import type { Month } from '../rules/calendar'
import type { Save } from '../rules/types'
import { monthOf } from '../rules/calendar'
import { createDice } from '../rules/dice'
import numbers from './on-the-water.json'

/**
 * What there is to look at from the ferry at Nether Creak. Each crossing has one thing going by. Some only come in some
 * months or at some hours, and nothing comes by again until a few others have. There is nothing to do about any of it.
 */

export type SightId = 'ducklings' | 'fish' | 'paper-boat' | 'heron' | 'dragonfly' | 'hat' | 'leaves' | 'robin' | 'moon' | 'otter' | 'printed-duck' | 'teapot' | 'petals'

/** `from` and `until` are minutes of the village’s day. With no `months`, it may come by in any of them. */
interface Sight { id: SightId, months?: Month[], from: number, until: number }

/** Seconds that it takes to go by. It is still there for a moment after you are off. */
export const GOES_BY = numbers.seconds
export const SIGHTS = numbers.sights as Sight[]

/** All that could go by at this hour of this month. */
export function sightsNow({ day, minute }: Pick<Save, 'day' | 'minute'>): SightId[] {
  return SIGHTS.filter(({ months, from, until }) => (!months || months.includes(monthOf(day))) && minute >= from && minute < until).map(({ id }) => id)
}

/** What goes by this time, given what has gone by before, the last one last. */
export function goesBy(save: Pick<Save, 'seed' | 'day' | 'minute'>, before: readonly SightId[]): SightId {
  const lately = before.slice(-numbers.lately)
  const others = sightsNow(save).filter(id => !lately.includes(id))
  return createDice(save, `on-the-water-${save.minute}-${before.length}`).pick(others)
}
