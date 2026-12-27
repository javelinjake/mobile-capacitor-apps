import type { Shown } from '../shown'
import type { SoundName } from '@/lib/sound'

/** The ferry sets off, for you or to come and get you. It is the oar until there is a winder, and then it is the rope. */
export function settingOff(before: Pick<Shown, 'crossing'>, now: Pick<Shown, 'crossing'>): SoundName[] {
  return now.crossing && !before.crossing ? [now.crossing] : []
}
