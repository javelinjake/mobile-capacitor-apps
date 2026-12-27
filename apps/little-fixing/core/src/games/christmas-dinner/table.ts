import type { Save, Village, Who } from '../../rules/types'
import type { Cracker } from './rules'
import { whereIs } from '../../places/people'
import { setUpOf } from '../../rules/big-day-set-ups'
import { crackersFor } from './rules'

/** Everybody who has come and sat down, in the order they are written down. Somebody you have not met yet may not have. */
export function atTheTable(village: Village, save: Save): Who[] {
  return setUpOf('christmas-dinner')!.comes.map(({ who }) => who).filter(who => whereIs(village, save, who)?.room === 'cafe')
}

/** This year’s five, each with somebody who is there to pull it. */
export const crackersToday = (village: Village, save: Save): Cracker[] => crackersFor(save, atTheTable(village, save))
