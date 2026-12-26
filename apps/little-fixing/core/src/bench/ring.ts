import type { PlasticId, Save, Village } from '../rules/types'
import { NOD_OFF } from '../rules/calendar'
import { passTime } from '../rules/day'
import { ringOf } from './fit'
import { FIT } from './numbers'
import { toSettle } from './settling'

/** A test ring: a small print that tells you which stops are a long way out, and never which is right. */

/** Whatever you have most of. It says nothing about which plastic the job wants. */
export function ringPlastic({ spools }: Pick<Save, 'spools'>): PlasticId {
  const all = Object.entries(spools) as [PlasticId, number][]
  return all.reduce((most, next) => next[1] > most[1] ? next : most)[0]
}

/** Why there is no ring to be had, or null when there is. `known` once one has been printed for this part. */
export function whyNotRing(village: Village, save: Save, partId: string): 'known' | 'no-plastic' | 'late' | null {
  if (save.seen.includes(ringOf(partId)) || !toSettle(village, save, partId).includes('fit'))
    return 'known'
  if (save.spools[ringPlastic(save)] < FIT.ringPrints)
    return 'no-plastic'
  return save.minute + FIT.ringMinutes >= NOD_OFF ? 'late' : null
}

/** One print of plastic and a quarter of an hour. What it told you is remembered, however long you leave it. */
export function printRing(village: Village, save: Save, partId: string): Save {
  if (whyNotRing(village, save, partId))
    return save
  const plastic = ringPlastic(save)
  const paid = { ...save, spools: { ...save.spools, [plastic]: save.spools[plastic] - FIT.ringPrints }, seen: [...save.seen, ringOf(partId)] }
  return passTime(village, paid, FIT.ringMinutes)
}
