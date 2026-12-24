import type { Day, Save } from '@ld/half-time-core'
import { canPlayDaily, isOpen } from '@ld/half-time-core'
import { findAnyDay, isDaily } from './days'
import { HOME, MISSED, TODAY, unlockPlace } from './places'

export type WayIn = { day: Day } | { goTo: string }

/** The day at an address, if it can be played, or where to go instead: an address can be typed, kept or shared. */
export function wayInto(id: string, save: Save, today: string): WayIn {
  const day = findAnyDay(id)
  if (!day || (isDaily(id) && id > today))
    return { goTo: HOME }
  if (!isDaily(id))
    return isOpen(save, day) ? { day } : { goTo: unlockPlace('locked-day') }
  if (canPlayDaily(save, id, today))
    return { day }
  if (save.dailies[id])
    return { goTo: id === today ? TODAY : save.unlocked ? MISSED : HOME }
  return { goTo: unlockPlace('missed-day') }
}
