import type { Plate, Save } from '@ld/little-fixing-core'
import { nextPlateFor, ownPrinters, village } from '@ld/little-fixing-core'

/** What a plate is waiting for: the plastic, a bigger printer, you, or only its turn. */
export function waitsFor(save: Save, plate: Plate): string {
  if (save.spools[plate.plastic] < plate.things.length)
    return `Not enough ${plate.plastic} yet`
  if (plate.kind === 'large' && !ownPrinters(save).some(({ kind }) => kind === 'large'))
    return 'Needs a large printer'
  return ownPrinters(save).some(({ id }) => nextPlateFor(village, save, id) === plate) ? 'There’s a printer free for it' : 'Waiting for a printer'
}
