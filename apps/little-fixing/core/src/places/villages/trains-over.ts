import type { Save } from '../../rules/types'
import { hasCracked } from '../../rules/jobs'
import { village } from '../../rules/village'

/** A train goes over Much Rattling on every hour, and takes this many village minutes about it. */
const TAKES = 8

export const isTrainOver = ({ minute }: Pick<Save, 'minute'>): boolean => minute % 60 < TAKES

/** What there is to rattle does, for as long as one is going over, until the pads are in. And again if one of them splits. */
export function isRattling(save: Save): boolean {
  const hasPads = save.fitted['viaduct-pads'] !== undefined && !hasCracked(village, save, 'viaduct-pads')
  return isTrainOver(save) && !hasPads
}
