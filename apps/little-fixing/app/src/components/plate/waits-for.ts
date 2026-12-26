import type { Plate, Save } from '@ld/little-fixing-core'
import { nextPlateFor, ownPrinters, toSettleOn, village } from '@ld/little-fixing-core'

/** What a plate is waiting for: the plastic, a bigger printer, you, or only its turn. */
export function waitsFor(save: Save, plate: Plate): string {
  if (save.spools[plate.plastic] < plate.things.length)
    return `Not enough ${plate.plastic} yet`
  if (plate.kind === 'large' && !ownPrinters(save).some(({ kind }) => kind === 'large'))
    return 'Needs a large printer'
  const free = ownPrinters(save).filter(({ id }) => nextPlateFor(village, save, id) === plate)
  if (free.length === 0)
    return 'Waiting for a printer'
  return free.every(({ id }) => toSettleOn(village, save, plate, id).length > 0) ? 'Something to settle at the bench first' : 'There’s a printer free for it'
}
